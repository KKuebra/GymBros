import { Injectable } from "@nestjs/common";
import { ExclusionsRepository } from "./exclusions.repository";

/** Ids a viewer must not see, whatever the reason. */
export interface Exclusions {
  readonly userIds: ReadonlySet<string>;
  readonly postIds: ReadonlySet<string>;
  readonly messageIds: ReadonlySet<string>;
}

/** The one place that combines blocks, personal hides and auto-hides. */
@Injectable()
export class ExclusionsService {
  constructor(private readonly repository: ExclusionsRepository) {}

  /** Never contains the viewer: an auto-hidden person still sees themselves. */
  async forViewer(viewerId: string): Promise<Exclusions> {
    const [userIds, postIds, messageIds] = await Promise.all([
      this.repository.listUserIds(viewerId),
      this.repository.listPostIds(viewerId),
      this.repository.listMessageIds(viewerId),
    ]);
    return {
      userIds: new Set(userIds.filter((id) => id !== viewerId)),
      postIds: new Set(postIds),
      messageIds: new Set(messageIds),
    };
  }
}
