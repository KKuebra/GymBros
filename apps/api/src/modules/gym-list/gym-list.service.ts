import { Injectable } from "@nestjs/common";
import type { Gym, GymListResponse } from "@gymbro/shared";
import { GymListRepository } from "./gym-list.repository";

@Injectable()
export class GymListService {
  constructor(private readonly repository: GymListRepository) {}

  async list(): Promise<GymListResponse> {
    return { items: await this.repository.listAll() };
  }

  async findById(id: string): Promise<Gym | undefined> {
    return (await this.repository.findById(id)) ?? undefined;
  }
}
