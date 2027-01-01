import { Injectable } from "@nestjs/common";
import type { Gym, GymListResponse } from "@gymbro/shared";
import { GymListRepository } from "./gym-list.repository";
import { toGym } from "./domain/gym-mapper";

@Injectable()
export class GymListService {
  constructor(private readonly repository: GymListRepository) {}

  async list(): Promise<GymListResponse> {
    const rows = await this.repository.listAll();
    return { items: rows.map(toGym) };
  }

  async findById(id: string): Promise<Gym | undefined> {
    const row = await this.repository.findById(id);
    return row ? toGym(row) : undefined;
  }
}
