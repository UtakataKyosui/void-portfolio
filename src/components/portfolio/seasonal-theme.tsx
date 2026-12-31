import { createContext, useContext, useState, useSyncExternalStore } from "react";
import type { ReactNode } from "react";
import {
  millisecondsUntilJapanMidnight,
  newYearSeason,
  seasonalTheme,
} from "@/lib/new-year-season";
import type { PortfolioTheme } from "@/lib/new-year-season";
import { Temporal } from "@/lib/time";

const preferenceKey = "portfolio:new-year-theme";
const preferenceEvent = "portfolio:new-year-theme-change";

function subscribeToSeason(notify: () => void) {
  let timeout: ReturnType<typeof setTimeout>;
  function refresh() {
    clearTimeout(timeout);
    notify();
    timeout = setTimeout(refresh, millisecondsUntilJapanMidnight(Temporal.Now.instant()) + 5);
  }
  timeout = setTimeout(refresh, millisecondsUntilJapanMidnight(Temporal.Now.instant()) + 5);
  window.addEventListener("focus", refresh);
  document.addEventListener("visibilitychange", refresh);
  return () => {
    clearTimeout(timeout);
    window.removeEventListener("focus", refresh);
    document.removeEventListener("visibilitychange", refresh);
  };
}

function getSeason() {
  return newYearSeason(Temporal.Now.instant());
}

function subscribeToPreference(notify: () => void) {
  function storageChanged(event: StorageEvent) {
    if (event.key === preferenceKey || event.key === null) {
      notify();
    }
  }
  window.addEventListener("storage", storageChanged);
  window.addEventListener(preferenceEvent, notify);
  return () => {
    window.removeEventListener("storage", storageChanged);
    window.removeEventListener(preferenceEvent, notify);
  };
}

function getPreference(): string | null {
  try {
    return localStorage.getItem(preferenceKey);
  } catch {
    return null;
  }
}

function getServerPreference(): null {
  return null;
}

type SeasonalThemeContext = {
  seasonYear: number | null;
  theme: PortfolioTheme;
  toggleTheme?: () => void;
};

const ThemeContext = createContext<SeasonalThemeContext>({ seasonYear: null, theme: "standard" });

export function useSeasonalTheme() {
  return useContext(ThemeContext);
}

/** Server snapshot keeps hydration consistent. The client rechecks Japanese midnight. */
export function SeasonalThemeProvider({
  initialSeasonYear,
  enabled = true,
  children,
}: {
  initialSeasonYear: number | null;
  enabled?: boolean;
  children: ReactNode;
}) {
  const currentSeason = useSyncExternalStore(subscribeToSeason, getSeason, () => initialSeasonYear);
  const seasonYear = enabled ? currentSeason : null;
  const stored = useSyncExternalStore(subscribeToPreference, getPreference, getServerPreference);
  const [fallback, setFallback] = useState<string | null>(null);
  const theme = seasonalTheme(seasonYear, fallback ?? stored);

  function toggleTheme() {
    if (seasonYear === null) {
      return;
    }
    const next = `${seasonYear}:${theme === "new-year" ? "standard" : "new-year"}`;
    try {
      localStorage.setItem(preferenceKey, next);
      setFallback(null);
      window.dispatchEvent(new Event(preferenceEvent));
    } catch {
      setFallback(next);
    }
  }

  return (
    <ThemeContext.Provider value={{ seasonYear, theme, toggleTheme }}>
      <div
        className="contents"
        data-portfolio-theme={theme}
        data-new-year-available={seasonYear === null ? undefined : ""}
      >
        {children}
      </div>
    </ThemeContext.Provider>
  );
}
