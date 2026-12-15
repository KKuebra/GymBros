import { plainToInstance } from "class-transformer";
import {
  IsIn,
  IsInt,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
  validateSync,
  ValidateIf,
} from "class-validator";

export const NODE_ENVIRONMENTS = ["development", "test", "production"] as const;
export type NodeEnvironment = (typeof NODE_ENVIRONMENTS)[number];

const DEFAULT_PORT = 3000;
const MAX_PORT = 65_535;
const POSTGRES_URL = /^postgres(ql)?:\/\/.+/;
const MIN_SECRET_LENGTH = 32;
const MAX_SECRET_LENGTH = 256;
const DEFAULT_SMTP_PORT = 587;
const DEFAULT_AUTH_RATE_LIMIT = 10;
const DEFAULT_AUTH_RATE_WINDOW_SECONDS = 60;

export const MAIL_TRANSPORTS = ["file", "smtp"] as const;
export type MailTransport = (typeof MAIL_TRANSPORTS)[number];

const isSmtp = (environment: EnvironmentVariables): boolean =>
  environment.MAIL_TRANSPORT === "smtp";

/**
 * Environment variables of the API. Names and examples: apps/api/.env.example.
 * Validated once at startup; the app refuses to start when one is invalid.
 */
export class EnvironmentVariables {
  @IsIn(NODE_ENVIRONMENTS)
  readonly NODE_ENV: NodeEnvironment = "development";

  @IsInt()
  @Min(1)
  @Max(MAX_PORT)
  readonly PORT: number = DEFAULT_PORT;

  @IsString()
  @Matches(POSTGRES_URL)
  readonly DATABASE_URL!: string;

  /** HS256 key of the access tokens (>= 32 characters). */
  @IsString()
  @MinLength(MIN_SECRET_LENGTH)
  @MaxLength(MAX_SECRET_LENGTH)
  readonly JWT_SECRET!: string;

  /** HMAC key for one-time codes (>= 32 characters). */
  @IsString()
  @MinLength(MIN_SECRET_LENGTH)
  @MaxLength(MAX_SECRET_LENGTH)
  readonly CODE_HMAC_SECRET!: string;

  /** `file` writes .eml files (development only); `smtp` sends real mail. */
  @IsIn(MAIL_TRANSPORTS)
  readonly MAIL_TRANSPORT: MailTransport = "file";

  /** SMTP relay (Brevo: smtp-relay.brevo.com); required when MAIL_TRANSPORT=smtp. */
  @ValidateIf(isSmtp)
  @IsString()
  @MinLength(1)
  readonly SMTP_HOST!: string;

  /** 587 = STARTTLS (required), 465 = implicit TLS. */
  @IsInt()
  @Min(1)
  @Max(MAX_PORT)
  readonly SMTP_PORT: number = DEFAULT_SMTP_PORT;

  @ValidateIf(isSmtp)
  @IsString()
  @MinLength(1)
  readonly SMTP_USER!: string;

  /** SMTP key (password) of the relay. Secret. */
  @ValidateIf(isSmtp)
  @IsString()
  @MinLength(1)
  readonly SMTP_KEY!: string;

  /** Requests per window and IP on the public sign-up and sign-in endpoints. */
  @IsInt()
  @Min(1)
  readonly AUTH_RATE_LIMIT: number = DEFAULT_AUTH_RATE_LIMIT;

  @IsInt()
  @Min(1)
  readonly AUTH_RATE_WINDOW_SECONDS: number = DEFAULT_AUTH_RATE_WINDOW_SECONDS;

  /** Folder where the local mail outbox writes one .eml file per mail. */
  @IsString()
  readonly MAIL_OUTBOX_DIR: string = ".mail-outbox";

  @IsString()
  readonly MAIL_FROM: string = "GymBros <no-reply@gymbros.local>";

  /** Folder for uploaded profile photos. */
  @IsString()
  readonly MEDIA_ROOT: string = ".media";
}

/** Thrown at startup. Names the invalid variables, never their values. */
export class InvalidEnvironmentError extends Error {
  constructor(readonly variableNames: readonly string[]) {
    super(
      `Invalid or missing environment variables: ${variableNames.join(", ")}. ` +
        "See apps/api/.env.example.",
    );
    this.name = "InvalidEnvironmentError";
  }
}

/** `validate` function for ConfigModule.forRoot. */
export function validateEnvironment(
  config: Record<string, unknown>,
): EnvironmentVariables {
  const environment = plainToInstance(EnvironmentVariables, config, {
    enableImplicitConversion: true,
  });
  const errors = validateSync(environment, { skipMissingProperties: false });
  const invalid = errors.map((error) => error.property);
  // The local file outbox would silently swallow every real mail.
  if (
    environment.NODE_ENV === "production" &&
    environment.MAIL_TRANSPORT === "file" &&
    !invalid.includes("MAIL_TRANSPORT")
  ) {
    invalid.push("MAIL_TRANSPORT");
  }
  if (invalid.length > 0) throw new InvalidEnvironmentError(invalid);
  return environment;
}
