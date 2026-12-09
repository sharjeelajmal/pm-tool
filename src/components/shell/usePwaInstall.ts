"use client";

import * as React from "react";

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

type PwaWindow = Window & { __deferredPwaPrompt?: InstallPromptEvent | null };

export type InstallResult = "accepted" | "dismissed" | "manual";

function detectStandalone() {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

/**
 * Install-to-home-screen state. The root layout captures `beforeinstallprompt` early
 * (window.__deferredPwaPrompt); this hook picks it up and exposes a single `install()`.
 * When the browser has no prompt (iOS Safari, Firefox…) install() resolves to "manual"
 * and `platform` tells the UI which instructions to show.
 */
export function usePwaInstall() {
  const [prompt, setPrompt] = React.useState<InstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = React.useState(false);
  const [installed, setInstalled] = React.useState(false);
  const [platform, setPlatform] = React.useState<"ios" | "android" | "desktop">("desktop");

  React.useEffect(() => {
    const w = window as PwaWindow;
    const ua = navigator.userAgent;
    // Read once on mount: these only exist in the browser, so they can't seed the initial state.
    /* eslint-disable react-hooks/set-state-in-effect */
    setIsStandalone(detectStandalone());
    setPlatform(/iPad|iPhone|iPod/.test(ua) ? "ios" : /Android/i.test(ua) ? "android" : "desktop");
    if (w.__deferredPwaPrompt) setPrompt(w.__deferredPwaPrompt);
    /* eslint-enable react-hooks/set-state-in-effect */

    const onReady = () => w.__deferredPwaPrompt && setPrompt(w.__deferredPwaPrompt);
    const onBefore = (e: Event) => {
      e.preventDefault();
      w.__deferredPwaPrompt = e as InstallPromptEvent;
      setPrompt(e as InstallPromptEvent);
    };
    const onInstalled = () => {
      w.__deferredPwaPrompt = null;
      setPrompt(null);
      setInstalled(true);
    };
    window.addEventListener("pwa-prompt-ready", onReady);
    window.addEventListener("beforeinstallprompt", onBefore);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("pwa-prompt-ready", onReady);
      window.removeEventListener("beforeinstallprompt", onBefore);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const install = React.useCallback(async (): Promise<InstallResult> => {
    const event = prompt || (window as PwaWindow).__deferredPwaPrompt;
    if (!event) return "manual";
    try {
      await event.prompt();
      const choice = await event.userChoice;
      if (choice?.outcome === "accepted") {
        (window as PwaWindow).__deferredPwaPrompt = null;
        setPrompt(null);
        setInstalled(true);
        return "accepted";
      }
      return "dismissed";
    } catch {
      return "manual";
    }
  }, [prompt]);

  return {
    /** Show an "Install app" entry: false inside the installed app. */
    canInstall: !isStandalone && !installed,
    hasPrompt: !!prompt,
    isStandalone,
    installed,
    platform,
    install,
  };
}
