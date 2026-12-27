"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import { ActionTriggerButton } from "@/components/misc/ActionTriggerButton";

export interface InvoicePreviewTarget {
  signature: string;
  title: string;
  filePath: string;
  isImage: boolean;
}

export const formatMoney = (value: number | null | undefined) => {
  if (value === null || value === undefined) return "—";
  return `$${value.toLocaleString("es-VE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

export function TrailNavLink({
  href,
  label,
}: {
  href: string;
  label: string;
}) {
  return (
    <ActionTriggerButton asChild size="sm" className="h-7 px-2.5 text-xs">
      <Link href={href}>
        <span>{label}</span>
        <ArrowUpRight className="size-3.5" />
      </Link>
    </ActionTriggerButton>
  );
}
