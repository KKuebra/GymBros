-- Profile texts ("Darin bin ich stark", "Suche Partner für") and the discipline of the deck filter.

ALTER TABLE "profiles"
  ADD COLUMN "strength_text" TEXT,
  ADD COLUMN "seeking_text" TEXT,
  ADD CONSTRAINT "profiles_strength_text_check" CHECK ("strength_text" IS NULL OR char_length("strength_text") BETWEEN 1 AND 80),
  ADD CONSTRAINT "profiles_seeking_text_check" CHECK ("seeking_text" IS NULL OR char_length("seeking_text") BETWEEN 1 AND 80);

-- CreateTable
CREATE TABLE "profile_seeking_focus" (
    "user_id" UUID NOT NULL,
    "sport_id" TEXT NOT NULL,
    "discipline_id" TEXT NOT NULL DEFAULT '',
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "profile_seeking_focus_pkey" PRIMARY KEY ("user_id","sport_id","discipline_id")
);

-- AddForeignKey
ALTER TABLE "profile_seeking_focus" ADD CONSTRAINT "profile_seeking_focus_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "profiles"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "profile_seeking_focus"
  ADD CONSTRAINT "profile_seeking_focus_sport_check" CHECK ("sport_id" IN ('fitness', 'bodybuilding', 'powerlifting', 'crossfit', 'hyrox', 'martial', 'calisthenics', 'endurance')),
  ADD CONSTRAINT "profile_seeking_focus_discipline_check" CHECK ("discipline_id" = '' OR "sport_id" IN ('martial', 'endurance'));

-- Deck filter: optional discipline, only together with a sport that has disciplines.
ALTER TABLE "deck_filters"
  ADD COLUMN "discipline_id" TEXT,
  ADD CONSTRAINT "deck_filters_discipline_check" CHECK ("discipline_id" IS NULL OR "sport_id" IN ('martial', 'endurance'));
