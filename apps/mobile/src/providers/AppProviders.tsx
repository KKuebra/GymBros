import "@/shared/i18n";
import { readApiConfig } from "@/shared/config";
import type { ReactNode } from "react";
import { StatusBar } from "react-native";

// Fail fast at start: an invalid EXPO_PUBLIC_API_BASE_URL throws here (spec FR-7).
// B-01 passes this value into the shared/api client.
export const apiConfig = readApiConfig();

type AppProvidersProps = { readonly children: ReactNode };

// Expo Router's root already provides the safe area context.
export function AppProviders({ children }: AppProvidersProps) {
  return (
    <>
      <StatusBar barStyle="light-content" />
      {children}
    </>
  );
}
