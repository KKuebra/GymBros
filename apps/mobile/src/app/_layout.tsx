import { AppProviders } from "@/providers/AppProviders";
import { Slot } from "expo-router";

// Slot instead of Stack: no native header, the route is the only content.
export default function RootLayout() {
  return (
    <AppProviders>
      <Slot />
    </AppProviders>
  );
}
