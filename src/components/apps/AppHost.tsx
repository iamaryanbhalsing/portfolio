"use client";

import { useEffect } from "react";
import { appState, OPEN_APP_EVENT, useActiveApp, type ActiveApp } from "@/lib/appState";
import { useKeyboardShortcut } from "@/hooks/useKeyboardShortcut";
import { AppDock } from "./AppDock";
import { CommandPalette } from "./CommandPalette";
import { CyberLab } from "./CyberLab";
import { ThemeStudio } from "./ThemeStudio";
import { SoundscapeMixer } from "./SoundscapeMixer";
import { OfferBuilder } from "./OfferBuilder";

export function AppHost() {
  const activeApp = useActiveApp();

  useEffect(() => {
    const handleOpen = (event: Event) => {
      const app = (event as CustomEvent<ActiveApp>).detail;
      if (app) appState.open(app);
    };
    window.addEventListener(OPEN_APP_EVENT, handleOpen);
    return () => window.removeEventListener(OPEN_APP_EVENT, handleOpen);
  }, []);

  useKeyboardShortcut({
    key: "k",
    ctrlKey: true,
    onTrigger: () => appState.toggle("palette"),
  });

  useKeyboardShortcut({
    key: "Escape",
    onTrigger: () => appState.close(),
    enabled: activeApp !== null,
  });

  const close = () => appState.close();

  return (
    <>
      <AppDock />
      {activeApp === "palette" && <CommandPalette />}
      {activeApp === "cyberlab" && <CyberLab onClose={close} />}
      {activeApp === "studio" && <ThemeStudio onClose={close} />}
      {activeApp === "mixer" && <SoundscapeMixer onClose={close} />}
      {activeApp === "offer" && <OfferBuilder onClose={close} />}
    </>
  );
}
