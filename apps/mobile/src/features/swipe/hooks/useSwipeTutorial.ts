import { useEffect, useState } from "react";
import { hasSeenTutorial, markTutorialSeen } from "../model/tutorial-store";

/** `visible` is true once the store confirmed the tutorial was never dismissed. */
export function useSwipeTutorial(): {
  readonly visible: boolean;
  readonly dismiss: () => void;
} {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let active = true;
    void hasSeenTutorial().then((seen) => {
      if (active) setVisible(!seen);
    });
    return () => {
      active = false;
    };
  }, []);

  const dismiss = () => {
    setVisible(false);
    void markTutorialSeen();
  };
  return { visible, dismiss };
}
