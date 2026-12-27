import { admin } from "./supabase.ts";
import { partnerOf, type ActiveRelationship } from "./types.ts";

// The cycle overview and the rule for sharing a cycle, for the cycles function and GET /home

// Same rule as showsCycle in the client: a yes, or no answer and at least this many logged periods
export const MIN_PERIODS_TO_SHOW = 2;
export const sharesCycle = (hasPeriods: boolean | null, periods: number) =>
  hasPeriods === true || (hasPeriods === null && periods >= MIN_PERIODS_TO_SHOW);

export const addDays = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
// The latest "today" anywhere on Earth (UTC+14), so nobody's today is rejected as the future
export const latestToday = () => addDays(new Date().toISOString().slice(0, 10), 1);

export const periodsOf = async (id: string) => {
  const { data, error } = await admin.from("cycle_logs").select("id, start_date, end_date").eq("user_id", id).order("start_date", { ascending: true });
  if (error) throw error; // never check an overlap against a list that didn't load
  return data || [];
};
// Days with a positive ovulation test in the last 400 days: they place ovulation in the predictions.
// A database without the column yet reads as none rather than failing the page.
export async function positiveTestsOf(id: string) {
  const { data, error } = await admin
    .from("daily_symptom_logs").select("log_date").eq("user_id", id).eq("ovulation_test", "positive")
    .gte("log_date", addDays(latestToday(), -400)).order("log_date", { ascending: true });
  if (error) console.error("cycles ovulation tests not read", error.message);
  return error ? [] : (data ?? []).map((r: { log_date: string }) => r.log_date);
}
// profiles.has_periods is the answer to "Do you have periods?" (null until asked). Read with select("*")
// so a database without the column yet reads as "not answered" instead of failing.
export const hasPeriodsOf = (row: Record<string, unknown> | null | undefined) =>
  typeof row?.has_periods === "boolean" ? row.has_periods : null;
// The usual cycle and period length from the profile (null when not set, or before the columns exist)
export const usualOf = (row: Record<string, unknown> | null | undefined) => ({
  cycle: typeof row?.usual_cycle_length === "number" ? row.usual_cycle_length : null,
  period: typeof row?.usual_period_length === "number" ? row.usual_period_length : null,
});

// The caller's own half of the overview: their periods and positive test days
export const myCycleOf = (userId: string) => Promise.all([periodsOf(userId), positiveTestsOf(userId)]);

// Both partners' answers, periods, usual lengths and positive ovulation test days.
// A partner's cycle data comes only when their cycle is shared (sharesCycle).
export async function cycleOverviewOf(relationship: ActiveRelationship, userId: string, mine: ReturnType<typeof myCycleOf>) {
  const partnerId = partnerOf(relationship, userId);
  const [{ data: profiles, error }, [periods, tests], theirs, theirTests] = await Promise.all([
    admin.from("profiles").select("*").in("id", [userId, partnerId]),
    mine,
    periodsOf(partnerId),
    positiveTestsOf(partnerId),
  ]);
  if (error) throw error;
  const profile = (id: string) => profiles?.find((p) => p.id === id);
  const partnerHasPeriods = hasPeriodsOf(profile(partnerId));
  const shared = sharesCycle(partnerHasPeriods, theirs.length);
  return {
    me: { name: profile(userId)?.display_name || "You", hasPeriods: hasPeriodsOf(profile(userId)), periods, usual: usualOf(profile(userId)), positiveTests: tests },
    partner: {
      name: profile(partnerId)?.display_name || "Partner",
      hasPeriods: partnerHasPeriods,
      periods: shared ? theirs : [],
      usual: shared ? usualOf(profile(partnerId)) : { cycle: null, period: null },
      positiveTests: shared ? theirTests : [],
    },
  };
}
