// Splits a checkbox label template such as "Ich akzeptiere die {terms}." into
// plain text and link segments. A placeholder without an entry in `links`
// stays literal text, so a missing link never crashes the label.

export type CheckboxLink = {
  readonly text: string;
  readonly onPress: () => void;
};

export type CheckboxLinks = Readonly<Record<string, CheckboxLink>>;

export type LabelSegment =
  | { readonly kind: "text"; readonly text: string }
  | { readonly kind: "link"; readonly key: string; readonly link: CheckboxLink };

const PLACEHOLDER = /\{(\w+)\}/g;

export function splitCheckboxLabel(
  label: string,
  links: CheckboxLinks,
): LabelSegment[] {
  const segments: LabelSegment[] = [];
  let textStart = 0;
  for (const match of label.matchAll(PLACEHOLDER)) {
    const key = match[1];
    if (!Object.prototype.hasOwnProperty.call(links, key)) continue;
    pushText(segments, label.slice(textStart, match.index));
    segments.push({ kind: "link", key, link: links[key] });
    textStart = match.index + match[0].length;
  }
  pushText(segments, label.slice(textStart));
  return segments;
}

function pushText(segments: LabelSegment[], text: string): void {
  if (text !== "") segments.push({ kind: "text", text });
}
