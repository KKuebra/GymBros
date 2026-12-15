-- Deck filter on the level questionnaire model (D44): the filter's training type is a
-- questionnaire sport, the level range uses levels 1-3 and is optional with a sport.
-- Saved filters are carried over with the category -> sport mapping of
-- 20261215083742_level_assessments (disciplines are not part of the filter).

ALTER TABLE "deck_filters"
  DROP CONSTRAINT "deck_filters_category_check",
  DROP CONSTRAINT "deck_filters_level_from_check",
  DROP CONSTRAINT "deck_filters_level_to_check",
  DROP CONSTRAINT "deck_filters_level_range_check";

ALTER TABLE "deck_filters" RENAME COLUMN "category" TO "sport_id";

UPDATE "deck_filters"
SET "sport_id" = CASE "sport_id" WHEN 'strength' THEN 'powerlifting' WHEN 'boxing' THEN 'martial' WHEN 'cardio' THEN 'endurance' ELSE "sport_id" END
WHERE "sport_id" IS NOT NULL;

ALTER TABLE "deck_filters"
  ALTER COLUMN "level_from" TYPE SMALLINT USING array_position(ARRAY['beginner', 'intermediate', 'pro'], "level_from"),
  ALTER COLUMN "level_to" TYPE SMALLINT USING array_position(ARRAY['beginner', 'intermediate', 'pro'], "level_to");

ALTER TABLE "deck_filters"
  ADD CONSTRAINT "deck_filters_sport_check" CHECK ("sport_id" IN ('fitness', 'bodybuilding', 'powerlifting', 'crossfit', 'hyrox', 'martial', 'calisthenics', 'endurance')),
  ADD CONSTRAINT "deck_filters_level_from_check" CHECK ("level_from" BETWEEN 1 AND 3),
  ADD CONSTRAINT "deck_filters_level_to_check" CHECK ("level_to" BETWEEN 1 AND 3),
  -- The level range needs a sport and is set as a pair with from <= to.
  ADD CONSTRAINT "deck_filters_level_range_check" CHECK (
    ("level_from" IS NULL AND "level_to" IS NULL)
    OR ("sport_id" IS NOT NULL AND "level_from" IS NOT NULL AND "level_to" IS NOT NULL
        AND "level_from" <= "level_to")
  );
