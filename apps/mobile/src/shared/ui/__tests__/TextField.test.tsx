import { fireEvent, render, screen } from "@testing-library/react-native";
import { useState } from "react";
import { styleOf } from "@test/style-of";
import { fontSize } from "@/shared/theme";
import { countCodePoints } from "@/shared/lib";
import { TextField } from "../molecules/TextField";

const LABEL = "Was ist passiert?";
const counter = (count: number) => `${count} von 300 Zeichen`;

type CounterHarnessProps = { readonly initial?: string };

function CounterHarness({ initial = "" }: CounterHarnessProps) {
  const [value, setValue] = useState(initial);
  return (
    <TextField
      label={LABEL}
      value={value}
      onChangeText={setValue}
      multiline
      maxLength={300}
      counterText={counter}
    />
  );
}

const input = () => screen.getByLabelText(LABEL);
const valueOf = () => String(input().props.value);

describe("TextField", () => {
  it("AC-24 multiline grows to at least four lines and keeps line breaks", async () => {
    await render(<CounterHarness />);

    expect(input().props.multiline).toBe(true);
    const minHeight = Number(styleOf(input()).minHeight);
    expect(minHeight).toBeGreaterThanOrEqual(fontSize.body * 4);
    await fireEvent.changeText(input(), "Zeile 1\nZeile 2");
    expect(valueOf()).toBe("Zeile 1\nZeile 2");
  });

  it("AC-25 shows the counter by code points and updates it on each change", async () => {
    await render(<CounterHarness />);

    expect(screen.getByText("0 von 300 Zeichen")).toBeTruthy();
    await fireEvent.changeText(input(), "Hi 💪");
    expect(screen.getByText("4 von 300 Zeichen")).toBeTruthy();
    await fireEvent.changeText(input(), "Hi 💪!");
    expect(screen.getByText("5 von 300 Zeichen")).toBeTruthy();
  });

  it("AC-25 does not pass the UTF-16 maxLength to the native input with a counter", async () => {
    await render(<CounterHarness />);

    expect(input().props.maxLength).toBeUndefined();
  });

  it("AC-26 does not accept more characters at 300 code points", async () => {
    await render(<CounterHarness initial={"a".repeat(300)} />);

    await fireEvent.changeText(input(), `${"a".repeat(300)}b`);

    expect(valueOf()).toBe("a".repeat(300));
    expect(screen.getByText("300 von 300 Zeichen")).toBeTruthy();
  });

  it("AC-26 keeps the text unchanged when typing in the middle at 300", async () => {
    const head = "a".repeat(150);
    const tail = "b".repeat(150);
    await render(<CounterHarness initial={head + tail} />);

    await fireEvent.changeText(input(), `${head}x${tail}`);

    expect(valueOf()).toBe(head + tail);
  });

  it("AC-26 keeps the old tail when pasting in the middle at 290", async () => {
    const head = "a".repeat(145);
    const tail = "b".repeat(145);
    await render(<CounterHarness initial={head + tail} />);

    await fireEvent.changeText(input(), `${head}0123456789extra${tail}`);

    expect(valueOf()).toBe(`${head}0123456789${tail}`);
  });

  it("AC-26 keeps the first 300 code points of a 500-character paste", async () => {
    await render(<CounterHarness />);

    await fireEvent.changeText(input(), "x".repeat(500));

    expect(valueOf()).toBe("x".repeat(300));
  });

  it("AC-26 never splits an emoji at the limit", async () => {
    await render(<CounterHarness />);

    await fireEvent.changeText(input(), `${"a".repeat(299)}💪💪`);

    expect(valueOf()).toBe(`${"a".repeat(299)}💪`);
    expect(countCodePoints(valueOf())).toBe(300);
  });

  it("AC-27 appends the optional label only when optional is set", async () => {
    await render(
      <>
        <TextField label="Notiz" optional optionalLabel="(optional)" value="" />
        <TextField label="Name" value="" />
      </>,
    );

    expect(screen.getByText("Notiz (optional)")).toBeTruthy();
    // Exact match: the label "Name" has nothing appended.
    expect(screen.getByText("Name")).toBeTruthy();
  });

  it("keeps label, hint, error and maxLength as before without a counter", async () => {
    const onChange = jest.fn();
    await render(
      <TextField
        label="E-Mail"
        hint="Wir schicken dir einen Code."
        value=""
        maxLength={254}
        onChangeText={onChange}
      />,
    );

    expect(screen.getByText("Wir schicken dir einen Code.")).toBeTruthy();
    expect(screen.getByLabelText("E-Mail").props.maxLength).toBe(254);
    await fireEvent.changeText(screen.getByLabelText("E-Mail"), "a@b.de");
    expect(onChange).toHaveBeenCalledWith("a@b.de");
  });

  it("shows the error instead of the hint", async () => {
    await render(
      <TextField label="E-Mail" hint="Hinweis" error="Ungültig" value="" />,
    );

    expect(screen.getByText("Ungültig")).toBeTruthy();
    expect(screen.queryByText("Hinweis")).toBeNull();
  });
});
