import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { corsHeaders, handleOptions } from "../_shared/cors.ts";
import { admin } from "../_shared/supabase.ts";
import { openSession } from "../_shared/auth.ts";
import { readRelationship } from "../_shared/relationship.ts";
import { background } from "../_shared/background.ts";
import { notify } from "../_shared/push.ts";

const DAY_MS = 24 * 60 * 60 * 1000;

async function deleteDoneBefore(cutoff: number): Promise<void> {
  const { error } = await admin
    .from("cravings")
    .delete()
    .eq("fulfilled", true)
    .lt("fulfilled_at", new Date(cutoff).toISOString());
  if (error) console.error("cravings cleanup failed", error);
}

serve(async (req) => {
  if (req.method === "OPTIONS") return handleOptions();

  const url = new URL(req.url);
  // Remove /cravings prefix; default to "/"
  const path = url.pathname.replace(/^\/cravings/, "").replace(/\/+$/, "") || "/";

  const session = openSession(req);
  // The list comes with the relationship in one query; everything else only needs the relationship
  const listRead = path === "/" && req.method === "GET"
    ? session.prefetch((id) =>
      admin
        .from("relationships")
        .select("id, cravings(*)")
        .or(`user_id.eq.${id},partner_id.eq.${id}`)
        .eq("status", "active")
        .order("created_at", { referencedTable: "cravings", ascending: false })
        .maybeSingle()
    )
    : null;
  const relationshipRead = listRead ? null : session.prefetch(readRelationship);
  const userId = await session.verified;
  if (!userId) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

  // Every request works on the caller's own relationship; ids sent by the browser are ignored.
  const getActiveRelationship = async () => (await relationshipRead)?.data;

  // ✅ GET /cravings
  if (listRead) {
    const { data: relationship, error } = await listRead;
    if (error) {
      console.error("cravings list failed", error);
      return json({ error: "Couldn't load your cravings. Try again." }, 500);
    }
    if (!relationship) return json([]);

    // Cravings marked done more than 24 hours ago are over: leave them out of this answer,
    // and delete them without making the caller wait
    const cutoff = Date.now() - DAY_MS;
    await background(deleteDoneBefore(cutoff));
    return json(
      relationship.cravings.filter((c) => !(c.fulfilled && c.fulfilled_at && Date.parse(c.fulfilled_at) < cutoff)),
    );
  }

  // POST /cravings
  if (path === "/" && req.method === "POST") {
    const relationship = await getActiveRelationship();
    if (!relationship) return json({ error: "No active relationship" }, 404);

    const { content, category } = await req.json();
    const partnerId = relationship.user_id === userId ? relationship.partner_id : relationship.user_id;

    const { data, error } = await admin
      .from("cravings")
      .insert({
        relationship_id: relationship.id,
        user_id: userId,
        partner_id: partnerId,
        content,
        category,
      })
      .select()
      .single();

    if (error) return json({ error: "Couldn't save this craving" }, 500);
    await notify(admin, { to: partnerId, from: userId, kind: "craving_added" });
    return json(data, 201);
  }

  // PATCH /cravings/:id/toggle
  if (path.match(/^\/[\w-]+\/toggle$/) && req.method === "PATCH") {
    const relationship = await getActiveRelationship();
    if (!relationship) return json({ error: "Not found" }, 404);

    const cravingId = path.split("/")[1];
    const { data: existing } = await admin
      .from("cravings")
      .select("fulfilled, user_id")
      .eq("id", cravingId)
      .eq("relationship_id", relationship.id)
      .maybeSingle();
    if (!existing) return json({ error: "Not found" }, 404);

    const { data } = await admin
      .from("cravings")
      .update({
        fulfilled: !existing.fulfilled,
        fulfilled_at: existing.fulfilled ? null : new Date().toISOString(),
      })
      .eq("id", cravingId)
      .eq("relationship_id", relationship.id)
      .select()
      .single();

    if (data && !existing.fulfilled && existing.user_id !== userId) {
      await notify(admin, { to: existing.user_id, from: userId, kind: "craving_fulfilled" });
    }
    return json(data);
  }

  // DELETE /cravings/:id
  if (path.match(/^\/[\w-]+$/) && req.method === "DELETE") {
    const relationship = await getActiveRelationship();
    if (!relationship) return json({ error: "Not found" }, 404);

    const cravingId = path.split("/")[1];
    await admin
      .from("cravings")
      .delete()
      .eq("id", cravingId)
      .eq("relationship_id", relationship.id);
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  return json({ error: "Not found" }, 404);
});
