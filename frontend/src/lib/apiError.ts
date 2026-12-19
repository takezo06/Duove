// The backend's `{ error }` message from a failed axios call, or the fallback.
export const apiError = (err: unknown, fallback: string) =>
  (err as { response?: { data?: { error?: string } } })?.response?.data?.error || fallback;

// The HTTP status of a failed axios call, if the server answered at all.
export const apiStatus = (err: unknown) =>
  (err as { response?: { status?: number } })?.response?.status;
