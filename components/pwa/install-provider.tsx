"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };
type InstallContextValue = { available: boolean; installed: boolean; prompt: () => Promise<void>; message: string };
const InstallContext = createContext<InstallContextValue>({ available: false, installed: false, prompt: async () => {}, message: "" });

export function InstallProvider({ children }: { children: ReactNode }) {
  const [event, setEvent] = useState<InstallEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    if ("serviceWorker" in navigator && window.isSecureContext) {
      navigator.serviceWorker.register("/sw.js").catch(() => { /* Site remains usable without the worker. */ });
    }
    const onPrompt = (e: Event) => { e.preventDefault(); setEvent(e as InstallEvent); };
    const onInstalled = () => { setInstalled(true); setEvent(null); setMessage("BaraAction was added to your device."); };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => { window.removeEventListener("beforeinstallprompt", onPrompt); window.removeEventListener("appinstalled", onInstalled); };
  }, []);
  const prompt = useCallback(async () => {
    if (!event) return;
    setEvent(null);
    try {
      await event.prompt();
      const choice = await event.userChoice;
      setMessage(choice.outcome === "accepted" ? "Your browser is installing BaraAction." : "Installation was cancelled. You can use the browser menu to install later.");
    } catch {
      setMessage("The install prompt could not open. Use your browser's menu to add BaraAction to your home screen.");
    }
  }, [event]);
  return <InstallContext.Provider value={{ available: Boolean(event), installed, prompt, message }}>{children}</InstallContext.Provider>;
}

export function useInstall() { return useContext(InstallContext); }
