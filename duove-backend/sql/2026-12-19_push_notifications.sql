-- Push notifications: each browser or home-screen install that turned pushes on gets a row here, and every
-- event (letter, craving, question, partner joined) can be switched off per person in profiles.push_prefs.
-- Only the push function (subscribe, unsubscribe, prefs) and the shared sender in _shared/push.ts read and
-- write these, with the service role. RLS is on with no rules, and browsers get no table rights at all.
-- Missing keys in push_prefs mean ON.

CREATE TABLE IF NOT EXISTS "public"."push_subscriptions" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL PRIMARY KEY,
    "user_id" "uuid" NOT NULL REFERENCES "auth"."users"("id") ON DELETE CASCADE,
    "endpoint" "text" NOT NULL UNIQUE,
    "p256dh" "text" NOT NULL,
    "auth" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "last_used_at" timestamp with time zone
);

CREATE INDEX IF NOT EXISTS "idx_push_subscriptions_user" ON "public"."push_subscriptions" ("user_id");

ALTER TABLE "public"."push_subscriptions" ENABLE ROW LEVEL SECURITY;

-- Per-event switches, keyed by event kind with boolean values. The push function and _shared/push.ts
-- read these with the service role.
ALTER TABLE "public"."profiles" ADD COLUMN IF NOT EXISTS "push_prefs" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL;
