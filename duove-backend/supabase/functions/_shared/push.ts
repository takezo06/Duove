import webpush from "npm:web-push@3.6.7";

export type PushKind = "letter" | "craving_added" | "craving_fulfilled" | "qa_answered" | "qa_revealed" | "partner_joined";

export const PUSH_KINDS: PushKind[] = ["letter", "craving_added", "craving_fulfilled", "qa_answered", "qa_revealed", "partner_joined"];

// Lock screen copy is generic. Nothing the partner wrote goes in a push.
const TEXT: Record<PushKind, { body: (name: string) => string; url: string }> = {
  letter: { body: (n) => `${n} sent you a letter`, url: "/love-letters" },
  craving_added: { body: (n) => `${n} added a craving`, url: "/cravings" },
  craving_fulfilled: { body: (n) => `${n} fulfilled your craving`, url: "/cravings" },
  qa_answered: { body: (n) => `${n} answered today's question`, url: "/qa" },
  qa_revealed: { body: () => "Your answers to today's question are revealed", url: "/qa" },
  partner_joined: { body: (n) => `${n} joined you on Duove`, url: "/" },
};

// Set up once per instance, on the first push
let vapidState: "unknown" | "ready" | "missing" = "unknown";

function setupVapid(): boolean {
  if (vapidState !== "unknown") return vapidState === "ready";
  const subject = Deno.env.get("VAPID_SUBJECT");
  const publicKey = Deno.env.get("VAPID_PUBLIC_KEY");
  const privateKey = Deno.env.get("VAPID_PRIVATE_KEY");
  if (!subject || !publicKey || !privateKey) {
    vapidState = "missing";
    console.error("push: VAPID env vars missing, pushes are off");
    return false;
  }
  webpush.setVapidDetails(subject, publicKey, privateKey);
  vapidState = "ready";
  return true;
}

// Supabase's runtime keeps the function alive for a promise handed to waitUntil after the response is sent
declare const EdgeRuntime: { waitUntil(p: Promise<unknown>): void } | undefined;

// Sends one push to every device of `to`, unless `to` turned `kind` off. Never throws; logs failures.
// `from` is the acting user's id (used for {name}). Does nothing if to === from or VAPID env is missing.
// Callers await this after their main write. On Supabase it returns at once and sends in the background,
// so the person who acted never waits on push services.
// deno-lint-ignore no-explicit-any
export function notify(admin: any, opts: { to: string; from: string; kind: PushKind }): Promise<void> {
  const sending = send(admin, opts);
  if (typeof EdgeRuntime !== "undefined") {
    EdgeRuntime.waitUntil(sending);
    return Promise.resolve();
  }
  return sending;
}

// deno-lint-ignore no-explicit-any
async function send(admin: any, opts: { to: string; from: string; kind: PushKind }): Promise<void> {
  try {
    const { to, from, kind } = opts;
    if (to === from) return;
    if (!setupVapid()) return;

    const { data: recipient, error: recipientError } = await admin
      .from("profiles")
      .select("push_prefs")
      .eq("id", to)
      .maybeSingle();
    if (recipientError) {
      console.error("push: could not load recipient prefs", recipientError.message);
      return;
    }
    if (recipient?.push_prefs?.[kind] === false) return;

    const { data: sender } = await admin
      .from("profiles")
      .select("display_name")
      .eq("id", from)
      .maybeSingle();
    const name = sender?.display_name || "Your partner";

    const { body, url } = TEXT[kind];
    const payload = JSON.stringify({ title: "Duove", body: body(name), url, tag: kind });

    const { data: subs, error: subsError } = await admin
      .from("push_subscriptions")
      .select("id, endpoint, p256dh, auth")
      .eq("user_id", to);
    if (subsError) {
      console.error("push: could not load subscriptions", subsError.message);
      return;
    }
    if (!subs?.length) return;

    const results = await Promise.allSettled(
      // deno-lint-ignore no-explicit-any
      subs.map((sub: any) =>
        webpush.sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
          payload,
          { TTL: 86400, urgency: "normal" }
        ).then(
          () => admin.from("push_subscriptions").update({ last_used_at: new Date().toISOString() }).eq("id", sub.id),
          async (err: { statusCode?: number; message?: string }) => {
            if (err?.statusCode === 404 || err?.statusCode === 410) {
              // The device unsubscribed or its browser expired the subscription
              await admin.from("push_subscriptions").delete().eq("id", sub.id);
            } else {
              console.error("push: send failed", sub.id, err?.statusCode ?? "", err?.message ?? "");
            }
          }
        )
      )
    );
    const failed = results.filter((r) => r.status === "rejected").length;
    if (failed) console.error("push: unexpected errors on", failed, "devices");
  } catch (err) {
    console.error("push: notify failed", err instanceof Error ? err.message : String(err));
  }
}
