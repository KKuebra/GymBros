-- D39: a Wellpass user has no gym; gyms are flagged as part of Wellpass.
ALTER TABLE "gyms" ADD COLUMN "is_wellpass" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "gym_memberships" ALTER COLUMN "gym_id" DROP NOT NULL;

-- Existing Wellpass users lose their gym (they must not keep a stale one).
UPDATE "gym_memberships" SET "gym_id" = NULL WHERE "has_wellpass";

-- Exactly one of: a gym, or Wellpass.
ALTER TABLE "gym_memberships"
  ADD CONSTRAINT "gym_memberships_gym_xor_wellpass_check" CHECK (("gym_id" IS NULL) = "has_wellpass");
