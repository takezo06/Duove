import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { corsHeaders, handleOptions } from "../_shared/cors.ts";
import { admin } from "../_shared/supabase.ts";
import { openSession } from "../_shared/auth.ts";
import { readRelationship } from "../_shared/relationship.ts";
import { statsOf } from "../_shared/stats.ts";
import { removeLetterPhotos } from "../_shared/letterPhotos.ts";
import { notify } from "../_shared/push.ts";
import { partnerOf, type ActiveRelationship } from "../_shared/types.ts";

// ---------- Pairing helpers ----------
// deno-lint-ignore no-explicit-any
async function isPaired(admin: any, userId: string): Promise<boolean> {
  const { data } = await admin
    .from("relationships")
    .select("id")
    .eq("status", "active")
    .or(`user_id.eq.${userId},partner_id.eq.${userId}`)
    .limit(1);
  return (data?.length ?? 0) > 0;
}

// The invite code this person made and nobody has used yet
const readPendingInvite = async (userId: string) =>
  await admin
    .from("relationships")
    .select("invite_code")
    .eq("user_id", userId)
    .eq("status", "pending")
    .limit(1)
    .maybeSingle();

// 32 characters with the look-alikes (0/O, 1/I) left out. 256 is a multiple of 32, so every
// character is equally likely; 8 of them give about a trillion codes.
const INVITE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function newInviteCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return Array.from(bytes, (b) => INVITE_ALPHABET[b % 32]).join("");
}

function serverError(where: string, error: unknown): Response {
  // Database errors name tables and columns: log them here, never send them to the browser
  console.error("relationships failed", where, error);
  return new Response(JSON.stringify({ error: "Something went wrong. Try again." }), {
    status: 500,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function alreadyPaired(message: string): Response {
  return new Response(JSON.stringify({ error: message }), {
    status: 409,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

// ---------- Main function ----------
serve(async (req) => {
  if (req.method === "OPTIONS") return handleOptions();

  const url = new URL(req.url);
  // Path: /relationships/stats -> /stats, etc.
  const path = url.pathname
    .replace(/^\/api/, "")
    .replace(/^\/relationships/, "")
    .replace(/\/+$/, "") || "/";

  const session = openSession(req);
  const relationshipRead = session.prefetch(readRelationship);
  const joinedRead = path === "/stats" && req.method === "GET"
    ? session.prefetch((id) => admin.from("profiles").select("created_at").eq("id", id).single())
    : null;
  const pendingRead = path === "/pending" && req.method === "GET" ? session.prefetch(readPendingInvite) : null;
  const userId = await session.verified;
  if (!userId) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const getActiveRelationship = async () => (await relationshipRead).data;

  const getPartnerId = (rel: ActiveRelationship) => partnerOf(rel, userId);

  // GET /relationships/stats
  if (joinedRead) {
    const relationship = await getActiveRelationship();
    if (!relationship) {
      return new Response(JSON.stringify({ error: "No active relationship found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify(await statsOf(relationship, userId, joinedRead)), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  // GET /relationships/me
  if (path === "/me" && req.method === "GET") {
    const relationship = await getActiveRelationship();
    if (!relationship) {
      return new Response(JSON.stringify({ error: "No active relationship" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const partnerId = getPartnerId(relationship);
    const { data: partnerProfile } = await admin
      .from("profiles")
      .select("display_name")
      .eq("id", partnerId)
      .single();
    return new Response(
      JSON.stringify({
        relationship,
        partner: { id: partnerId, display_name: partnerProfile?.display_name || "Partner" },
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  // GET /relationships/pending
  if (pendingRead) {
    const { data } = await pendingRead;
    if (!data) {
      return new Response(JSON.stringify({ error: "No pending invite" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    return new Response(JSON.stringify(data), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  // POST /relationships/invite
  if (path === "/invite" && req.method === "POST") {
    if (await isPaired(admin, userId)) {
      return alreadyPaired("You're already paired");
    }
    // One open invite per person: hand back the one that exists instead of piling up codes
    const { data: existing } = await readPendingInvite(userId);
    if (existing) {
      return new Response(JSON.stringify({ invite_code: existing.invite_code }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    let inviteCode = "";
    for (let attempt = 0; attempt < 3; attempt++) {
      inviteCode = newInviteCode();
      const { error } = await admin
        .from("relationships")
        .insert({ user_id: userId, invite_code: inviteCode, status: "pending" });
      if (!error) break;
      // 23505: the code is already taken (unique invite_code), so draw another
      if (error.code !== "23505" || attempt === 2) return serverError("invite", error);
    }
    return new Response(JSON.stringify({ invite_code: inviteCode }), {
      status: 201,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  // POST /relationships/join
  if (path === "/join" && req.method === "POST") {
    const { invite_code } = await req.json();
    const { data: pending } = await admin
      .from("relationships")
      .select("*")
      .eq("invite_code", invite_code?.trim().toUpperCase())
      .eq("status", "pending")
      .maybeSingle();
    if (!pending) {
      return new Response(JSON.stringify({ error: "Invite code not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (pending.user_id === userId) {
      return new Response(JSON.stringify({ error: "You can't join your own invite" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (await isPaired(admin, userId)) {
      return alreadyPaired("You're already paired");
    }
    if (await isPaired(admin, pending.user_id)) {
      return alreadyPaired("This invite is no longer available");
    }
    const { data, error } = await admin
      .from("relationships")
      .update({ partner_id: userId, status: "active", paired_at: new Date().toISOString() })
      .eq("id", pending.id)
      .eq("status", "pending")
      .select()
      .single();
    if (error) {
      // The database trigger blocks a second active relationship (23505).
      if (error.code === "23505") return alreadyPaired("You're already paired");
      return new Response(JSON.stringify({ error: "Couldn't join this invite" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    // Remove the joiner's own unused invite so it can't pull in someone else later.
    await admin
      .from("relationships")
      .delete()
      .eq("user_id", userId)
      .eq("status", "pending");
    await notify(admin, { to: pending.user_id, from: userId, kind: "partner_joined" });
    return new Response(JSON.stringify(data), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  // PATCH /relationships/anniversary
  if (path === "/anniversary" && req.method === "PATCH") {
    const { anniversary_date } = await req.json();
    const relationship = await getActiveRelationship();
    const { data } = await admin
      .from("relationships")
      .update({ anniversary_date })
      .eq("id", relationship?.id)
      .select()
      .single();
    return new Response(JSON.stringify(data), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  // DELETE /relationships
  if (path === "/" && req.method === "DELETE") {
    const relationship = await getActiveRelationship();
    // The letters go with the relationship, and their photos live in Storage, outside that cascade
    if (relationship && !(await removeLetterPhotos(admin, [relationship.id], userId))) {
      return serverError("leave photos", "letter photos couldn't be deleted");
    }
    const { error } = await admin
      .from("relationships")
      .delete()
      .eq("id", relationship?.id);
    if (error) return serverError("leave", error);
    return new Response(JSON.stringify({ message: "ActiveRelationship deleted" }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  // Fallback
  return new Response(JSON.stringify({ error: "Not found" }), {
    status: 404,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
});
