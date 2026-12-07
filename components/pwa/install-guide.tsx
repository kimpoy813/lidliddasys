"use client";

import { IconRow } from "@/components/ui/page";
import { Download, Smartphone, Wifi } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useInstall } from "./install-provider";

export function InstallGuide() {
  const { available, installed, prompt, message } = useInstall();
  return <div className="mx-auto max-w-3xl space-y-5">
    <section className="rounded-xl border border-border bg-surface p-5 shadow-xs sm:p-7">
      <div className="flex items-start gap-3"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-accent-50 text-accent-700"><Smartphone size={22} aria-hidden="true" /></span><div><h2 className="text-[19px] font-semibold text-text-primary">Keep BaraAction on your home screen</h2><p className="mt-2 text-[15px] leading-relaxed text-text-secondary">Install the website as an app for quick access. There is no app-store download or separate APK.</p></div></div>
      {available && !installed && <Button type="button" size="lg" className="mt-5 min-h-11" onClick={prompt}><Download size={17} aria-hidden="true" /> Install BaraAction</Button>}
      {message && <p role="status" className="mt-3 text-[14px] text-text-secondary">{message}</p>}
    </section>
    <div className="grid gap-4 sm:grid-cols-2">
      <section className="rounded-xl border border-border bg-surface p-5 shadow-xs"><h2 className="text-[17px] font-semibold text-text-primary">Android</h2><ol className="mt-3 list-decimal space-y-2 pl-5 text-[15px] leading-relaxed text-text-secondary"><li>Open BaraAction in Chrome or a compatible browser.</li><li>Tap <strong>Install BaraAction</strong> above if it appears, or open the browser menu (⋮).</li><li>Choose <strong>Install app</strong> or <strong>Add to Home screen</strong> and follow the prompts.</li></ol></section>
      <section className="rounded-xl border border-border bg-surface p-5 shadow-xs"><h2 className="text-[17px] font-semibold text-text-primary">iPhone or iPad</h2><ol className="mt-3 list-decimal space-y-2 pl-5 text-[15px] leading-relaxed text-text-secondary"><li>Open BaraAction in Safari.</li><li>Tap the <strong>Share</strong> button, then choose <strong>Add to Home Screen</strong>. You may need to scroll down.</li><li>Tap <strong>Add</strong>.</li></ol></section>
    </div>
    <div className="rounded-lg border border-border-tint bg-tint-50 p-4"><IconRow icon={<Wifi size={18} aria-hidden="true" className="text-accent-700" />}><p className="text-[14px] leading-relaxed text-text-secondary">An internet connection is required to sign in, file, upload evidence, and check updates. For your privacy, complaint and account records are not saved for offline use. On shared phones, sign out when finished.</p></IconRow></div>
    <p className="text-[14px] text-text-secondary">Install options depend on your browser and device. If you don’t see one, you can still use BaraAction in your browser.</p>
  </div>;
}
