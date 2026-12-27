// Supabase's runtime keeps the function alive for a promise handed to waitUntil after the response is sent
declare const EdgeRuntime: { waitUntil(p: Promise<unknown>): void } | undefined;

// Work the caller shouldn't wait for. On Supabase this resolves at once and the work goes on behind the
// response; elsewhere it resolves when the work is done. The work must handle its own errors.
export function background(work: Promise<void>): Promise<void> {
  if (typeof EdgeRuntime === "undefined") return work;
  EdgeRuntime.waitUntil(work);
  return Promise.resolve();
}
