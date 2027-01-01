import { Injectable } from "@nestjs/common";
import type { Gym, GymListResponse, GymSearchResponse } from "@gymbro/shared";
import { GymListRepository } from "./gym-list.repository";
import { toGym } from "./domain/gym-mapper";
import { toSearchPatterns } from "./domain/gym-search-query";

@Injectable()
export class GymListService {
  constructor(private readonly repository: GymListRepository) {}

  async list(): Promise<GymListResponse> {
    const rows = await this.repository.listAll();
    return { items: rows.map(toGym) };
  }

  async search(userId: string, query: string): Promise<GymSearchResponse> {
    const rows = await this.repository.search(toSearchPatterns(query), userId);
    return { items: rows.map(toGym) };
  }

  async findById(id: string): Promise<Gym | undefined> {
    const row = await this.repository.findById(id);
    return row ? toGym(row) : undefined;
  }

  /** The gym if the user may join it: active, or the user's own pending gym. */
  async findSelectableById(
    id: string,
    userId: string,
  ): Promise<Gym | undefined> {
    const row = await this.repository.findSelectableById(id, userId);
    return row ? toGym(row) : undefined;
  }
}
