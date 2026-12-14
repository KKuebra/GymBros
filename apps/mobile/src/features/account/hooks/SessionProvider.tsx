import { useQueryClient } from "@tanstack/react-query";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { ReactNode } from "react";
import { setAuthHandler } from "@/shared/api";
import type { TokenPair } from "@/shared/api";
import { refreshSession, signOutRemote } from "../api/account.api";
import { secureTokenStore } from "../model/secure-token-store";
import { TokenSession } from "../model/token-session";

export type SessionStatus = "loading" | "signedOut" | "signedIn";

type SessionApi = {
  readonly status: SessionStatus;
  readonly startSession: (tokens: TokenPair) => Promise<void>;
  readonly endSession: () => Promise<void>;
};

const SessionContext = createContext<SessionApi | undefined>(undefined);

/** Connects the API client to the session and restores a stored session once. */
function useSessionBootstrap(
  session: TokenSession,
  setStatus: (status: SessionStatus) => void,
): void {
  useEffect(() => {
    setAuthHandler({
      getAccessToken: () => session.getAccessToken(),
      refresh: () => session.refresh(),
    });
    session
      .restore()
      .then((found) => setStatus(found ? "signedIn" : "signedOut"))
      // An unreadable keystore means no usable session: start signed out.
      .catch(() => setStatus("signedOut"));
    return () => setAuthHandler(undefined);
  }, [session, setStatus]);
}

/** Owns the token session and its status; restores a stored session at start. */
function useSessionState(): SessionApi {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<SessionStatus>("loading");
  const onEnded = useCallback(() => {
    queryClient.clear();
    setStatus("signedOut");
  }, [queryClient]);
  const session = useMemo(
    () =>
      new TokenSession({
        store: secureTokenStore,
        exchange: refreshSession,
        onEnded,
      }),
    [onEnded],
  );

  useSessionBootstrap(session, setStatus);

  return useMemo(
    () => ({
      status,
      startSession: async (tokens) => {
        await session.start(tokens);
        setStatus("signedIn");
      },
      endSession: async () => {
        // Revoking on the server is best effort; the local session ends either way.
        await signOutRemote().catch(() => undefined);
        await session.clear();
        onEnded();
      },
    }),
    [status, session, onEnded],
  );
}

export function SessionProvider({
  children,
}: {
  readonly children: ReactNode;
}) {
  const value = useSessionState();
  return (
    <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
  );
}

export function useSession(): SessionApi {
  const value = useContext(SessionContext);
  if (value === undefined)
    throw new Error("useSession needs a SessionProvider.");
  return value;
}
