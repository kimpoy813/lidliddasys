"use client";

import { IconRow } from "@/components/ui/page";
import { Download, Smartphone, Wifi } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useInstall } from "./install-provider";
import { LocalizedText } from "@/components/i18n/language-provider";


export function InstallGuide() {
  const { available, installed, prompt, message } = useInstall();
  return <div className="mx-auto max-w-3xl space-y-5">
    <section className="rounded-lg border border-border bg-surface p-5 shadow-xs sm:p-7">
      <div className="flex items-start gap-3"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-accent-50 text-accent-700"><Smartphone size={22} aria-hidden="true" /></span><div><h2 className="text-[19px] font-semibold text-text-primary"><LocalizedText>Keep BaraAction on your home screen</LocalizedText></h2><p className="mt-2 text-[15px] leading-relaxed text-text-secondary"><LocalizedText>Install the website as an app for quick access. There is no app-store download or separate APK.</LocalizedText></p></div></div>
      {available && !installed && <Button type="button" size="lg" className="mt-5 min-h-11" onClick={prompt}><Download size={17} aria-hidden="true" /> <LocalizedText>Install BaraAction</LocalizedText></Button>}
      {message && <p role="status" className="mt-3 text-[14px] text-text-secondary"><LocalizedText>{message}</LocalizedText></p>}
    </section>
    <div className="grid gap-4 sm:grid-cols-2">
      <section className="rounded-lg border border-border bg-surface p-5 shadow-xs"><h2 className="text-[17px] font-semibold text-text-primary"><LocalizedText>Android</LocalizedText></h2><ol className="mt-3 list-decimal space-y-2 pl-5 text-[15px] leading-relaxed text-text-secondary"><li><LocalizedText>Open BaraAction in Chrome or a compatible browser.</LocalizedText></li><li><LocalizedText>Tap </LocalizedText><strong><LocalizedText>Install BaraAction</LocalizedText></strong> <LocalizedText>above if it appears, or open the browser menu (⋮).</LocalizedText></li><li><LocalizedText>Choose </LocalizedText><strong><LocalizedText>Install app</LocalizedText></strong> <LocalizedText>or </LocalizedText><strong><LocalizedText>Add to Home screen</LocalizedText></strong> <LocalizedText>and follow the prompts.</LocalizedText></li></ol></section>
      <section className="rounded-lg border border-border bg-surface p-5 shadow-xs"><h2 className="text-[17px] font-semibold text-text-primary"><LocalizedText>iPhone or iPad</LocalizedText></h2><ol className="mt-3 list-decimal space-y-2 pl-5 text-[15px] leading-relaxed text-text-secondary"><li><LocalizedText>Open BaraAction in Safari.</LocalizedText></li><li><LocalizedText>Tap the </LocalizedText><strong><LocalizedText>Share</LocalizedText></strong> <LocalizedText>button, then choose </LocalizedText><strong><LocalizedText>Add to Home Screen</LocalizedText></strong><LocalizedText>. You may need to scroll down.</LocalizedText></li><li><LocalizedText>Tap </LocalizedText><strong><LocalizedText>Add</LocalizedText></strong><LocalizedText>.</LocalizedText></li></ol></section>
    </div>
    <div className="rounded-lg border border-border-tint bg-tint-50 p-4"><IconRow icon={<Wifi size={18} aria-hidden="true" className="text-accent-700" />}><p className="text-[14px] leading-relaxed text-text-secondary"><LocalizedText>An internet connection is required to sign in, file, upload evidence, and check updates. For your privacy, complaint and account records are not saved for offline use. On shared phones, sign out when finished.</LocalizedText></p></IconRow></div>
    <p className="text-[14px] text-text-secondary"><LocalizedText>Install options depend on your browser and device. If you don’t see one, you can still use BaraAction in your browser.</LocalizedText></p>
  </div>;
}
