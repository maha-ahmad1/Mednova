"use client";

import type { ReactNode } from "react";
import { AlertCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

/** "12 / 60" under a text field; turns red past the limit. */
export function CharCount({ value, max }: { value?: string | null; max: number }) {
  const length = value?.length ?? 0;
  return (
    <span
      dir="ltr"
      className={cn(
        "text-xs tabular-nums",
        length > max ? "font-medium text-destructive" : "text-muted-foreground",
      )}
    >
      {length} / {max}
    </span>
  );
}

interface SectionCardProps {
  title: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
}

/** The white card every editor section sits in. */
export function SectionCard({ title, description, actions, children }: SectionCardProps) {
  return (
    <section className="space-y-5 rounded-2xl border bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-xl font-bold">{title}</h2>
          {description && <p className="text-sm text-muted-foreground">{description}</p>}
        </div>
        {actions}
      </div>
      {children}
    </section>
  );
}

/** What is still missing in this section, straight from readiness_errors. */
export function SectionIssues({ messages }: { messages: string[] }) {
  const t = useTranslations("consultantPrograms.editor");
  if (messages.length === 0) return null;

  return (
    <div className="space-y-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
      <p className="flex items-center gap-2 font-semibold">
        <AlertCircle className="h-4 w-4 shrink-0" />
        {t("sectionIssuesTitle")}
      </p>
      <ul className="list-disc space-y-1 ps-6">
        {messages.map((message) => (
          <li key={message}>{message}</li>
        ))}
      </ul>
    </div>
  );
}

/** Shown on top of a section the current program status doesn't allow editing. */
export function ReadOnlyNote() {
  const t = useTranslations("consultantPrograms.editor");
  return (
    <p className="rounded-xl border bg-muted/40 p-3 text-sm text-muted-foreground">
      {t("readOnlySection")}
    </p>
  );
}
