import { Controller, Get } from "@nestjs/common";
import type { GymListResponse } from "@gymbro/shared";
import { GymListService } from "./gym-list.service";

@Controller("gyms")
export class GymListController {
  constructor(private readonly gyms: GymListService) {}

  @Get()
  list(): Promise<GymListResponse> {
    return this.gyms.list();
  }
}
