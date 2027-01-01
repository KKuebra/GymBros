import { fireEvent, render, screen } from "@testing-library/react-native";
import "@/shared/i18n";
import type { LikedPerson } from "../api/likes.api";
import { LikesList } from "../components/LikesList";

const person = (displayName: string, matched: boolean): LikedPerson => ({
  userId: displayName,
  displayName,
  gymName: "Wellpass",
  photo: null,
  ratings: [],
  goals: [],
  strengthText: null,
  seekingFocus: [],
  seekingText: null,
  matched,
  matchId: matched ? "m1" : null,
  likedAt: "2026-12-15T10:00:00.000Z",
});

const WAITING = "Wartet auf Antwort";
const ACCEPTED = "Zugesagt: ihr seid Trainingspartner";

const renderList = async (items: LikedPerson[]) => {
  const onWithdraw = jest.fn();
  await render(
    <LikesList
      items={items}
      busy={false}
      error={null}
      onWithdraw={onWithdraw}
      onOpen={jest.fn()}
    />,
  );
  return onWithdraw;
};

describe("LikesList", () => {
  it("AC-13 counts one request and shows that it is unanswered", async () => {
    await renderList([person("Jonas", false)]);

    expect(screen.getByText("1 Anfrage von dir.")).toBeTruthy();
    expect(screen.getByText(WAITING)).toBeTruthy();
    expect(screen.queryByText(ACCEPTED)).toBeNull();
  });

  it("AC-13 counts several requests and marks the accepted one", async () => {
    await renderList([person("Jonas", false), person("Aylin", true)]);

    expect(screen.getByText("2 Anfragen von dir.")).toBeTruthy();
    expect(screen.getAllByText(WAITING)).toHaveLength(1);
    expect(screen.getAllByText(ACCEPTED)).toHaveLength(1);
  });

  it("AC-14 offers to withdraw a request", async () => {
    const jonas = person("Jonas", false);
    const onWithdraw = await renderList([jonas]);

    await fireEvent.press(screen.getByText("Anfrage zurückziehen"));

    expect(onWithdraw).toHaveBeenCalledWith(jonas);
  });
});
