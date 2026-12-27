import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { corsHeaders, handleOptions } from "../_shared/cors.ts";
import { admin } from "../_shared/supabase.ts";
import { openSession } from "../_shared/auth.ts";
import { readRelationship } from "../_shared/relationship.ts";
import { answerWindow, answersFor, clock, pickQuestion } from "./day.mts";
import { notify } from "../_shared/push.ts";
import { partnerOf, type QaAnswer, type QaAssignment, type QaQuestion, type ActiveRelationship } from "../_shared/types.ts";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

serve(async (req) => {
  if (req.method === "OPTIONS") return handleOptions();

  const url = new URL(req.url);
  const path = url.pathname.replace(/^\/qa/, "").replace(/\/+$/, "") || "/";

  const session = openSession(req);
  const relationshipRead = session.prefetch(readRelationship);
  const categoriesRead = path === "/categories" && req.method === "GET"
    // The same list for everyone
    ? session.prefetch(() => admin.from("qa_categories").select("*").order("name", { ascending: true }))
    : null;
  const userId = await session.verified;
  if (!userId) return json({ error: "Unauthorized" }, 401);

  // "Today" is the caller's local day, so the question turns over at their midnight.
  const { today, secondsUntilNext } = clock(url.searchParams.get("tz"));

  const must = <T>({ data, error }: { data: T; error: unknown }) => {
    if (error) throw error;
    return data;
  };

  const getActiveRelationship = async () => must(await relationshipRead);

  const getPartnerId = (rel: ActiveRelationship) => partnerOf(rel, userId);

  async function pickFor(rel: ActiveRelationship, exclude?: string) {
    const [allRes, usedRes] = await Promise.all([
      admin.from("qa_questions").select("*").eq("is_active", true),
      admin
        .from("qa_assignments")
        .select("question_id, assigned_date")
        .eq("relationship_id", rel.id)
        .order("assigned_date", { ascending: false }),
    ]);
    const all = must(allRes) ?? [];
    const used = must(usedRes) ?? [];
    const preferred = rel.preferred_category_id
      ? all.filter((q: QaQuestion) => q.category_id === rel.preferred_category_id)
      : all;
    // An empty or exhausted category falls back to every question.
    return pickQuestion(preferred, used, exclude) ?? pickQuestion(all, used, exclude);
  }

  async function findToday(rel: ActiveRelationship): Promise<QaAssignment | null> {
    return must(
      await admin
        .from("qa_assignments")
        .select("*, qa_questions(*)")
        .eq("relationship_id", rel.id)
        .eq("assigned_date", today)
        // No unique (relationship_id, assigned_date) constraint yet: if two requests raced and
        // both inserted, the oldest row is today's question for everyone.
        .order("created_at", { ascending: true })
        .limit(1)
        .maybeSingle(),
    );
  }

  async function getOrCreateToday(rel: ActiveRelationship) {
    const existing = await findToday(rel);
    if (existing) return existing;
    const question = await pickFor(rel);
    if (!question) return null;
    // Re-read instead of trusting our insert, so racing requests agree on the same row.
    await admin
      .from("qa_assignments")
      .insert({ question_id: question.id, relationship_id: rel.id, assigned_date: today });
    return await findToday(rel);
  }

  // Every answer the couple gave around a day, whatever the question: lets a page read them alongside
  // the day's assignment instead of after it
  async function answersAround(rel: ActiveRelationship, day: string): Promise<QaAnswer[]> {
    const { from, to } = answerWindow(day);
    return must(
      await admin
        .from("qa_answers")
        .select("*")
        .eq("relationship_id", rel.id)
        .gte("submitted_at", from)
        .lt("submitted_at", to),
    ) ?? [];
  }

  const answersOf = async (rel: ActiveRelationship, assignment: QaAssignment) =>
    answersFor(assignment, await answersAround(rel, assignment.assigned_date));

  async function reassign(rel: ActiveRelationship, assignment: QaAssignment) {
    const next = await pickFor(rel, assignment.question_id);
    if (!next) return null;
    must(
      await admin
        .from("qa_assignments")
        .update({ question_id: next.id, revealed_at: null })
        .eq("id", assignment.id),
    );
    return next;
  }

  try {
    // GET /qa/current
    if (path === "/current" && req.method === "GET") {
      const rel = await getActiveRelationship();
      if (!rel) return json({ error: "No active relationship" }, 404);
      const [assignment, around, partnerRes] = await Promise.all([
        getOrCreateToday(rel),
        answersAround(rel, today),
        admin.from("profiles").select("display_name").eq("id", getPartnerId(rel)).maybeSingle(),
      ]);
      if (!assignment) return json({ error: "No questions available" }, 404);
      const answers = answersFor(assignment, around);
      const partner = must(partnerRes);
      const yourAnswer = answers.find((a: QaAnswer) => a.user_id === userId) ?? null;
      const partnerAnswer = answers.find((a: QaAnswer) => a.user_id !== userId) ?? null;
      const bothAnswered = !!yourAnswer && !!partnerAnswer;
      if (bothAnswered && !assignment.revealed_at) {
        assignment.revealed_at = new Date().toISOString();
        must(await admin.from("qa_assignments").update({ revealed_at: assignment.revealed_at }).eq("id", assignment.id));
      }
      return json({
        assignment,
        question: assignment.qa_questions,
        yourAnswer,
        partnerAnswer: bothAnswered ? partnerAnswer : null,
        partnerAnswered: !!partnerAnswer,
        bothAnswered,
        revealed: bothAnswered,
        partnerName: partner?.display_name || "Partner",
        nextQuestionAvailableIn: secondsUntilNext,
        preferredCategoryId: rel.preferred_category_id,
      });
    }

    // GET /qa/categories
    if (categoriesRead) {
      return json(must(await categoriesRead) ?? []);
    }

    // POST /qa/submit
    if (path === "/submit" && req.method === "POST") {
      const { question_id, answer_text, image_url } = await req.json();
      if (!question_id || !answer_text?.trim()) {
        return json({ error: "question_id and answer_text required" }, 400);
      }
      const rel = await getActiveRelationship();
      if (!rel) return json({ error: "No active relationship" }, 404);
      const assignment = await getOrCreateToday(rel);
      if (!assignment || assignment.question_id !== question_id) {
        return json({ error: "There's a new question for today. Refresh to see it." }, 409);
      }
      const answers = await answersOf(rel, assignment);
      if (answers.some((a: QaAnswer) => a.user_id === userId)) {
        return json({ error: "You have already answered this question" }, 400);
      }
      const answer = must(
        await admin
          .from("qa_answers")
          // qa_answers is unique on (question_id, relationship_id, user_id), so a question that
          // comes around again replaces your answer from last time.
          .upsert({
            question_id,
            relationship_id: rel.id,
            user_id: userId,
            partner_id: getPartnerId(rel),
            answer_text: answer_text.trim(),
            image_url: image_url || null,
            submitted_at: new Date().toISOString(),
            revealed_at: null,
          }, { onConflict: "question_id,relationship_id,user_id" })
          .select()
          .single(),
      );
      const bothAnswered = answers.length > 0;
      await notify(admin, {
        to: getPartnerId(rel),
        from: userId,
        kind: bothAnswered ? "qa_revealed" : "qa_answered",
      });
      return json({
        answer,
        bothAnswered,
        message: bothAnswered ? "You both answered. Your answers are revealed." : "Answer submitted. Waiting for your partner.",
      }, 201);
    }

    // POST /qa/skip: swap today's question, only while nobody has answered it.
    if (path === "/skip" && req.method === "POST") {
      const rel = await getActiveRelationship();
      if (!rel) return json({ error: "No active relationship" }, 404);
      const assignment = await getOrCreateToday(rel);
      if (!assignment) return json({ error: "No active question to skip" }, 404);
      if ((await answersOf(rel, assignment)).length) {
        return json({ error: "One of you already answered, so this question can't be skipped." }, 409);
      }
      if (!(await reassign(rel, assignment))) return json({ error: "No other questions available" }, 404);
      return json({ message: "Question skipped. Here's a new one." });
    }

    // PATCH /qa/preferred-category: also swaps today's question if it's unanswered and off-category.
    if (path === "/preferred-category" && req.method === "PATCH") {
      const { category_id } = await req.json();
      const rel = await getActiveRelationship();
      if (!rel) return json({ error: "No active relationship" }, 404);
      rel.preferred_category_id = category_id || null;
      must(await admin.from("relationships").update({ preferred_category_id: rel.preferred_category_id }).eq("id", rel.id));
      const assignment = rel.preferred_category_id && await findToday(rel);
      if (
        assignment &&
        assignment.qa_questions?.category_id !== rel.preferred_category_id &&
        !(await answersOf(rel, assignment)).length
      ) {
        await reassign(rel, assignment);
      }
      return json({ message: "Preferred category updated" });
    }

    // GET /qa/history?before=<assigned_date>&limit=30
    // `before` is the assigned_date of the oldest question the client has (`cursor` is its old name).
    // The first page also carries the partner, so the page header needs no second request.
    if (path === "/history" && req.method === "GET") {
      const limit = Math.min(Math.max(parseInt(url.searchParams.get("limit") || "20") || 20, 1), 100);
      const cursor = url.searchParams.get("before") ?? url.searchParams.get("cursor");
      if (cursor && Number.isNaN(Date.parse(cursor))) return json({ error: "Invalid before cursor" }, 400);
      const rel = await getActiveRelationship();
      if (!rel) return json({ error: "No active relationship" }, 404);

      let query = admin
        .from("qa_assignments")
        .select("id, question_id, assigned_date, revealed_at, qa_questions(*)")
        .eq("relationship_id", rel.id)
        .order("assigned_date", { ascending: false })
        .limit(limit + 1);
      if (cursor) query = query.lt("assigned_date", cursor);
      const [assignmentsRes, partnerRes] = await Promise.all([
        // qa_questions(*) is one question per assignment; without generated types the client can't know that
        query.overrideTypes<QaAssignment[], { merge: false }>(),
        cursor ? null : admin.from("profiles").select("display_name, avatar_url").eq("id", getPartnerId(rel)).maybeSingle(),
      ]);
      const assignments = must(assignmentsRes) ?? [];
      const partner = partnerRes && must(partnerRes);
      const hasMore = assignments.length > limit;
      const page = assignments.slice(0, limit);

      const answers = page.length
        ? must(
          await admin
            .from("qa_answers")
            .select("*")
            .eq("relationship_id", rel.id)
            .in("question_id", page.map((a: QaAssignment) => a.question_id)),
        ) ?? []
        : [];

      const items = page.map((a: QaAssignment) => {
        const mine = answersFor(a, answers);
        const your = mine.find((x: QaAnswer) => x.user_id === userId) ?? null;
        const partner = mine.find((x: QaAnswer) => x.user_id !== userId) ?? null;
        const both = !!your && !!partner;
        return {
          id: a.id,
          assigned_date: a.assigned_date,
          revealed_at: a.revealed_at,
          question: { id: a.qa_questions?.id, question_text: a.qa_questions?.question_text, category_id: a.qa_questions?.category_id },
          your_answer: your && { answer_text: your.answer_text, submitted_at: your.submitted_at },
          // Partner's text stays hidden until you've answered too.
          partner_answer: partner && (both
            ? { answer_text: partner.answer_text, submitted_at: partner.submitted_at }
            : { answer_text: null, submitted_at: partner.submitted_at }),
          both_answered: both,
        };
      });

      return json({
        items,
        hasMore,
        nextCursor: hasMore ? page[page.length - 1].assigned_date : null,
        partner: partner && { display_name: partner.display_name || "Partner", avatar_url: partner.avatar_url ?? null },
      });
    }

    return json({ error: "Not found" }, 404);
  } catch (err) {
    // Database errors name tables and columns: log them here, never send them to the browser
    console.error("qa function failed", req.method, path, JSON.stringify(err));
    return json({ error: "Something went wrong. Try again." }, 500);
  }
});
