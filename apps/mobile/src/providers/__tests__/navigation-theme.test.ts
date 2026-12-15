import { color } from "@/shared/theme";
import { navigationTheme } from "../navigation-theme";

describe("navigationTheme", () => {
  it("is a dark theme", () => {
    expect(navigationTheme.dark).toBe(true);
  });

  it("paints scenes, headers and the tab bar with the dark tokens", () => {
    expect(navigationTheme.colors.background).toBe(color.bg.default);
    expect(navigationTheme.colors.card).toBe(color.surface.raised);
    expect(navigationTheme.colors.text).toBe(color.text.primary);
  });
});
