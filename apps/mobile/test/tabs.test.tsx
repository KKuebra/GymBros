// Lives here and not next to the layout: a test file under src/app/ would become a route.
import { render, screen, within } from "@testing-library/react-native";
import type { ReactNode } from "react";
import { Text, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import TabsLayout from "@/app/(tabs)/_layout";
import "@/shared/i18n";
import type { MockIoniconsModule } from "@test/ionicons-mock";

type TabScreenProps = {
  readonly name: string;
  readonly options: {
    readonly title: string;
    readonly tabBarIcon: (props: { focused: boolean }) => ReactNode;
    readonly tabBarBadge: string | undefined;
  };
};

let mockOpenRequests = 0;

/** Shows what the tab bar gets: title, inactive and active icon, badge. */
function mockTabScreen({ name, options }: TabScreenProps) {
  return (
    <View testID={`tab-${name}`}>
      <Text testID="tab-title">{options.title}</Text>
      <View testID="inactive">{options.tabBarIcon({ focused: false })}</View>
      <View testID="active">{options.tabBarIcon({ focused: true })}</View>
      {options.tabBarBadge !== undefined && (
        <Text testID="badge">{options.tabBarBadge}</Text>
      )}
    </View>
  );
}

jest.mock("expo-router", () => {
  const Tabs = ({ children }: { readonly children: ReactNode }) => children;
  Tabs.Screen = (props: TabScreenProps) => mockTabScreen(props);
  return { Tabs };
});
jest.mock("@expo/vector-icons", () => ({
  Ionicons:
    jest.requireActual<MockIoniconsModule>("@test/ionicons-mock").MockIonicons,
}));
jest.mock("@/features/match-chat", () => ({
  useChatSummary: () => ({ data: { matchesWithUnread: 0 } }),
}));
jest.mock("@/features/swipe", () => ({
  useReceivedLikes: () => ({
    data: { items: Array.from({ length: mockOpenRequests }) },
  }),
}));

const METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

const renderTabs = (openRequests: number) => {
  mockOpenRequests = openRequests;
  return render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <TabsLayout />
    </SafeAreaProvider>,
  );
};

const requestsTab = () => within(screen.getByTestId("tab-likes"));

describe("tab bar", () => {
  it("AC-1 names the five tabs", async () => {
    await renderTabs(0);

    const titles = screen
      .getAllByTestId("tab-title")
      .map((title) => title.props.children as string);

    expect(titles).toEqual([
      "Swipen",
      "Community",
      "Chats",
      "Anfragen",
      "Profil",
    ]);
  });

  it("AC-1 shows a barbell on the requests tab, filled when active", async () => {
    await renderTabs(0);

    const inactive = within(requestsTab().getByTestId("inactive"));
    const active = within(requestsTab().getByTestId("active"));

    expect(inactive.getByTestId("icon-barbell-outline")).toBeTruthy();
    expect(active.getByTestId("icon-barbell")).toBeTruthy();
  });

  it("AC-1 counts the open requests in the badge", async () => {
    await renderTabs(3);

    expect(requestsTab().getByText("3")).toBeTruthy();
  });

  it("hides the badge without open requests", async () => {
    await renderTabs(0);

    expect(screen.queryByTestId("badge")).toBeNull();
  });
});
