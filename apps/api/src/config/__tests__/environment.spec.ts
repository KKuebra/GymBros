import { InvalidEnvironmentError, validateEnvironment } from "../environment";

const VALID_DATABASE_URL =
  "postgresql://gymbro:gymbro@localhost:5432/gymbro?schema=public";

describe("validateEnvironment", () => {
  it("accepts a complete configuration and converts PORT to a number", () => {
    const environment = validateEnvironment({
      NODE_ENV: "production",
      PORT: "8080",
      DATABASE_URL: VALID_DATABASE_URL,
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
    });

    expect(environment).toMatchObject({ NODE_ENV: "development", PORT: 3000 });
  });

  it("refuses to start without DATABASE_URL", () => {
    expect(() => validateEnvironment({})).toThrow(InvalidEnvironmentError);
  });

  it("names every invalid variable", () => {
    expect(() =>
      validateEnvironment({ NODE_ENV: "staging", PORT: "not-a-port" }),
    ).toThrow(/NODE_ENV, PORT, DATABASE_URL/);
  });

  it("never puts the value of an invalid variable into the message", () => {
    expect(() =>
      validateEnvironment({ DATABASE_URL: "mysql://admin:s3cret@db/gymbro" }),
    ).not.toThrow(/s3cret/);
  });
});
