-- CreateTable
CREATE TABLE "training_goals" (
    "user_id" UUID NOT NULL,
    "goal" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "training_goals_pkey" PRIMARY KEY ("user_id","goal")
);

-- CreateTable
CREATE TABLE "deck_filters" (
    "user_id" UUID NOT NULL,
    "category" TEXT,
    "level_from" TEXT,
    "level_to" TEXT,
    "goals" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "deck_filters_pkey" PRIMARY KEY ("user_id")
);

-- AddForeignKey
ALTER TABLE "training_goals" ADD CONSTRAINT "training_goals_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "deck_filters" ADD CONSTRAINT "deck_filters_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CHECK constraints (not expressible in the Prisma schema).
ALTER TABLE "training_goals"
  ADD CONSTRAINT "training_goals_goal_check" CHECK ("goal" IN ('muscle_gain', 'strength', 'weight_loss', 'endurance', 'mobility', 'competition_prep', 'general_fitness'));

ALTER TABLE "deck_filters"
  ADD CONSTRAINT "deck_filters_category_check" CHECK ("category" IN ('bodybuilding', 'boxing', 'cardio', 'strength')),
  ADD CONSTRAINT "deck_filters_level_from_check" CHECK ("level_from" IN ('beginner', 'intermediate', 'pro')),
  ADD CONSTRAINT "deck_filters_level_to_check" CHECK ("level_to" IN ('beginner', 'intermediate', 'pro')),
  ADD CONSTRAINT "deck_filters_goals_check" CHECK ("goals" <@ ARRAY['muscle_gain', 'strength', 'weight_loss', 'endurance', 'mobility', 'competition_prep', 'general_fitness']),
  -- The level range belongs to the sport: both are set or both are empty, and from <= to.
  ADD CONSTRAINT "deck_filters_level_range_check" CHECK (
    ("category" IS NULL AND "level_from" IS NULL AND "level_to" IS NULL)
    OR ("category" IS NOT NULL AND "level_from" IS NOT NULL AND "level_to" IS NOT NULL
        AND array_position(ARRAY['beginner', 'intermediate', 'pro'], "level_from")
          <= array_position(ARRAY['beginner', 'intermediate', 'pro'], "level_to"))
  );
