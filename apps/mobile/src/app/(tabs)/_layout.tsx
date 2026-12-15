import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { useTranslation } from "react-i18next";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useChatSummary } from "@/features/match-chat";
import { useReceivedLikes } from "@/features/swipe";
import { color, fontSize, fontWeight } from "@/shared/theme";

type IconName = keyof typeof Ionicons.glyphMap;

const TAB_BAR_HEIGHT = 66;
const ICON_SIZE = 24;
const BADGE_MAX = 9;

/** Outline icon, filled when active (state never by colour alone, styleguide §12.3). */
function tabIcon(outline: IconName, filled: IconName) {
  return function TabIcon({ focused }: { readonly focused: boolean }) {
    const tint = focused ? color.accent.default : color.text.secondary;
    return (
      <Ionicons
        name={focused ? filled : outline}
        size={ICON_SIZE}
        color={tint}
      />
    );
  };
}

/** "9+" above nine; nothing at zero. */
function badge(count: number): string | undefined {
  if (count <= 0) return undefined;
  return count > BADGE_MAX ? `${BADGE_MAX}+` : `${count}`;
}

function screenOptions(bottomInset: number) {
  return {
    headerShown: false,
    sceneStyle: { backgroundColor: color.bg.default },
    tabBarStyle: {
      height: TAB_BAR_HEIGHT + bottomInset,
      paddingTop: 6,
      backgroundColor: color.surface.default,
      borderTopColor: color.border.decorative,
    },
    tabBarActiveTintColor: color.accent.default,
    tabBarInactiveTintColor: color.text.secondary,
    tabBarLabelStyle: { fontSize: fontSize.tab, marginTop: 3 },
    tabBarBadgeStyle: {
      backgroundColor: color.accent.default,
      color: color.text.onAccent,
      fontSize: fontSize.badge,
      fontWeight: fontWeight.heavy,
    },
  } as const;
}

type TabName = "swipe" | "community" | "matches" | "likes" | "me";

// Order and icons of styleguide §12.2: Swipen, Community, Chats, Geliked, Profil.
const TABS: readonly {
  readonly name: TabName;
  readonly titleKey: string;
  readonly outline: IconName;
  readonly filled: IconName;
}[] = [
  {
    name: "swipe",
    titleKey: "tabs.swipe",
    outline: "layers-outline",
    filled: "layers",
  },
  {
    name: "community",
    titleKey: "tabs.community",
    outline: "people-outline",
    filled: "people",
  },
  {
    name: "matches",
    titleKey: "tabs.matches",
    outline: "chatbubble-ellipses-outline",
    filled: "chatbubble-ellipses",
  },
  {
    name: "likes",
    titleKey: "tabs.likes",
    outline: "heart-outline",
    filled: "heart",
  },
  {
    name: "me",
    titleKey: "tabs.profile",
    outline: "person-outline",
    filled: "person",
  },
];

export default function TabsLayout() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const unread = useChatSummary().data?.matchesWithUnread ?? 0;
  const likedMe = useReceivedLikes().data?.items.length ?? 0;
  const counts: Partial<Record<TabName, number>> = {
    matches: unread,
    likes: likedMe,
  };

  return (
    <Tabs screenOptions={screenOptions(insets.bottom)}>
      {TABS.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: t(tab.titleKey),
            tabBarIcon: tabIcon(tab.outline, tab.filled),
            tabBarBadge: badge(counts[tab.name] ?? 0),
          }}
        />
      ))}
    </Tabs>
  );
}
