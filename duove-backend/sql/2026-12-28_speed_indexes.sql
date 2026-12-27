-- Indexes for the lists the app reads most. Without them these tables are scanned in full, or a couple's
-- whole history is read and sorted, to answer one page. Safe to run more than once; changes no data.

-- Letters had no index beyond their id: the letters pages, the notifications feed and the unread and sent counts
CREATE INDEX IF NOT EXISTS "idx_love_letters_relationship_created" ON "public"."love_letters" ("relationship_id", "created_at" DESC);

-- The cravings list and the notifications feed, newest first
CREATE INDEX IF NOT EXISTS "idx_cravings_relationship_created" ON "public"."cravings" ("relationship_id", "created_at" DESC);

-- The couple's answers around today (qa_answers' unique index starts with the question)
CREATE INDEX IF NOT EXISTS "idx_qa_answers_relationship_submitted" ON "public"."qa_answers" ("relationship_id", "submitted_at");

-- Finding cravings done more than a day ago, to delete them
CREATE INDEX IF NOT EXISTS "idx_cravings_fulfilled_at" ON "public"."cravings" ("fulfilled_at") WHERE "fulfilled";
