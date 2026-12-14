import { hashPassword, verifyPassword } from "../domain/password-hasher";

describe("password hasher", () => {
  it("verifies the password it hashed", async () => {
    const hash = await hashPassword("correct horse battery");

    await expect(verifyPassword("correct horse battery", hash)).resolves.toBe(
      true,
    );
  });

  it("rejects a wrong password", async () => {
    const hash = await hashPassword("correct horse battery");

    await expect(verifyPassword("Correct horse battery", hash)).resolves.toBe(
      false,
    );
  });

  it("produces an argon2id PHC string with a fresh salt each time", async () => {
    const [first, second] = await Promise.all([
      hashPassword("same"),
      hashPassword("same"),
    ]);

    expect(first).toMatch(/^\$argon2id\$v=19\$m=19456,t=2,p=1\$/);
    expect(first).not.toBe(second);
  });

  it("treats a malformed hash as a mismatch", async () => {
    await expect(verifyPassword("anything", "not-a-hash")).resolves.toBe(false);
  });
});
