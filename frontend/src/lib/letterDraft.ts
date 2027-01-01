// The unfinished letter, so closing the writing window doesn't lose it.
// Lives in lib/cache.ts: on the device only with "Faster loading", and gone on sign-out.
import { peek, put } from './cache';

export interface LetterDraft { to: string; from: string; heading: string; body: string }

// One per relationship, so words meant for one partner never come up for another
export const draftKey = (userId: string, relationshipId: string) => `${userId}:draft:${relationshipId}`;

export const readDraft = (key: string | null) => (key ? peek<LetterDraft | null>(key) : null) ?? null;

export function saveDraft(key: string | null, draft: LetterDraft) {
  if (key) put(key, draft.heading.trim() || draft.body.trim() ? draft : null);
}

// After sending. Anything typed while it was on its way is a newer draft, and stays.
export function clearDraft(key: string | null, sent: LetterDraft) {
  if (key && readDraft(key) === sent) put(key, null);
}
