import { ConflictError } from "../../../common/problem/domain-error";
import { withoutQueryData } from "../without-query-data";

const SECRET = "geheimtext4711";

async function caughtFrom(error: unknown): Promise<unknown> {
  try {
    await withoutQueryData(() => {
      throw error;
    });
  } catch (caught) {
    return caught;
  }
  throw new Error("expected a rejection");
}

describe("withoutQueryData", () => {
  it("returns the result of the operation", async () => {
    await expect(withoutQueryData(() => Promise.resolve(5))).resolves.toBe(5);
  });

  it("replaces an error that repeats user text, also in stack and cause", async () => {
    const original = Object.assign(
      new TypeError(`failed for ${SECRET}`, { cause: SECRET }),
      { code: "P2010" },
    );

    const caught = (await caughtFrom(original)) as Error;

    expect(caught.message).toBe("gym_query_failed name=TypeError code=P2010");
    expect(caught.stack).not.toContain(SECRET);
    expect(caught.cause).toBeUndefined();
  });

  it.each([
    [new Error(SECRET), "name=Error code=-"],
    [Object.assign(new Error("x"), { code: `a ${SECRET}` }), "code=-"],
    [SECRET, "name=string code=-"],
    [null, "name=object code=-"],
  ])("names only the error type without a safe code (%#)", async (error, text) => {
    const caught = (await caughtFrom(error)) as Error;

    expect(caught.message).toContain(text);
    expect(caught.message).not.toContain(SECRET);
  });

  it("passes a domain error through unchanged", async () => {
    const conflict = new ConflictError("PENDING_GYM_LIMIT", "Too many.");

    await expect(caughtFrom(conflict)).resolves.toBe(conflict);
  });
});
