import "@/shared/i18n";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { StatusBar } from "react-native";
import { SessionProvider } from "@/features/account";
import { readApiConfig } from "@/shared/config";
import { ToastProvider } from "@/shared/ui";

// Fail fast at start: an invalid EXPO_PUBLIC_API_BASE_URL throws here (spec FR-7).
export const apiConfig = readApiConfig();

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } },
});

type AppProvidersProps = { readonly children: ReactNode };

// Expo Router's root already provides the safe area context.
export function AppProviders({ children }: AppProvidersProps) {
  return (
    <QueryClientProvider client={queryClient}>
      <SessionProvider>
        <StatusBar barStyle="light-content" />
        <ToastProvider>{children}</ToastProvider>
      </SessionProvider>
    </QueryClientProvider>
  );
}
