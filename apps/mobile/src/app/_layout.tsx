import { Stack, ThemeProvider } from "expo-router";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { AppProviders } from "@/providers/AppProviders";
import { navigationTheme } from "@/providers/navigation-theme";
import { useSession } from "@/features/account";
import { color } from "@/shared/theme";

function RootNavigator() {
  const { status } = useSession();
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: color.bg.default },
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Protected guard={status === "signedOut"}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
      <Stack.Protected guard={status === "signedIn"}>
        <Stack.Screen name="onboarding" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="edit" />
        <Stack.Screen name="own-posts" />
        <Stack.Screen name="chat/[matchId]" />
        <Stack.Screen
          name="match-found"
          options={{ presentation: "fullScreenModal", animation: "fade" }}
        />
        <Stack.Screen name="deck-filter" options={{ presentation: "modal" }} />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView
      style={{ flex: 1, backgroundColor: color.bg.default }}
    >
      <AppProviders>
        <ThemeProvider value={navigationTheme}>
          <RootNavigator />
        </ThemeProvider>
      </AppProviders>
    </GestureHandlerRootView>
  );
}
