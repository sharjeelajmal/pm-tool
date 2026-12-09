"use client";

import * as React from "react";
import { ThemeProvider as NextThemesProvider, useTheme, type ThemeProviderProps } from "next-themes";

const noopSubscribe = () => () => {};

const THEME_COLORS = { light: "#F5F7FB", dark: "#0B1120" } as const;

// Keeps the browser / installed-app status bar in step with the in-app theme toggle,
// not only with the OS colour scheme the <meta media> tags follow.
function ThemeColorSync() {
  const { resolvedTheme } = useTheme();
  React.useEffect(() => {
    if (!resolvedTheme) return;
    const value = resolvedTheme === "dark" ? THEME_COLORS.dark : THEME_COLORS.light;
    document.querySelectorAll('meta[name="theme-color"]').forEach((tag) => tag.setAttribute("content", value));
  }, [resolvedTheme]);
  return null;
}
//start
// Suppress the React 19 / Next.js 16 console warning about next-themes injecting inline script tags in development
if (typeof window !== "undefined" && process.env.NODE_ENV === "development") {
  const origError = console.error;
  console.error = (...args: unknown[]) => {
    if (
      typeof args[0] === "string" && 
      (args[0].includes("Encountered a script tag") || args[0].includes("Extra attributes from the server"))
    ) {
      return;
    }
    origError.apply(console, args);
  };
}

export function ThemeProvider({ children, ...props }: ThemeProviderProps) {
  // False during SSR/hydration, true afterwards (no setState-in-effect needed).
  const mounted = React.useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false
  );

  if (!mounted) {
    return <>{children}</>;
  }

  return (
    <NextThemesProvider {...props}>
      <ThemeColorSync />
      {children}
    </NextThemesProvider>
  );
}
