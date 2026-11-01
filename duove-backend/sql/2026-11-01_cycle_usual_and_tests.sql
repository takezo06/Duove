-- Usual cycle and period length (optional, set in the profile) and ovulation test results in day logs.
-- The usual lengths stand in for history until 6 cycles are logged; a positive test places ovulation.
-- Read and written only by the profile and cycles functions. Safe to run more than once.
ALTER TABLE "public"."profiles" ADD COLUMN IF NOT EXISTS "usual_cycle_length" integer;
ALTER TABLE "public"."profiles" ADD COLUMN IF NOT EXISTS "usual_period_length" integer;
ALTER TABLE "public"."profiles" DROP CONSTRAINT IF EXISTS "profiles_usual_cycle_length_check";
ALTER TABLE "public"."profiles" ADD CONSTRAINT "profiles_usual_cycle_length_check" CHECK ("usual_cycle_length" BETWEEN 21 AND 45);
ALTER TABLE "public"."profiles" DROP CONSTRAINT IF EXISTS "profiles_usual_period_length_check";
ALTER TABLE "public"."profiles" ADD CONSTRAINT "profiles_usual_period_length_check" CHECK ("usual_period_length" BETWEEN 2 AND 10);

ALTER TABLE "public"."daily_symptom_logs" ADD COLUMN IF NOT EXISTS "ovulation_test" "text";
ALTER TABLE "public"."daily_symptom_logs" DROP CONSTRAINT IF EXISTS "daily_symptom_logs_ovulation_test_check";
ALTER TABLE "public"."daily_symptom_logs" ADD CONSTRAINT "daily_symptom_logs_ovulation_test_check" CHECK ("ovulation_test" = ANY (ARRAY['positive'::"text", 'negative'::"text"]));
