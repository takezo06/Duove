import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { corsHeaders, handleOptions } from "../_shared/cors.ts";
import { admin } from "../_shared/supabase.ts";
import { openSession } from "../_shared/auth.ts";

// The event kinds a person can switch off. A copy of the list in duove-backend/supabase/functions/_shared/push.ts;
// the two must match. Keep them in step when a kind is added.
const PUSH_KINDS = ["letter", "craving_added", "craving_fulfilled", "qa_answered", "qa_revealed", "partner_joined"] as const;
type PushKind = (typeof PUSH_KINDS)[number];

const MAX_ENDPOINT = 1000;
const MAX_KEY = 200;

// A push endpoint is a https URL from a browser's push service.
function isEndpoint(v: unknown): v is string {
  if (typeof v !== "string" || v.length === 0 || v.length > MAX_ENDPOINT) return false;
  try {
    return new URL(v).protocol === "https:";
  } catch {
    return false;
  }
}

function isKey(v: unknown): v is string {
  return typeof v === "string" && v.length > 0 && v.length <= MAX_KEY;
}

// What a browser sends when it subscribes; every field is checked before use
interface SubscriptionBody {
  endpoint?: unknown;
  keys?: { p256dh?: unknown; auth?: unknown } | null;
}

serve(async (req) => {
  if (req.method === "OPTIONS") return handleOptions();

  const url = new URL(req.url);
  const path = url.pathname.replace(/^\/push/, "").replace(/\/+$/, "") || "/";

  async function storedPrefs(id: string): Promise<{ data: unknown; error: unknown }> {
    const { data, error } = await admin.from("profiles").select("push_prefs").eq("id", id).maybeSingle();
    return { data: data?.push_prefs ?? {}, error };
  }

  const session = openSession(req);
  const prefsRead = path === "/prefs" && req.method === "GET" ? session.prefetch(storedPrefs) : null;
  const userId = await session.verified;
  if (!userId) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  // Database errors name tables and columns: log them here, never send them to the browser
  const failed = (error: unknown) => {
    console.error("push failed", req.method, path, error);
    return json({ error: "Something went wrong. Try again." }, 500);
  };

  // Missing switches count as on
  function fullPrefs(stored: unknown): Record<PushKind, boolean> {
    const s = (stored && typeof stored === "object" ? stored : {}) as Record<string, unknown>;
    const out = {} as Record<PushKind, boolean>;
    for (const kind of PUSH_KINDS) out[kind] = s[kind] !== false;
    return out;
  }

  // POST /push/subscribe: this device gets pushes for the caller. If another account on this browser used the
  // same endpoint, the row moves to the caller.
  if (path === "/subscribe" && req.method === "POST") {
    const body: SubscriptionBody | null = await req.json().catch(() => null);
    if (!body || typeof body !== "object") return json({ error: "Invalid request body" }, 400);
    const keys = body.keys;
    if (!isEndpoint(body.endpoint) || !keys || typeof keys !== "object" || !isKey(keys.p256dh) || !isKey(keys.auth)) {
      return json({ error: "That device couldn't be saved for notifications. Try turning them on again." }, 400);
    }
    const { error } = await admin
      .from("push_subscriptions")
      .upsert(
        { user_id: userId, endpoint: body.endpoint, p256dh: keys.p256dh, auth: keys.auth },
        { onConflict: "endpoint" },
      );
    if (error) return failed(error);
    return json({ ok: true }, 201);
  }

  // POST /push/unsubscribe: stop pushes to this device for the caller
  if (path === "/unsubscribe" && req.method === "POST") {
    const body: SubscriptionBody | null = await req.json().catch(() => null);
    if (!body || typeof body !== "object" || !isEndpoint(body.endpoint)) {
      return json({ error: "Invalid request body" }, 400);
    }
    const { error } = await admin
      .from("push_subscriptions")
      .delete()
      .eq("endpoint", body.endpoint)
      .eq("user_id", userId);
    if (error) return failed(error);
    return json({ ok: true });
  }

  // GET /push/prefs
  if (prefsRead) {
    const { data, error } = await prefsRead;
    if (error) return failed(error);
    return json(fullPrefs(data));
  }

  // PUT /push/prefs: a partial object. Unknown keys are ignored; known keys must be booleans.
  if (path === "/prefs" && req.method === "PUT") {
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object" || Array.isArray(body)) return json({ error: "Invalid request body" }, 400);
    const changes: Partial<Record<PushKind, boolean>> = {};
    for (const kind of PUSH_KINDS) {
      if (!(kind in body)) continue;
      const value = (body as Record<string, unknown>)[kind];
      if (typeof value !== "boolean") return json({ error: "Notification settings must be on or off" }, 400);
      changes[kind] = value;
    }
    const { data: stored, error: readError } = await storedPrefs(userId);
    if (readError) return failed(readError);
    const merged = { ...(stored as Record<string, unknown>), ...changes };
    const { error } = await admin.from("profiles").update({ push_prefs: merged }).eq("id", userId);
    if (error) return failed(error);
    return json(fullPrefs(merged));
  }

  // GET /push/key: the public VAPID key the browser subscribes with
  if (path === "/key" && req.method === "GET") {
    const publicKey = Deno.env.get("VAPID_PUBLIC_KEY");
    if (!publicKey) {
      console.error("push failed: VAPID_PUBLIC_KEY is not set");
      return json({ error: "Notifications are unavailable right now" }, 503);
    }
    return json({ publicKey });
  }

  return json({ error: "Not found" }, 404);
});
