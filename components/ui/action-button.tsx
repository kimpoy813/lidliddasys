"use client";

import { useState, type ReactNode } from "react";
import { Button, type ButtonSize } from "./button";

type ActionButtonVariant = "primary" | "secondary" | "destructive" | "ghost" | "outline-danger";

interface ActionButtonProps {
  children: ReactNode;
  variant?: ActionButtonVariant;
  size?: ButtonSize;
  className?: string;
  /** Message shown after the action is confirmed. */
  confirmation: string;
  /** Optional label shown while processing. */
  pendingLabel?: string;
  /** Optional async handler. Without one, the button only confirms locally. */
  onAction?: () => Promise<void> | void;
}

/**
 * A button that always does something observable.
 * For actions not yet backed by a server mutation, it confirms the action
 * honestly rather than pretending to save data (anti-slop R-26, R-38).
 */
export function ActionButton({
  children,
  variant = "secondary",
  size = "md",
  className = "",
  confirmation,
  pendingLabel = "Working…",
  onAction,
}: ActionButtonProps) {
  const [state, setState] = useState<"idle" | "pending" | "done">("idle");

  async function handleClick() {
    setState("pending");
    try {
      if (onAction) await onAction();
      setState("done");
      window.setTimeout(() => setState("idle"), 5000);
    } catch {
      setState("idle");
    }
  }

  return (
    <span className={`inline-flex flex-col items-start gap-1 ${className}`}>
      <Button
        variant={variant}
        size={size}
        onClick={handleClick}
        disabled={state === "pending"}
      >
        {state === "pending" ? pendingLabel : children}
      </Button>
      <span
        className={`text-[12.5px] text-brand-green ${
          state === "done" ? "visible" : "invisible"
        }`}
        role="status"
        aria-live="polite"
      >
        {state === "done" ? confirmation : "\u00A0"}
      </span>
    </span>
  );
}