-- Deck filter with several sports and disciplines: the single sport_id / discipline_id columns
-- become the lists sport_ids / discipline_ids (empty = no restriction). Saved filters are carried over.

ALTER TABLE "deck_filters"
  DROP CONSTRAINT "deck_filters_sport_check",
  DROP CONSTRAINT "deck_filters_discipline_check",
  DROP CONSTRAINT "deck_filters_level_range_check";

ALTER TABLE "deck_filters"
  ADD COLUMN "sport_ids" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN "discipline_ids" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];

UPDATE "deck_filters"
SET "sport_ids" = CASE WHEN "sport_id" IS NULL THEN ARRAY[]::TEXT[] ELSE ARRAY["sport_id"] END,
    "discipline_ids" = CASE WHEN "discipline_id" IS NULL THEN ARRAY[]::TEXT[] ELSE ARRAY["discipline_id"] END;

ALTER TABLE "deck_filters"
  DROP COLUMN "sport_id",
  DROP COLUMN "discipline_id";

ALTER TABLE "deck_filters"
  ADD CONSTRAINT "deck_filters_sport_ids_check" CHECK (
    "sport_ids" <@ ARRAY['fitness', 'bodybuilding', 'powerlifting', 'crossfit', 'hyrox', 'martial', 'calisthenics', 'endurance']
  ),
  -- Disciplines only together with a sport; the API checks that they belong to a selected sport.
  ADD CONSTRAINT "deck_filters_discipline_ids_check" CHECK (
    cardinality("discipline_ids") = 0 OR cardinality("sport_ids") > 0
  ),
  -- The level range needs a sport and is set as a pair with from <= to.
  ADD CONSTRAINT "deck_filters_level_range_check" CHECK (
    ("level_from" IS NULL AND "level_to" IS NULL)
    OR (cardinality("sport_ids") > 0 AND "level_from" IS NOT NULL AND "level_to" IS NOT NULL
        AND "level_from" <= "level_to")
  );
