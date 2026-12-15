import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { useTranslation } from "react-i18next";
import { useChatSummary } from "@/features/match-chat";
import { color, fontSize } from "@/shared/theme";

type IconName = keyof typeof Ionicons.glyphMap;

/** Tab bar icon renderer; the tint comes from the tokens, not from the tab bar. */
function tabIcon(name: IconName) {
  return function TabIcon({
    focused,
    size,
  }: {
    readonly focused: boolean;
    readonly size: number;
  }) {
    const tint = focused ? color.accent.default : color.text.secondary;
    return <Ionicons name={name} size={size} color={tint} />;
  };
}

export default function TabsLayout() {
  const { t } = useTranslation();
  const unread = useChatSummary().data?.matchesWithUnread ?? 0;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: color.bg.default },
        tabBarStyle: {
          backgroundColor: color.surface.raised,
          borderTopColor: color.border.decorative,
        },
        tabBarActiveTintColor: color.accent.default,
        tabBarInactiveTintColor: color.text.secondary,
        tabBarLabelStyle: { fontSize: fontSize.caption },
      }}
    >
      <Tabs.Screen
        name="swipe"
        options={{ title: t("tabs.swipe"), tabBarIcon: tabIcon("flame") }}
      />
      <Tabs.Screen
        name="community"
        options={{ title: t("tabs.community"), tabBarIcon: tabIcon("people") }}
      />
      <Tabs.Screen
        name="matches"
        options={{
          title: t("tabs.matches"),
          tabBarIcon: tabIcon("chatbubbles"),
          tabBarBadge: unread > 0 ? unread : undefined,
        }}
      />
      <Tabs.Screen
        name="likes"
        options={{ title: t("tabs.likes"), tabBarIcon: tabIcon("heart") }}
      />
      <Tabs.Screen
        name="me"
        options={{ title: t("tabs.profile"), tabBarIcon: tabIcon("person") }}
      />
    </Tabs>
  );
}
