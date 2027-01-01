-- Level questionnaire (D44): one result per user, sport and discipline replaces the old
-- self-rated categories. The old ratings are carried over without answers (best effort).

-- CreateTable
CREATE TABLE "level_assessments" (
    "user_id" UUID NOT NULL,
    "sport_id" TEXT NOT NULL,
    "discipline_id" TEXT NOT NULL DEFAULT '',
    "answer_ids" TEXT[],
    "follow_up_answer_id" TEXT,
    "level" SMALLINT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "level_assessments_pkey" PRIMARY KEY ("user_id","sport_id","discipline_id")
);

-- AddForeignKey
ALTER TABLE "level_assessments" ADD CONSTRAINT "level_assessments_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "level_assessments"
  ADD CONSTRAINT "level_assessments_sport_check" CHECK ("sport_id" IN ('fitness', 'bodybuilding', 'powerlifting', 'crossfit', 'hyrox', 'martial', 'calisthenics', 'endurance')),
  ADD CONSTRAINT "level_assessments_level_check" CHECK ("level" IS NULL OR "level" BETWEEN 1 AND 3),
  ADD CONSTRAINT "level_assessments_discipline_check" CHECK ("discipline_id" = '' OR "sport_id" IN ('martial', 'endurance')),
  -- Migrated rows carry no answers; real ones always have the three regular answers.
  ADD CONSTRAINT "level_assessments_answers_check" CHECK (cardinality("answer_ids") IN (0, 3));

-- Old category -> sport (and discipline); beginner/intermediate/pro -> level 1/2/3.
INSERT INTO "level_assessments" ("user_id", "sport_id", "discipline_id", "answer_ids", "level", "updated_at")
SELECT
  "user_id",
  CASE "category" WHEN 'bodybuilding' THEN 'bodybuilding' WHEN 'strength' THEN 'powerlifting' WHEN 'boxing' THEN 'martial' ELSE 'endurance' END,
  CASE "category" WHEN 'boxing' THEN 'boxing' WHEN 'cardio' THEN 'mixed' ELSE '' END,
  ARRAY[]::TEXT[],
  CASE "level" WHEN 'beginner' THEN 1 WHEN 'intermediate' THEN 2 ELSE 3 END,
  CURRENT_TIMESTAMP
FROM "level_ratings";

ALTER TABLE "level_ratings" DROP CONSTRAINT "level_ratings_user_id_fkey";

-- DropTable
DROP TABLE "level_ratings";
