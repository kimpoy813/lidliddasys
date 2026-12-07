"use client";

import { Download, Smartphone, Wifi } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useInstall } from "./install-provider";

/**
 * Install instructions.
 *
 * A browser install is not an app-store download, so the page says that once
 * and then gives the two platform paths as numbered procedure steps. The
 * controls are kept exactly as they were (`Install BaraAction`, the 44px
 * minimum target, the `role="status"` message line) — mobile-pwa.mjs checks
 * them.
 */
export function InstallGuide() {
  const { available, installed, prompt, message } = useInstall();
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <section className="border border-border border-t-2 border-t-[var(--accent-600)] bg-surface p-5 sm:p-6">
        <div className="flex items-start gap-3.5">
          <span
            className="num flex h-9 w-9 shrink-0 items-center justify-center rounded-[2px] border border-border bg-tint-25 text-accent-700"
            aria-hidden="true"
          >
            <Smartphone size={17} />
          </span>
          <div className="min-w-0">
            <h2 className="font-heading text-[19px] font-semibold tracking-[-0.02em] text-text-primary">
              Keep BaraAction on your home screen
            </h2>
            <p className="mt-1.5 text-[13px] leading-relaxed text-text-secondary">
              Install the website as an app for quick access. There is no app-store
              download and no separate APK to sideload.
            </p>
          </div>
        </div>
        {available && !installed && (
          <Button type="button" size="lg" className="mt-4 min-h-11" onClick={prompt}>
            <Download size={16} aria-hidden="true" />
            Install BaraAction
          </Button>
        )}
        {message && (
          <p role="status" className="mt-3 text-[13px] text-text-secondary">
            {message}
          </p>
        )}
      </section>

      <div className="grid gap-4 sm:grid-cols-2">
        {[
          {
            platform: "Android",
            steps: [
              "Open BaraAction in Chrome or a compatible browser.",
              "Tap Install BaraAction above if it appears, or open the browser menu (⋮).",
              "Choose Install app or Add to Home screen, then follow the prompts.",
            ],
          },
          {
            platform: "iPhone or iPad",
            steps: [
              "Open BaraAction in Safari.",
              "Tap the Share button, then choose Add to Home Screen. You may need to scroll down.",
              "Tap Add.",
            ],
          },
        ].map(({ platform, steps }) => (
          <section key={platform} className="border border-border bg-surface">
            <h2 className="border-b border-border bg-tint-25 px-4 py-2.5 text-[13px] font-semibold text-text-primary">
              {platform}
            </h2>
            <ol className="px-4 py-3">
              {steps.map((step, i) => (
                <li
                  key={step}
                  className="flex gap-3 border-b border-border-tint py-2.5 last:border-b-0 last:pb-0 first:pt-0"
                >
                  <span className="num w-4 shrink-0 pt-[3px] text-[12.5px] text-text-faint">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="text-[12.5px] leading-relaxed text-text-secondary">
                    {step}
                  </span>
                </li>
              ))}
            </ol>
          </section>
        ))}
      </div>

      <div className="flex gap-3 border-l-2 border-l-[var(--accent-400)] bg-tint-25 px-4 py-3.5">
        <span className="flex h-[1.6em] items-center">
          <Wifi size={16} className="shrink-0 text-accent-700" aria-hidden="true" />
        </span>
        <p className="text-[13px] leading-relaxed text-text-secondary">
          An internet connection is required to sign in, file, upload evidence, and
          check updates. For your privacy, complaint and account records are not saved
          for offline use. On a shared phone, sign out when you finish.
        </p>
      </div>

      <p className="text-[12.5px] text-text-muted">
        Install options depend on your browser and device. If you don’t see one, you can
        still use BaraAction in your browser.
      </p>
    </div>
  );
}
