import { useState } from "react";
import { useLocation } from "react-router";

/** What the user can choose from, in seconds. */
export const REFRESH_INTERVALS: readonly number[] = [10, 30, 60, 300];

export interface AutoRefresh {
  /** In seconds, or 0 for never. */
  every: number;
  setEvery: (seconds: number) => void;
}

const storageKey = (path: string) => `sphere-refresh:${path}`;

/** How often this page reads its data again. The browser remembers the choice. */
export function useAutoRefresh(): AutoRefresh {
  const { pathname } = useLocation();
  const [every, setEvery] = useState(() => {
    const stored = Number(localStorage.getItem(storageKey(pathname)));
    return REFRESH_INTERVALS.includes(stored) ? stored : 0;
  });
  return {
    every,
    setEvery: (seconds) => {
      setEvery(seconds);
      localStorage.setItem(storageKey(pathname), String(seconds));
    },
  };
}
