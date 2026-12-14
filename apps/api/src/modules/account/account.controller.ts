import { Body, Controller, HttpCode, Post } from "@nestjs/common";
import type { AcceptedResponse, TokenPair } from "@gymbro/shared";
import { Public } from "../../common/auth/public.decorator";
import { ResendCodeDto, SignUpDto, VerifyEmailDto } from "./dto/account.dto";
import { AccountService } from "./account.service";

@Controller("accounts")
export class AccountController {
  constructor(private readonly accounts: AccountService) {}

  @Public()
  @Post()
  @HttpCode(202)
  signUp(@Body() dto: SignUpDto): Promise<AcceptedResponse> {
    return this.accounts.signUp(dto);
  }

  @Public()
  @Post("email-verification")
  @HttpCode(200)
  verifyEmail(@Body() dto: VerifyEmailDto): Promise<TokenPair> {
    return this.accounts.verifyEmail(dto);
  }

  @Public()
  @Post("email-verification/code")
  @HttpCode(202)
  resendCode(@Body() dto: ResendCodeDto): Promise<AcceptedResponse> {
    return this.accounts.resendCode(dto.email);
  }
}
