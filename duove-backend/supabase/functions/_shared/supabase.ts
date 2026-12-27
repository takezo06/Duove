import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// Skips row level security: every query must name whose rows it wants, using a verified user id.
// Built once per running instance and shared by its requests; it never holds a caller's login.
export const admin = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  { auth: { persistSession: false, autoRefreshToken: false } },
);
