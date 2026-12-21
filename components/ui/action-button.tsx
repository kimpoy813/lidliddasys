"use client";

import { useState, type ReactNode } from "react";
import { Button, type ButtonSize } from "./button";
import { useToast } from "./toast";

type ActionButtonVariant = "primary" | "secondary" | "destructive" | "ghost" | "outline-danger";

interface ActionButtonProps {
  children: ReactNode;
  variant?: ActionButtonVariant;
  size?: ButtonSize;
  className?: string;
  /** Message shown only after the operation resolves. */
  confirmation: string;
  /** Optional label shown while processing. */
  pendingLabel?: string;
  /**
   * The operation itself. Required: without one the button has nothing to do,
   * and a confirmation message without an operation is a false success. The
   * previous shape (`onAction` optional) let a caller render a green "done"
   * line over a button that had saved nothing.
   */
  onAction: () => Promise<void> | void;
}

/**
 * A button whose confirmation can only follow a resolved operation.
 *
 * Failures surface as an error toast carrying the thrown message, so a
 * rejected handler is never swallowed into silence. The button stays
 * disabled while pending, which is also the duplicate-submission guard.
 */
export function ActionButton({
  children,
  variant = "secondary",
  size = "md",
  className = "",
  confirmation,
  pendingLabel = "Working\u2026",
  onAction,
}: ActionButtonProps) {
  const toast = useToast();
  const [pending, setPending] = useState(false);

  async function handleClick() {
    if (pending) return;
    setPending(true);
    try {
      await onAction();
      toast.success(confirmation);
    } catch (cause) {
      toast.error(
        cause instanceof Error && cause.message
          ? cause.message
          : "The action could not be completed. Please try again."
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <span className={`inline-flex ${className}`}>
      <Button
        variant={variant}
        size={size}
        onClick={handleClick}
        disabled={pending}
      >
        {pending ? pendingLabel : children}
      </Button>
    </span>
  );
}
