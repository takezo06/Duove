import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// Only checks tokens. Kept apart from the admin client so a caller's login never touches it.
const authClient = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_ANON_KEY")!,
  { auth: { persistSession: false, autoRefreshToken: false } },
);

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// The user id a token says it belongs to. NOT proof: anyone can write a token, so this is only used to
// start reads early. It ends up inside query filters, so anything but a plain uuid is refused.
function claimedUserId(token: string): string | null {
  try {
    const part = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const { sub } = JSON.parse(atob(part));
    return typeof sub === "string" && UUID.test(sub) ? sub : null;
  } catch {
    return null;
  }
}

async function verify(token: string, claimed: string): Promise<string | null> {
  const { data: { user } } = await authClient.auth.getUser(token);
  return user?.id === claimed ? claimed : null;
}

export interface Session {
  // The caller's id once Supabase Auth has confirmed the token, or null
  verified: Promise<string | null>;
  // Runs a read at the same time as the login check instead of after it. The result is held back until the
  // check passes and rejects if it fails, so nothing reaches an unverified caller. Call it before awaiting
  // `verified`. READS ONLY: the read itself runs before we know who is asking, so a write here would be a hole.
  prefetch<T>(read: (userId: string) => PromiseLike<T>): Promise<T>;
}

export function openSession(req: Request): Session {
  const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  const claimed = claimedUserId(token);
  const verified = claimed ? verify(token, claimed) : Promise.resolve(null);
  return {
    verified,
    prefetch<T>(read: (userId: string) => PromiseLike<T>): Promise<T> {
      const held = (async () => {
        if (!claimed) throw new Error("Unauthorized");
        const [result, userId] = await Promise.all([read(claimed), verified]);
        if (!userId) throw new Error("Unauthorized");
        return result;
      })();
      // A route may answer without ever using it; awaiting `held` still throws
      held.catch(() => {});
      return held;
    },
  };
}
