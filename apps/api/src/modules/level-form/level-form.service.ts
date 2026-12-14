import { Injectable } from "@nestjs/common";
import type {
  LevelRating,
  LevelRatingsResponse,
  PutLevelRatingsRequest,
} from "@gymbro/shared";
import { ValidationFailedError } from "../../common/problem/domain-error";
import {
  findDuplicateCategory,
  sortByCategoryOrder,
  toLevelRating,
} from "./domain/ratings";
import { LevelFormRepository } from "./level-form.repository";

@Injectable()
export class LevelFormService {
  constructor(private readonly repository: LevelFormRepository) {}

  async get(userId: string): Promise<LevelRatingsResponse> {
    const ratings = (await this.getRatingsFor([userId])).get(userId) ?? [];
    return { ratings };
  }

  /** Replaces the user's whole set; idempotent. */
  async put(
    userId: string,
    request: PutLevelRatingsRequest,
  ): Promise<LevelRatingsResponse> {
    if (findDuplicateCategory(request.ratings)) {
      throw new ValidationFailedError([
        { field: "ratings", code: "DUPLICATE_CATEGORY" },
      ]);
    }
    await this.repository.replaceAll(userId, request.ratings);
    return { ratings: sortByCategoryOrder(request.ratings) };
  }

  async hasRatings(userId: string): Promise<boolean> {
    return (await this.filterUserIdsWithRatings([userId])).length > 0;
  }

  /** The subset of `userIds` that rated at least one category. */
  async filterUserIdsWithRatings(
    userIds: readonly string[],
  ): Promise<string[]> {
    const rated = await this.getRatingsFor(userIds);
    return userIds.filter((id) => rated.has(id));
  }

  /** Ratings per user in the form's category order; users without ratings are absent. */
  async getRatingsFor(
    userIds: readonly string[],
  ): Promise<Map<string, LevelRating[]>> {
    const rows = await this.repository.listByUserIds(userIds);
    const byUser = new Map<string, LevelRating[]>();
    for (const row of rows) {
      const rating = toLevelRating(row.category, row.level);
      if (rating)
        byUser.set(row.userId, [...(byUser.get(row.userId) ?? []), rating]);
    }
    return new Map(
      [...byUser].map(([id, ratings]) => [id, sortByCategoryOrder(ratings)]),
    );
  }
}
