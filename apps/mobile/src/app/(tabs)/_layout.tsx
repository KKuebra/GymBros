import { Tabs } from "expo-router";
import { useTranslation } from "react-i18next";
import { useChatSummary } from "@/features/match-chat";
import { color, fontSize } from "@/shared/theme";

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
        tabBarIconStyle: { display: "none" },
      }}
    >
      <Tabs.Screen name="swipe" options={{ title: t("tabs.swipe") }} />
      <Tabs.Screen name="community" options={{ title: t("tabs.community") }} />
      <Tabs.Screen
        name="matches"
        options={{
          title: t("tabs.matches"),
          tabBarBadge: unread > 0 ? unread : undefined,
        }}
      />
      <Tabs.Screen name="likes" options={{ title: t("tabs.likes") }} />
      <Tabs.Screen name="me" options={{ title: t("tabs.profile") }} />
    </Tabs>
  );
}
