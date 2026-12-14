import type { ReactNode } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { color, space } from "@/shared/theme";

type ScreenProps = { readonly children: ReactNode; readonly scroll?: boolean };

/** Safe area, background and padding for every screen; scrolls forms by default. */
export function Screen({ children, scroll = true }: ScreenProps) {
  return (
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        {scroll ? (
          <ScrollView
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
          >
            {children}
          </ScrollView>
        ) : (
          children
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg.default },
  flex: { flex: 1 },
  content: { flexGrow: 1, padding: space[4], gap: space[4] },
});
