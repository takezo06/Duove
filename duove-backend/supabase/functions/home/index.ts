import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { corsHeaders, handleOptions } from "../_shared/cors.ts";
import { admin } from "../_shared/supabase.ts";
import { openSession } from "../_shared/auth.ts";
import { background } from "../_shared/background.ts";
import { deleteDoneBefore, doneBefore, doneCutoff } from "../_shared/cravings.ts";
import { cycleOverviewOf, myCycleOf, sharesCycle } from "../_shared/cycle.ts";
import { readRelationship } from "../_shared/relationship.ts";
import { statsOf } from "../_shared/stats.ts";
import { partnerOf, type ActiveRelationship, type QaAnswer } from "../_shared/types.ts";
import { answersFor, answerWindow, clock } from "../qa/day.mts";

// Everything the dashboard shows, in one request: the relationship is read alongside the login check, and
// everything that hangs off it in one go after that. Only reads, so it can run before the login is confirmed.
// The pieces have the shapes their own routes answer with, built by the same shared code, so the privacy
// rules live in one place. If this route fails, the dashboard falls back to those routes.

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const must = <T>({ data, error }: { data: T; error: unknown }) => {
  if (error) throw error;
  return data;
};

async function latestLetterOf(rel: ActiveRelationship) {
  return must(
    await admin.from("love_letters").select("heading, sender_name").eq("relationship_id", rel.id)
      .order("created_at", { ascending: false }).limit(1).maybeSingle(),
  );
}

async function cravingsOf(rel: ActiveRelationship, cutoff: number) {
  const rows = must(await admin.from("cravings").select("*").eq("relationship_id", rel.id).order("created_at", { ascending: false }));
  return (rows ?? []).filter((c) => !doneBefore(c, cutoff));
}

// Today's question and who has answered it, never what they wrote. null when today's hasn't been picked yet:
// picking writes, so that's left to GET /qa/current.
async function questionOf(rel: ActiveRelationship, userId: string, today: string) {
  const { from, to } = answerWindow(today);
  const [assignmentRes, answersRes] = await Promise.all([
    admin.from("qa_assignments").select("question_id, assigned_date, qa_questions(question_text)")
      .eq("relationship_id", rel.id).eq("assigned_date", today)
      .order("created_at", { ascending: true }).limit(1)
      // One question per assignment; without generated types the client can't know that
      .overrideTypes<{ question_id: string; assigned_date: string; qa_questions: { question_text: string } | null }[], { merge: false }>(),
    admin.from("qa_answers").select("user_id, question_id, submitted_at")
      .eq("relationship_id", rel.id).gte("submitted_at", from).lt("submitted_at", to),
  ]);
  const assignment = must(assignmentRes)?.[0];
  const around: Pick<QaAnswer, "user_id" | "question_id" | "submitted_at">[] = must(answersRes) ?? [];
  if (!assignment?.qa_questions) return null;
  const answers = answersFor(assignment, around);
  return {
    question_text: assignment.qa_questions.question_text,
    youAnswered: answers.some((a) => a.user_id === userId),
    partnerAnswered: answers.some((a) => a.user_id !== userId),
  };
}

async function currentMethodsOf(ids: string[]) {
  return must(
    await admin.from("contraception_methods").select("user_id, id, method, details, started_on, ended_on, shared")
      .in("user_id", ids).is("ended_on", null),
  ) ?? [];
}

async function readHome(userId: string, today: string, cutoff: number) {
  const profileRead = (async () =>
    await admin.from("profiles").select("display_name, avatar_url, created_at").eq("id", userId).maybeSingle())();
  const mine = myCycleOf(userId);
  mine.catch(() => {}); // not used when unpaired; awaiting it below still throws
  const relationship: ActiveRelationship | null = must(await readRelationship(userId));
  const own = must(await profileRead);
  const profile = own && { display_name: own.display_name, avatar_url: own.avatar_url };
  if (!relationship) {
    return { profile, stats: null, overview: null, cravings: [], letter: null, question: null, contraception: null };
  }

  const partnerId = partnerOf(relationship, userId);
  const [stats, overview, cravings, letter, question, methods] = await Promise.all([
    statsOf(relationship, userId, profileRead),
    cycleOverviewOf(relationship, userId, mine),
    cravingsOf(relationship, cutoff),
    latestLetterOf(relationship),
    questionOf(relationship, userId, today),
    currentMethodsOf([userId, partnerId]),
  ]);
  const methodOf = (id: string) => {
    const row = methods.find((m) => m.user_id === id);
    if (!row) return null;
    const { user_id: _owner, ...method } = row;
    return method;
  };
  // The partner's method only while it's shared and they still track a cycle, as in /contraception/overview.
  // An unshared cycle has no periods in the overview, so the rule reads the same from here.
  const theirs = methodOf(partnerId);
  const theirsShown = !!theirs?.shared && sharesCycle(overview.partner.hasPeriods, overview.partner.periods.length);
  return {
    profile, stats, overview, cravings, letter, question,
    contraception: {
      me: { method: methodOf(userId) },
      partner: theirsShown ? { shared: true, method: theirs } : { shared: false },
    },
  };
}

serve(async (req) => {
  if (req.method === "OPTIONS") return handleOptions();

  const url = new URL(req.url);
  const path = url.pathname.replace(/^\/home/, "").replace(/\/+$/, "") || "/";
  const session = openSession(req);
  const cutoff = doneCutoff();
  // "Today" is the caller's local day, as in the qa function
  const homeRead = path === "/" && req.method === "GET"
    ? session.prefetch((id) => readHome(id, clock(url.searchParams.get("tz")).today, cutoff))
    : null;

  try {
    if (!(await session.verified)) return json({ error: "Unauthorized" }, 401);
    if (!homeRead) return json({ error: "Not found" }, 404);
    const home = await homeRead;
    // Opening the cravings list clears the old ones; the dashboard shows that list too
    if (home.stats) await background(deleteDoneBefore(cutoff));
    return json(home);
  } catch (err) {
    // Database errors name tables and columns: log them here, never send them to the browser
    console.error("home failed", err);
    return json({ error: "Something went wrong. Try again." }, 500);
  }
});
