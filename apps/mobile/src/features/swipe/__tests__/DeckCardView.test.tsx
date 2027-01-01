import { fireEvent, render, screen } from "@testing-library/react-native";
import { ScrollView } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import "@/shared/i18n";
import type { DeckCard } from "../api/swipe.api";
import { DeckCardView } from "../components/DeckCardView";
import { ProfileDetail } from "../components/ProfileDetail";

const METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

const CARD: DeckCard = {
  userId: "u1",
  displayName: "Deniz",
  gymName: "FitX Köln-Ehrenfeld",
  photo: null,
  ratings: [
    { sportId: "martial", disciplineId: "boxing", level: 3 },
    { sportId: "hyrox", disciplineId: null, level: 2 },
    { sportId: "fitness", disciplineId: null, level: null },
  ],
  goals: ["endurance", "competition_prep"],
  strengthText: "Pratzen halten und Rundenintervalle.",
  seekingFocus: [
    { sportId: "hyrox", disciplineId: null },
    { sportId: "endurance", disciplineId: "running" },
  ],
  seekingText: "HYROX-Sims am Samstag.",
};

const PAGE_HEIGHT = 600;

const renderCard = (card: DeckCard = CARD) =>
  render(<DeckCardView card={card} pageHeight={PAGE_HEIGHT} scrollEnabled />);

describe("DeckCardView", () => {
  it("shows what the person seeks, at most two sports with short levels, goals and strengths on the photo", async () => {
    await renderCard();

    expect(screen.getByText("Sucht: HYROX · Laufen")).toBeTruthy();
    expect(screen.getByLabelText("Boxen: Fortgeschritten")).toBeTruthy();
    expect(screen.getByLabelText("HYROX: Erfahren")).toBeTruthy();
    expect(screen.queryByLabelText("Fitness: Offen")).toBeNull();
    expect(screen.getAllByText("Wettkampfvorbereitung")).not.toHaveLength(0);
    expect(screen.getByText(/^Stark in:/)).toBeTruthy();
  });

  it("shows the full profile below the photo: all sports with full levels, goals and texts", async () => {
    await renderCard();

    expect(screen.getByText("Allgemeines Fitnesstraining")).toBeTruthy();
    expect(screen.getByText("Level noch offen")).toBeTruthy();
    expect(screen.getByText("Mit Trainingserfahrung")).toBeTruthy();
    expect(screen.getByText("Kampfsport · Boxen")).toBeTruthy();
    expect(screen.getByText("Sucht Partner für")).toBeTruthy();
    expect(screen.getByText("„HYROX-Sims am Samstag.“")).toBeTruthy();
    expect(screen.getByText("Darin bin ich stark")).toBeTruthy();
    expect(screen.getByText("ZIELE")).toBeTruthy();
  });

  it("scrolls down to the details from the info button", async () => {
    const scrollTo = jest.spyOn(ScrollView.prototype, "scrollTo");
    await renderCard();

    await fireEvent.press(screen.getByLabelText("Details ansehen"));

    expect(scrollTo).toHaveBeenCalledWith({
      y: PAGE_HEIGHT / 2,
      animated: true,
    });
  });

  it("leaves out the seek pill when nothing is sought", async () => {
    await renderCard({ ...CARD, seekingFocus: [] });

    expect(screen.queryByText(/^Sucht:/)).toBeNull();
  });
});

describe("ProfileDetail", () => {
  const renderDetail = (onDecide?: jest.Mock) =>
    render(
      <SafeAreaProvider initialMetrics={METRICS}>
        <ProfileDetail card={CARD} onClose={jest.fn()} onDecide={onDecide} />
      </SafeAreaProvider>,
    );

  it("shows all sports with full level names and every section", async () => {
    await renderDetail();

    expect(screen.getByText("Allgemeines Fitnesstraining")).toBeTruthy();
    expect(screen.getByText("Level noch offen")).toBeTruthy();
    expect(screen.getByText("Mit Trainingserfahrung")).toBeTruthy();
    expect(screen.getByText("Kampfsport · Boxen")).toBeTruthy();
    expect(screen.getByText("Sucht Partner für")).toBeTruthy();
    expect(screen.getByText("„HYROX-Sims am Samstag.“")).toBeTruthy();
    expect(screen.getByText("Darin bin ich stark")).toBeTruthy();
    expect(screen.getByText("ZIELE")).toBeTruthy();
  });

  it("decides from the detail with the round buttons", async () => {
    const onDecide = jest.fn();
    await renderDetail(onDecide);

    await fireEvent.press(screen.getByText("Lass uns trainieren"));

    expect(onDecide).toHaveBeenCalledWith("like");
  });

  it("has no decision buttons where there is nothing to decide", async () => {
    await renderDetail();

    expect(screen.queryByText("Lass uns trainieren")).toBeNull();
  });
});
