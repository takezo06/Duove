import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { corsHeaders, handleOptions } from "../_shared/cors.ts";
import { admin } from "../_shared/supabase.ts";
import { openSession } from "../_shared/auth.ts";

serve(async (req) => {
  if (req.method === "OPTIONS") return handleOptions();

  const url = new URL(req.url);
  const path = url.pathname.replace(/^\/profile/, "").replace(/\/+$/, "") || "/";

  const session = openSession(req);
  const profileRead = path === "/" && req.method === "GET"
    ? session.prefetch((id) => admin.from("profiles").select("*").eq("id", id).single())
    : null;
  const userId = await session.verified;
  if (!userId) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  // GET /profile
  if (profileRead) {
    const { data } = await profileRead;
    return new Response(JSON.stringify(data || {}), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  // PATCH /profile
  if (path === "/" && req.method === "PATCH") {
    const json = (body: unknown, status = 200) =>
      new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") return json({ error: "Invalid request body" }, 400);
    // Only what the app edits: name, photo, the "Do you have periods?" answer and the usual cycle lengths
    const update: Record<string, unknown> = {};
    if ("display_name" in body) {
      if (typeof body.display_name !== "string" || !body.display_name.trim()) return json({ error: "Your name can't be empty." }, 400);
      update.display_name = body.display_name.trim().slice(0, 40);
    }
    // A photo must be one this user uploaded to their own folder in the avatars bucket,
    // never an outside address (it could track when the partner opens the app)
    let keepPhoto: string | null | undefined;
    if ("avatar_url" in body) {
      if (body.avatar_url === null) keepPhoto = null;
      else {
        const prefix = `${Deno.env.get("SUPABASE_URL")}/storage/v1/object/public/avatars/${userId}/`;
        const file = typeof body.avatar_url === "string" && body.avatar_url.startsWith(prefix) ? body.avatar_url.slice(prefix.length) : "";
        if (!/^\d+\.(webp|jpg|gif)$/.test(file)) return json({ error: "Invalid photo." }, 400);
        keepPhoto = file;
      }
      update.avatar_url = body.avatar_url;
    }
    if ("has_periods" in body) {
      if (body.has_periods !== null && typeof body.has_periods !== "boolean") return json({ error: "Invalid answer." }, 400);
      update.has_periods = body.has_periods;
    }
    // Usual cycle and period length (optional): whole days in the ranges the cycle math accepts, or null to clear
    const lengthOf = (v: unknown, min: number, max: number) =>
      v === null ? null : Number.isInteger(v) && (v as number) >= min && (v as number) <= max ? (v as number) : undefined;
    if ("usual_cycle_length" in body) {
      const v = lengthOf(body.usual_cycle_length, 21, 45);
      if (v === undefined) return json({ error: "A usual cycle is between 21 and 45 days." }, 400);
      update.usual_cycle_length = v;
    }
    if ("usual_period_length" in body) {
      const v = lengthOf(body.usual_period_length, 2, 10);
      if (v === undefined) return json({ error: "A usual period is between 2 and 10 days." }, 400);
      update.usual_period_length = v;
    }
    if (!Object.keys(update).length) return json({ error: "Nothing to update." }, 400);
    const { data, error } = await admin
      .from("profiles")
      .update(update)
      .eq("id", userId)
      .select()
      .single();
    if (error) return json({ error: "Your changes didn't save. Try again." }, 500);

    // Only after the profile points at the new photo: delete every other file in the user's folder,
    // which covers the old photo and any upload whose save failed. A failed sweep is retried on the next change.
    if (keepPhoto !== undefined) {
      const bucket = admin.storage.from("avatars");
      const { data: files } = await bucket.list(userId, { limit: 1000 });
      const stale = (files ?? []).filter((f) => f.name !== keepPhoto).map((f) => `${userId}/${f.name}`);
      if (stale.length) {
        const { error: removeError } = await bucket.remove(stale);
        if (removeError) console.error("Old photos not removed", userId, removeError.message);
      }
    }
    return json(data);
  }

  return new Response(JSON.stringify({ error: "Not found" }), {
    status: 404,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
});
