import { parseDeleteUserArgs } from "../delete-user-args";

describe("parseDeleteUserArgs", () => {
  it("reads the e-mail in its stored form with --confirm", () => {
    expect(parseDeleteUserArgs([" Tester@Example.test ", "--confirm"])).toEqual(
      {
        kind: "run",
        email: "tester@example.test",
        mode: "confirm",
      },
    );
  });

  it("reads --dry-run", () => {
    expect(parseDeleteUserArgs(["a@example.test", "--dry-run"])).toMatchObject({
      kind: "run",
      mode: "dry-run",
    });
  });

  it.each([
    ["no flag", ["a@example.test"]],
    ["both flags", ["a@example.test", "--dry-run", "--confirm"]],
    ["an unknown flag", ["a@example.test", "--confirm", "--force"]],
    ["no e-mail", ["--confirm"]],
    ["two e-mails", ["a@example.test", "b@example.test", "--confirm"]],
  ])("refuses %s and does not echo the e-mail", (_name, argv) => {
    const result = parseDeleteUserArgs(argv);

    expect(result.kind).toBe("usage-error");
    expect(JSON.stringify(result)).not.toContain("example.test");
  });
});
