"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useTranslation } from "@/components/i18n/language-provider";

export function LocalizedLink({
  href,
  label,
  className,
  children,
}: {
  href: string;
  label: string;
  className?: string;
  children: ReactNode;
}) {
  const t = useTranslation();
  return (
    <Link href={href} aria-label={t(label)} className={className}>
      {children}
    </Link>
  );
}
