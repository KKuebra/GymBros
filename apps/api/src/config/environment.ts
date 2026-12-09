import { plainToInstance } from "class-transformer";
import {
  IsIn,
  IsInt,
  IsString,
  Matches,
  Max,
  Min,
  validateSync,
} from "class-validator";

export const NODE_ENVIRONMENTS = ["development", "test", "production"] as const;
export type NodeEnvironment = (typeof NODE_ENVIRONMENTS)[number];

const DEFAULT_PORT = 3000;
const MAX_PORT = 65_535;
const POSTGRES_URL = /^postgres(ql)?:\/\/.+/;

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
  if (errors.length > 0) {
    throw new InvalidEnvironmentError(errors.map((error) => error.property));
  }
  return environment;
}
