// Renders a screen with the providers it needs: query client, safe area and toast.
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, waitFor } from "@testing-library/react-native";
import type { ReactElement } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { ToastProvider } from "@/shared/ui";

const METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

/** No waiting for retries, and no garbage collection timer that keeps Jest open. */
function createTestQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, retryDelay: 0, gcTime: Infinity },
      mutations: { gcTime: Infinity },
    },
  });
}

export async function renderWithProviders(
  screen: ReactElement,
): Promise<QueryClient> {
  const queryClient = createTestQueryClient();
  await render(
    <QueryClientProvider client={queryClient}>
      <SafeAreaProvider initialMetrics={METRICS}>
        <ToastProvider>{screen}</ToastProvider>
      </SafeAreaProvider>
    </QueryClientProvider>,
  );
  return queryClient;
}

/** Waits until every request is answered and rendered; for "is not shown" checks. */
export async function settleQueries(queryClient: QueryClient): Promise<void> {
  await waitFor(() => expect(queryClient.isFetching()).toBe(0));
  // React Query tells its observers in the next timer tick.
  await act(() => new Promise<void>((resolve) => setTimeout(resolve, 0)));
}
