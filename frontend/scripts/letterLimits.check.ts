// Run: node scripts/letterLimits.check.ts
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MAX_LETTER, letterRoom, newestThatFit } from '../src/lib/letterLimits.ts';

// The counter only shows near the end, and the limit itself still sends
assert.deepEqual(letterRoom(''), { over: false, note: null });
assert.equal(letterRoom('a'.repeat(MAX_LETTER - 1001)).note, null);
assert.match(letterRoom('a'.repeat(MAX_LETTER - 1000)).note!, /^1\D?000 characters left$/);
assert.deepEqual(letterRoom('a'.repeat(MAX_LETTER)), { over: false, note: '0 characters left' });
assert.deepEqual(letterRoom('a'.repeat(MAX_LETTER + 1)), { over: true, note: '1 character over the limit' });
// Blank ends are trimmed before sending, so they don't count
assert.equal(letterRoom('a'.repeat(MAX_LETTER) + '\n\n').over, false);

// The newest letters are kept and the oldest dropped
const letters = ['new', 'mid', 'old'].map((id) => ({ id, message: 'a'.repeat(100) }));
assert.equal(newestThatFit(letters), letters);
assert.deepEqual(newestThatFit(letters, 300).map((l) => l.id), ['new', 'mid']);
assert.deepEqual(newestThatFit([], 300), []);

// The function's limit is a copy of this one
const fn = readFileSync(new URL('../../duove-backend/supabase/functions/love-letters/index.ts', import.meta.url), 'utf8');
assert.equal(Number(fn.match(/MAX_MESSAGE = ([\d_]+)/)?.[1].replaceAll('_', '')), MAX_LETTER);

console.log('letter limits ok');
