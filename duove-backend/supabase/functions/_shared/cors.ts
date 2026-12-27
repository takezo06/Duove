export const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS, PATCH",
  // Private answers that change: browsers must never keep a copy
  "Cache-Control": "no-store",
};

// Browsers ask permission (this OPTIONS request) before each call. Max-Age lets them remember the answer for
// two hours, the longest Chrome allows; without it they ask again after five seconds, one extra trip per call.
export function handleOptions() {
  return new Response("ok", { headers: { ...corsHeaders, "Access-Control-Max-Age": "7200" } });
}
