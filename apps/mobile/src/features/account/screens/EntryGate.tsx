import { Redirect } from "expo-router";
import { ErrorView, StateView } from "@/shared/ui";
import { useMe } from "../hooks/useMe";
import { useSession } from "../hooks/SessionProvider";
import { routeForStep } from "../model/entry-route";

/** Start route: decides between sign-in, the next onboarding step and the app. */
export function EntryGate() {
  const { status } = useSession();
  const me = useMe(status === "signedIn");

  if (status === "loading") return <StateView kind="loading" />;
  if (status === "signedOut") return <Redirect href="/sign-in" />;
  if (me.isError) {
    return <ErrorView error={me.error} onRetry={() => void me.refetch()} />;
  }
  if (me.data === undefined) return <StateView kind="loading" />;
  return <Redirect href={routeForStep(me.data.nextOnboardingStep)} />;
}
