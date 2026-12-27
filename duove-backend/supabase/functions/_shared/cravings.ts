import { admin } from "./supabase.ts";

// A craving marked done stays on the board for a day, then it's over
export const doneCutoff = () => Date.now() - 24 * 60 * 60 * 1000;
export const doneBefore = (c: { fulfilled: boolean | null; fulfilled_at: string | null }, cutoff: number) =>
  !!c.fulfilled && !!c.fulfilled_at && Date.parse(c.fulfilled_at) < cutoff;

export async function deleteDoneBefore(cutoff: number): Promise<void> {
  const { error } = await admin
    .from("cravings")
    .delete()
    .eq("fulfilled", true)
    .lt("fulfilled_at", new Date(cutoff).toISOString());
  if (error) console.error("cravings cleanup failed", error);
}
