import de from "@/shared/i18n/locales/de.json";

type Texts = { readonly [key: string]: string | Texts };

/** Every text with its key path, e.g. ["likes.title", "Anfragen"]. */
function entries(texts: Texts, prefix = ""): [string, string][] {
  return Object.entries(texts).flatMap(([key, value]) =>
    typeof value === "string"
      ? [[`${prefix}${key}`, value] as [string, string]]
      : entries(value, `${prefix}${key}.`),
  );
}

// "liken" and "geliked" contain "like".
const FORBIDDEN = /like|match/i;

describe("German wording", () => {
  it("AC-3 has no text with like or match", () => {
    const texts = entries(de);

    expect(texts.length).toBeGreaterThan(200);
    expect(texts.filter(([, text]) => FORBIDDEN.test(text))).toEqual([]);
  });
});
