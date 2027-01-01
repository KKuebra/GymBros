import { render, screen } from "@testing-library/react-native";
import { Text } from "react-native";
import "@/shared/i18n";
import { styleOf } from "@test/style-of";
import { SwipeableCard } from "../components/SwipeableCard";
import { useSwipeGesture } from "../hooks/useSwipeGesture";

function Card() {
  const gesture = useSwipeGesture(() => undefined);
  return (
    <SwipeableCard gesture={gesture}>
      <Text>Jonas</Text>
    </SwipeableCard>
  );
}

// The stamps are hidden from screen readers.
const stamp = (text: string) =>
  screen.getByText(text, { includeHiddenElements: true });

describe("SwipeableCard", () => {
  it("AC-5 stamps a swipe to the right with the request text in capitals", async () => {
    await render(<Card />);

    expect(styleOf(stamp("Lass uns trainieren")).textTransform).toBe(
      "uppercase",
    );
  });

  it("AC-5 keeps NOPE for a swipe to the left", async () => {
    await render(<Card />);

    expect(stamp("NOPE")).toBeTruthy();
  });
});
