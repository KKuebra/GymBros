import { Injectable } from "@nestjs/common";
import { Clock } from "../../common/time/clock";
import { GymMembershipService } from "../gym-membership/gym-membership.service";
import { postDayOf } from "./domain/post-day";

/** A calendar day together with the time zone it was computed in. */
export interface CommunityDay {
  /** `YYYY-MM-DD`. */
  readonly day: string;
  /** IANA name. */
  readonly timeZone: string;
}

/** Turns instants into calendar days in the time zone of a user's gym. */
@Injectable()
export class CommunityDays {
  constructor(
    private readonly memberships: GymMembershipService,
    private readonly clock: Clock,
  ) {}

  now(): Date {
    return this.clock.now();
  }

  async dayOf(userId: string, instant: Date): Promise<CommunityDay> {
    const timeZone = await this.memberships.getTimeZone(userId);
    return { day: postDayOf(instant, timeZone), timeZone };
  }
}
