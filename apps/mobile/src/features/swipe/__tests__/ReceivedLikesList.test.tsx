import { fireEvent, render, screen } from "@testing-library/react-native";
import "@/shared/i18n";
import type { ReceivedLike } from "../api/likes.api";
import { ReceivedLikesList } from "../components/ReceivedLikesList";

const person = (userId: string, displayName: string): ReceivedLike => ({
  userId,
  displayName,
  gymName: "Wellpass",
  photo: null,
  ratings: [{ sportId: "crossfit", disciplineId: null, level: 2 }],
  goals: [],
  strengthText: null,
  seekingFocus: [],
  seekingText: null,
  likedAt: "2026-12-15T10:00:00.000Z",
});

const renderList = (items: ReceivedLike[]) => {
  const onDecide = jest.fn();
  const onOpen = jest.fn();
  const view = render(
    <ReceivedLikesList
      items={items}
      busy={false}
      error={null}
      onDecide={onDecide}
      onOpen={onOpen}
    />,
  );
  return { view, onDecide, onOpen };
};

describe("ReceivedLikesList", () => {
  it("AC-10 counts the people who asked me and shows each with the first sport", async () => {
    const { view } = renderList([person("a", "Aylin"), person("j", "Jonas")]);
    await view;

    expect(screen.getByText("2 Leute")).toBeTruthy();
    expect(
      screen.getByText(
        "2 Leute wollen mit dir trainieren. Sag zu, dann könnt ihr chatten.",
      ),
    ).toBeTruthy();
    expect(screen.getAllByText("🔥 CrossFit")).toHaveLength(2);
  });

  it("AC-10 uses the singular for one person", async () => {
    const { view } = renderList([person("a", "Aylin")]);
    await view;

    expect(screen.getByText("1 Person")).toBeTruthy();
    expect(
      screen.getByText(
        "1 Person will mit dir trainieren. Sag zu, dann könnt ihr chatten.",
      ),
    ).toBeTruthy();
  });

  it("AC-11 accepts, hides and opens the profile from the tile", async () => {
    const aylin = person("a", "Aylin");
    const { view, onDecide, onOpen } = renderList([aylin]);
    await view;

    await fireEvent.press(screen.getByText("Zusagen"));
    await fireEvent.press(screen.getByText("Nicht jetzt"));
    await fireEvent.press(screen.getByLabelText("Profil von Aylin öffnen"));

    expect(onDecide).toHaveBeenNthCalledWith(1, "a", "like");
    expect(onDecide).toHaveBeenNthCalledWith(2, "a", "skip");
    expect(onOpen).toHaveBeenCalledWith(aylin);
  });
});
