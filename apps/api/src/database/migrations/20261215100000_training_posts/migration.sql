-- Training posts (B-07): BeReal-style community. Self-contained: touches only the
-- media purpose CHECK (adds 'training_post') and creates training_posts.

ALTER TABLE "media" DROP CONSTRAINT "media_purpose_check";
ALTER TABLE "media"
  ADD CONSTRAINT "media_purpose_check" CHECK ("purpose" IN ('profile_photo', 'training_post'));

CREATE TABLE "training_posts" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "author_id" UUID NOT NULL,
    "media_id" UUID NOT NULL,
    "caption" TEXT,
    "post_day" DATE NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "training_posts_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "training_posts_media_id_key" ON "training_posts"("media_id");
CREATE INDEX "training_posts_post_day_created_at_idx" ON "training_posts"("post_day", "created_at" DESC);
CREATE INDEX "training_posts_author_id_post_day_idx" ON "training_posts"("author_id", "post_day");

ALTER TABLE "training_posts" ADD CONSTRAINT "training_posts_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "training_posts" ADD CONSTRAINT "training_posts_media_id_fkey" FOREIGN KEY ("media_id") REFERENCES "media"("id") ON DELETE NO ACTION ON UPDATE CASCADE;

ALTER TABLE "training_posts"
  ADD CONSTRAINT "training_posts_caption_check" CHECK ("caption" IS NULL OR char_length("caption") BETWEEN 1 AND 140);
