import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ReactNode, RefObject } from "react";
import { StyleSheet, View } from "react-native";
import { Toast } from "./Toast";

/** Spec GB-041 AC-15 (styleguide §12.5 still says 4 s; the approved spec wins). */
export const TOAST_DURATION_MS = 3000;

type ToastOptions = {
  /** Set on tab screens, so the toast does not cover the tab bar. */
  readonly aboveTabBar?: boolean;
};
type ToastApi = {
  readonly show: (text: string, options?: ToastOptions) => void;
};
type VisibleToast = {
  readonly id: number;
  readonly text: string;
  readonly aboveTabBar: boolean;
};
type TimerId = ReturnType<typeof setTimeout>;
type TimerRef = RefObject<TimerId | undefined>;

const ToastContext = createContext<ToastApi | undefined>(undefined);

type ToastProviderProps = { readonly children: ReactNode };

/** Shows one toast at a time above the screen content; a new one replaces the old one. */
export function ToastProvider({ children }: ToastProviderProps) {
  const [toast, setToast] = useState<VisibleToast | undefined>(undefined);
  const timer = useRef<TimerId | undefined>(undefined);

  const show = useCallback((text: string, options?: ToastOptions) => {
    stopTimer(timer);
    setToast((previous) => ({
      id: (previous?.id ?? 0) + 1,
      text,
      aboveTabBar: options?.aboveTabBar ?? false,
    }));
    timer.current = setTimeout(() => setToast(undefined), TOAST_DURATION_MS);
  }, []);

  // No state update after unmount: the pending timer is cleared.
  useEffect(() => () => stopTimer(timer), []);

  const api = useMemo(() => ({ show }), [show]);
  return (
    <ToastContext.Provider value={api}>
      <View style={styles.root}>
        {children}
        {toast !== undefined && (
          <Toast
            key={toast.id}
            text={toast.text}
            aboveTabBar={toast.aboveTabBar}
          />
        )}
      </View>
    </ToastContext.Provider>
  );
}

/** `show(text, options)` displays a toast for 3 s. Throws outside a ToastProvider. */
export function useToast(): ToastApi {
  const api = useContext(ToastContext);
  if (api === undefined) {
    throw new Error("useToast must be used inside a ToastProvider.");
  }
  return api;
}

function stopTimer(timer: TimerRef): void {
  clearTimeout(timer.current);
  timer.current = undefined;
}

const styles = StyleSheet.create({ root: { flex: 1 } });
