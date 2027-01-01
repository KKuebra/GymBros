import { splitCheckboxLabel } from "../molecules/checkbox-label";

const terms = { text: "Nutzungsbedingungen", onPress: () => undefined };
const privacy = { text: "Datenschutzerklärung", onPress: () => undefined };

describe("splitCheckboxLabel", () => {
  it("AC-21 replaces each known placeholder by a link segment in order", () => {
    const segments = splitCheckboxLabel(
      "Ich akzeptiere die {terms} und habe die {privacy} gelesen.",
      { terms, privacy },
    );

    expect(segments).toEqual([
      { kind: "text", text: "Ich akzeptiere die " },
      { kind: "link", key: "terms", link: terms },
      { kind: "text", text: " und habe die " },
      { kind: "link", key: "privacy", link: privacy },
      { kind: "text", text: " gelesen." },
    ]);
  });

  it("AC-23 keeps a placeholder without a link as literal text", () => {
    const segments = splitCheckboxLabel("Siehe {terms} und {imprint}.", {
      terms,
    });

    expect(segments).toEqual([
      { kind: "text", text: "Siehe " },
      { kind: "link", key: "terms", link: terms },
      { kind: "text", text: " und {imprint}." },
    ]);
  });

  it("AC-23 ignores inherited object keys such as {constructor}", () => {
    expect(splitCheckboxLabel("{constructor}", {})).toEqual([
      { kind: "text", text: "{constructor}" },
    ]);
  });

  it("AC-21 handles a label that starts and ends with a link", () => {
    expect(splitCheckboxLabel("{terms}", { terms })).toEqual([
      { kind: "link", key: "terms", link: terms },
    ]);
  });
});
