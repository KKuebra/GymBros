import {
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Put,
  Query,
} from "@nestjs/common";
import type { BlockListResponse } from "@gymbro/shared";
import type { AuthenticatedUser } from "../../common/auth/authenticated-user";
import { CurrentUser } from "../../common/auth/current-user.decorator";
import { UserRateLimit } from "../../common/rate-limit/user-rate-limit.decorator";
import { BlockListService } from "./block-list.service";
import { BlocksService } from "./blocks.service";
import { BlockListQueryDto, BlockParamsDto } from "./dto/blocks.dto";

const BLOCKS_PER_WINDOW = 30;
const WINDOW_SECONDS = 60 * 60;

@Controller("me/blocks")
export class BlocksController {
  constructor(
    private readonly blocks: BlocksService,
    private readonly blockList: BlockListService,
  ) {}

  @Get()
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: BlockListQueryDto,
  ): Promise<BlockListResponse> {
    return this.blockList.list(user.userId, query.limit, query.cursor);
  }

  @Put(":userId")
  @HttpCode(204)
  @UserRateLimit(BLOCKS_PER_WINDOW, WINDOW_SECONDS)
  block(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: BlockParamsDto,
  ): Promise<void> {
    return this.blocks.block(user.userId, params.userId);
  }

  @Delete(":userId")
  @HttpCode(204)
  unblock(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: BlockParamsDto,
  ): Promise<void> {
    return this.blocks.unblock(user.userId, params.userId);
  }
}
