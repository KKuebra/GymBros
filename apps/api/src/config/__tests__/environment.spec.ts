import { InvalidEnvironmentError, validateEnvironment } from "../environment";

const VALID_DATABASE_URL =
  "postgresql://gymbro:gymbro@localhost:5432/gymbro?schema=public";

const VALID_SECRETS = {
  JWT_SECRET: "development-only-jwt-secret-0123456789",
  CODE_HMAC_SECRET: "development-only-code-secret-0123456789",
};

describe("validateEnvironment", () => {
  it("accepts a complete configuration and converts PORT to a number", () => {
    const environment = validateEnvironment({
      NODE_ENV: "production",
      PORT: "8080",
      DATABASE_URL: VALID_DATABASE_URL,
      ...VALID_SECRETS,
      MAIL_TRANSPORT: "smtp",
      SMTP_HOST: "smtp.example.test",
      SMTP_USER: "login",
      SMTP_KEY: "key-value",
    });

    expect(environment).toMatchObject({
      NODE_ENV: "production",
      PORT: 8080,
      DATABASE_URL: VALID_DATABASE_URL,
    });
  });

  it("uses development and port 3000 when they are not set", () => {
    const environment = validateEnvironment({
      DATABASE_URL: VALID_DATABASE_URL,
      ...VALID_SECRETS,
    });

    expect(environment).toMatchObject({ NODE_ENV: "development", PORT: 3000 });
  });

  it("sends mail as GymBro by default", () => {
    const environment = validateEnvironment({
      DATABASE_URL: VALID_DATABASE_URL,
      ...VALID_SECRETS,
    });

    expect(environment.MAIL_FROM).toBe("GymBro <no-reply@gymbros.local>");
  });

  it("refuses to start without DATABASE_URL", () => {
    expect(() => validateEnvironment({})).toThrow(InvalidEnvironmentError);
  });

  it("names every invalid variable", () => {
    expect(() =>
      validateEnvironment({ NODE_ENV: "staging", PORT: "not-a-port" }),
    ).toThrow(/NODE_ENV, PORT, DATABASE_URL, JWT_SECRET, CODE_HMAC_SECRET/);
  });

  it("refuses a signing secret shorter than 32 characters", () => {
    expect(() =>
      validateEnvironment({
        DATABASE_URL: VALID_DATABASE_URL,
        ...VALID_SECRETS,
        JWT_SECRET: "too-short",
      }),
    ).toThrow(/JWT_SECRET/);
  });

  it("never puts the value of an invalid variable into the message", () => {
    expect(() =>
      validateEnvironment({
        ...VALID_SECRETS,
        DATABASE_URL: "mysql://admin:s3cret@db/gymbro",
      }),
    ).not.toThrow(/s3cret/);
  });
});
