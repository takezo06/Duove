import { admin } from "./supabase.ts";
import { partnerOf, type ActiveRelationship } from "./types.ts";

// The relationship stats, for GET /relationships/stats and GET /home

// ---------- Duration helpers ----------
function formatDuration(startDate: Date, endDate: Date): string {
  const diffMs = endDate.getTime() - startDate.getTime();
  if (diffMs < 0) return '0 seconds';
  const totalSeconds = Math.floor(diffMs / 1000);
  const totalMinutes = Math.floor(totalSeconds / 60);
  const totalHours = Math.floor(totalMinutes / 60);
  const totalDays = Math.floor(totalHours / 24);
  const years = Math.floor(totalDays / 365.25);
  let remainingDays = totalDays - Math.floor(years * 365.25);
  const months = Math.floor(remainingDays / 30.44);
  remainingDays = remainingDays - Math.floor(months * 30.44);
  const weeks = Math.floor(remainingDays / 7);
  const days = remainingDays - weeks * 7;
  const remainingHours = totalHours - totalDays * 24;
  const remainingMinutes = totalMinutes - totalHours * 60;
  const remainingSeconds = totalSeconds - totalMinutes * 60;
  const parts: string[] = [];
  if (years > 0) parts.push(`${years} year${years > 1 ? 's' : ''}`);
  if (months > 0) parts.push(`${months} month${months > 1 ? 's' : ''}`);
  if (weeks > 0) parts.push(`${weeks} week${weeks > 1 ? 's' : ''}`);
  if (days > 0) parts.push(`${days} day${days > 1 ? 's' : ''}`);
  if (remainingHours > 0) parts.push(`${remainingHours} hour${remainingHours > 1 ? 's' : ''}`);
  if (remainingMinutes > 0) parts.push(`${remainingMinutes} minute${remainingMinutes > 1 ? 's' : ''}`);
  if (remainingSeconds > 0) parts.push(`${remainingSeconds} second${remainingSeconds > 1 ? 's' : ''}`);
  if (parts.length === 0) return '0 seconds';
  return parts.join(', ');
}

function getConversion(startDate: Date, endDate: Date): string {
  const diffMs = endDate.getTime() - startDate.getTime();
  if (diffMs <= 0) return '';
  const totalSeconds = diffMs / 1000;
  const totalMinutes = totalSeconds / 60;
  const totalHours = totalMinutes / 60;
  const totalDays = totalHours / 24;
  if (totalDays >= 1) {
    return `= ${totalDays.toFixed(2)} days (${Math.floor(totalDays)}d, ${Math.floor((totalDays % 1) * 24)}h)`;
  } else if (totalHours >= 1) {
    return `= ${totalHours.toFixed(2)} hours (${Math.floor(totalHours)}h, ${Math.floor((totalHours % 1) * 60)}m)`;
  } else if (totalMinutes >= 1) {
    return `= ${totalMinutes.toFixed(2)} minutes (${Math.floor(totalMinutes)}m, ${Math.floor((totalMinutes % 1) * 60)}s)`;
  } else {
    return `= ${totalSeconds.toFixed(2)} seconds`;
  }
}

// `joined` is the caller's own profile row, read by the route so it can start alongside the login check
export async function statsOf(
  relationship: ActiveRelationship & { paired_at?: string | null },
  userId: string,
  joined: PromiseLike<{ data: { created_at: string } | null }>,
) {
  const partnerId = partnerOf(relationship, userId);

  const [
    { data: userData },
    { data: partnerProfile },
    { count: cravingsCount },
    { count: lettersSent },
    { count: lettersReceived },
  ] = await Promise.all([
    joined,
    admin
      .from("profiles")
      .select("display_name, avatar_url, created_at")
      .eq("id", partnerId)
      .single(),
    admin
      .from("cravings")
      .select("*", { count: "exact", head: true })
      .eq("relationship_id", relationship.id)
      .is("archived_at", null),
    admin
      .from("love_letters")
      .select("*", { count: "exact", head: true })
      .eq("relationship_id", relationship.id)
      .eq("sender_id", userId),
    admin
      .from("love_letters")
      .select("*", { count: "exact", head: true })
      .eq("relationship_id", relationship.id)
      .neq("sender_id", userId),
  ]);
  const partnerDisplay = partnerProfile?.display_name || "Partner";
  const partnerAvatar = partnerProfile?.avatar_url || null;

  // Durations
  const now = new Date();
  const accountCreated = new Date(userData?.created_at || now);
  const accountAge = formatDuration(accountCreated, now);

  const pairedAt = relationship.paired_at ? new Date(relationship.paired_at) : null;
  const anniversaryDate = relationship.anniversary_date ? new Date(relationship.anniversary_date) : null;

  let togetherDuration = 'Not yet';
  let togetherConversion = '';
  if (pairedAt) {
    togetherDuration = formatDuration(pairedAt, now);
    togetherConversion = getConversion(pairedAt, now);
  }

  let anniversaryDuration = 'Not set';
  let anniversaryConversion = '';
  let nextAnniversary = null;
  let daysUntilAnniversary = null;
  let nextMonthsary = null;
  let daysUntilMonthsary = null;

  if (anniversaryDate) {
    // Last anniversary
    const lastAnniversary = new Date(anniversaryDate);
    while (lastAnniversary > now) {
      lastAnniversary.setFullYear(lastAnniversary.getFullYear() - 1);
    }
    if (now.getFullYear() - lastAnniversary.getFullYear() > 0) {
      lastAnniversary.setFullYear(now.getFullYear());
      if (lastAnniversary > now) {
        lastAnniversary.setFullYear(lastAnniversary.getFullYear() - 1);
      }
    }
    const durationMs = now.getTime() - lastAnniversary.getTime();
    if (durationMs > 0) {
      anniversaryDuration = formatDuration(lastAnniversary, now);
      anniversaryConversion = getConversion(lastAnniversary, now);
    } else {
      anniversaryDuration = 'Just started';
    }

    // Next anniversary
    const next = new Date(anniversaryDate);
    next.setFullYear(now.getFullYear());
    if (next < now) {
      next.setFullYear(now.getFullYear() + 1);
    }
    nextAnniversary = next.toISOString().split('T')[0];
    daysUntilAnniversary = Math.ceil((next.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    if (daysUntilAnniversary < 0) daysUntilAnniversary = 0;

    // Next monthsary
    const dayOfMonth = anniversaryDate.getDate();
    let candidate = new Date(now);
    candidate.setDate(dayOfMonth);
    if (candidate < now) {
      candidate.setMonth(candidate.getMonth() + 1);
    }
    if (candidate.getDate() !== dayOfMonth) {
      candidate.setMonth(candidate.getMonth() + 1);
      candidate.setDate(dayOfMonth);
    }
    if (candidate.getDate() !== dayOfMonth) {
      candidate = new Date(now);
      candidate.setMonth(candidate.getMonth() + 1);
      candidate.setDate(1);
    }
    nextMonthsary = candidate.toISOString().split('T')[0];
    daysUntilMonthsary = Math.ceil((candidate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    if (daysUntilMonthsary < 0) daysUntilMonthsary = 0;
  }

  return {
    user: {
      id: userId,
      account_created: userData?.created_at || now.toISOString(),
      account_age: accountAge,
    },
    relationship: {
      id: relationship.id,
      paired_at: relationship.paired_at,
      anniversary_date: relationship.anniversary_date,
      together_duration: togetherDuration,
      together_conversion: togetherConversion,
      anniversary_duration: anniversaryDuration,
      anniversary_conversion: anniversaryConversion,
      next_anniversary: nextAnniversary,
      days_until_anniversary: daysUntilAnniversary,
      next_monthsary: nextMonthsary,
      days_until_monthsary: daysUntilMonthsary,
      status: relationship.status,
    },
    partner: {
      id: partnerId,
      display_name: partnerDisplay,
      avatar_url: partnerAvatar,
      account_created: partnerProfile?.created_at ?? null,
    },
    stats: {
      cravings: cravingsCount || 0,
      letters_sent: lettersSent || 0,
      letters_received: lettersReceived || 0,
    },
  };
}
