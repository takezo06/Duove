import { admin } from "./supabase.ts";

// The caller's active relationship: { data: null } when not paired
export const readRelationship = async (userId: string) =>
  await admin
    .from("relationships")
    .select("*")
    .or(`user_id.eq.${userId},partner_id.eq.${userId}`)
    .eq("status", "active")
    .maybeSingle();
