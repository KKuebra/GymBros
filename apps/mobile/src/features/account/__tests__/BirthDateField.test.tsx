import { fireEvent, render, screen } from "@testing-library/react-native";
import "@/shared/i18n";
import { BirthDateField } from "../components/BirthDateField";

const noop = () => undefined;

describe("BirthDateField", () => {
  it("asks to choose a date until one is set", async () => {
    await render(
      <BirthDateField value={undefined} onChange={noop} error={undefined} />,
    );

    expect(screen.getByText("Datum wählen")).toBeTruthy();
  });

  it("shows the chosen date as TT.MM.JJJJ", async () => {
    await render(
      <BirthDateField
        value={new Date(1998, 2, 5)}
        onChange={noop}
        error={undefined}
      />,
    );

    expect(screen.getByText("05.03.1998")).toBeTruthy();
  });

  it("shows the error text instead of the hint", async () => {
    await render(
      <BirthDateField
        value={undefined}
        onChange={noop}
        error="Bitte wähle dein Geburtsdatum."
      />,
    );

    expect(screen.getByText("Bitte wähle dein Geburtsdatum.")).toBeTruthy();
    expect(screen.queryByText("GymBros ist ab 18.")).toBeNull();
  });

  it("opens the native picker on press", async () => {
    await render(
      <BirthDateField value={undefined} onChange={noop} error={undefined} />,
    );

    await fireEvent.press(screen.getByRole("button", { name: "Geburtsdatum" }));

    expect(screen.getByText("Fertig")).toBeTruthy();
  });
});
