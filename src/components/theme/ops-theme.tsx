"use client";

import {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  createContext,
} from "react";
import { Moon, Sun } from "lucide-react";
import {
  OPS_THEME_COOKIE,
  OPS_THEME_DEFAULT,
  type OpsTheme,
} from "@/lib/ops-theme";

type OpsThemeContextValue = {
  theme: OpsTheme;
  setTheme: (theme: OpsTheme) => void;
  toggleTheme: () => void;
};

const OpsThemeContext = createContext<OpsThemeContextValue | null>(null);

function writeThemeCookie(theme: OpsTheme) {
  document.cookie = `${OPS_THEME_COOKIE}=${theme}; path=/; max-age=31536000; samesite=lax`;
}

function readThemeCookie(): OpsTheme | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(
    new RegExp(`(?:^|; )${OPS_THEME_COOKIE}=(day|night)(?:;|$)`),
  );
  return match ? (match[1] as OpsTheme) : null;
}

function subscribeSystem(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  const mql = window.matchMedia
    ? window.matchMedia("(prefers-color-scheme: dark)")
    : null;
  if (!mql) return () => {};
  const handler = () => callback();
  if (mql) mql.addEventListener("change", handler);
  window.addEventListener("ops-theme-change", handler);
  return () => {
    if (mql) mql.removeEventListener("change", handler);
    window.removeEventListener("ops-theme-change", handler);
  };
}

function getSystemSnapshot(): OpsTheme {
  if (typeof window === "undefined") return OPS_THEME_DEFAULT;
  if (!window.matchMedia) return OPS_THEME_DEFAULT;
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "night"
    : "day";
}

function getServerSnapshot(initialTheme: OpsTheme): () => OpsTheme {
  return () => initialTheme;
}

export function useOpsTheme(): OpsThemeContextValue {
  const ctx = useContext(OpsThemeContext);
  if (!ctx) {
    throw new Error("useOpsTheme must be used within <OpsThemeRoot>");
  }
  return ctx;
}

function parseOpsThemeSafe(): OpsTheme | null {
  return readThemeCookie();
}

export function OpsThemeRoot({
  initialTheme,
  children,
}: {
  initialTheme?: OpsTheme;
  children: React.ReactNode;
}) {
  const resolvedInitial =
    initialTheme ?? parseOpsThemeSafe() ?? OPS_THEME_DEFAULT;
  const systemTheme = useSyncExternalStore(
    subscribeSystem,
    getSystemSnapshot,
    getServerSnapshot(resolvedInitial),
  );

  const [override, setOverride] = useState<OpsTheme | null>(null);

  const cookieTheme = readThemeCookie();
  const theme: OpsTheme =
    override ?? (cookieTheme ? resolvedInitial : systemTheme);

  // Persist a resolved system preference so SSR can agree on later navigations.
  useEffect(() => {
    if (cookieTheme) return;
    writeThemeCookie(systemTheme);
  }, [cookieTheme, systemTheme]);

  const setTheme = useCallback((next: OpsTheme) => {
    setOverride(next);
    writeThemeCookie(next);
    window.dispatchEvent(new Event("ops-theme-change"));
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(theme === "night" ? "day" : "night");
  }, [theme, setTheme]);

  const value = useMemo(
    () => ({ theme, setTheme, toggleTheme }),
    [theme, setTheme, toggleTheme],
  );

  return (
    <OpsThemeContext.Provider value={value}>
      <div
        data-ops-theme={theme}
        className="ops-theme-root min-h-screen"
        style={{ colorScheme: theme === "night" ? "dark" : "light" }}
      >
        {children}
      </div>
    </OpsThemeContext.Provider>
  );
}

export function OpsThemeToggle({ className = "" }: { className?: string }) {
  const { theme, toggleTheme } = useOpsTheme();
  const dark = theme === "night";
  return (
    <button
      type="button"
      onClick={toggleTheme}
      className={`ops-theme-toggle inline-flex min-h-10 items-center gap-2 rounded-md border px-3 text-sm transition-colors ${className}`.trim()}
      aria-label={dark ? "Switch to day mode" : "Switch to night mode"}
      aria-pressed={dark}
      title={dark ? "Switch to day mode" : "Switch to night mode"}
    >
      {dark ? (
        <Sun className="h-4 w-4" aria-hidden="true" />
      ) : (
        <Moon className="h-4 w-4" aria-hidden="true" />
      )}
      <span className="hidden sm:inline">
        {dark ? "Day mode" : "Night mode"}
      </span>
    </button>
  );
}
