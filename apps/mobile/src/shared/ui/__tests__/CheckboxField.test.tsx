import { fireEvent, render, screen } from "@testing-library/react-native";
import { styleOf } from "@test/style-of";
import { CheckboxField } from "../molecules/CheckboxField";

const LABEL = "Ich akzeptiere die {terms} und habe die {privacy} gelesen.";
const FULL_TEXT =
  "Ich akzeptiere die Nutzungsbedingungen und habe die Datenschutzerklärung gelesen.";

async function renderWithLinks() {
  const onTerms = jest.fn();
  const onPrivacy = jest.fn();
  const onChange = jest.fn();
  await render(
    <CheckboxField
      label={LABEL}
      checked={false}
      onChange={onChange}
      links={{
        terms: { text: "Nutzungsbedingungen", onPress: onTerms },
        privacy: { text: "Datenschutzerklärung", onPress: onPrivacy },
      }}
    />,
  );
  return { onTerms, onPrivacy, onChange };
}

describe("CheckboxField", () => {
  it("AC-21 renders the label as continuous text with underlined link texts", async () => {
    await renderWithLinks();

    expect(screen.getByText(FULL_TEXT)).toBeTruthy();
    expect(screen.queryByText(/\{terms\}/)).toBeNull();
    const link = screen.getByText("Nutzungsbedingungen");
    expect(styleOf(link).textDecorationLine).toBe("underline");
    expect(styleOf(screen.getByText("Datenschutzerklärung")).textDecorationLine).toBe(
      "underline",
    );
  });

  it("AC-22 pressing a link calls only that link and does not toggle", async () => {
    const { onTerms, onPrivacy, onChange } = await renderWithLinks();

    await fireEvent.press(screen.getByText("Nutzungsbedingungen"));

    expect(onTerms).toHaveBeenCalledTimes(1);
    expect(onPrivacy).not.toHaveBeenCalled();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("AC-22 pressing the rest of the label or the box toggles the value", async () => {
    const { onTerms, onChange } = await renderWithLinks();

    await fireEvent.press(screen.getByText(FULL_TEXT));
    await fireEvent.press(screen.getByRole("checkbox"));

    expect(onChange).toHaveBeenNthCalledWith(1, true);
    expect(onChange).toHaveBeenNthCalledWith(2, true);
    expect(onTerms).not.toHaveBeenCalled();
  });

  it("AC-23 without links behaves as before", async () => {
    const onChange = jest.fn();
    await render(
      <CheckboxField label="Kraft" checked onChange={onChange} />,
    );

    expect(screen.getByText("Kraft")).toBeTruthy();
    expect(screen.getByRole("checkbox").props.accessibilityState).toMatchObject({
      checked: true,
    });
    await fireEvent.press(screen.getByText("Kraft"));
    expect(onChange).toHaveBeenCalledWith(false);
  });

  it("AC-23 renders a placeholder without a link literally", async () => {
    await render(
      <CheckboxField
        label="Siehe {imprint}."
        checked={false}
        onChange={jest.fn()}
        links={{}}
      />,
    );

    expect(screen.getByText("Siehe {imprint}.")).toBeTruthy();
  });
});
