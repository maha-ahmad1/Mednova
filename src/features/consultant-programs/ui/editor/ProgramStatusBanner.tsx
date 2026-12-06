"use client";

import { AlertTriangle, Archive, CheckCircle2, Clock, type LucideIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ConsultantProgram, ProgramStatus } from "../../types/consultant-program";

const tones: Partial<Record<ProgramStatus, { icon: LucideIcon; box: string; icon_: string }>> = {
  pending: { icon: Clock, box: "border-sky-200 bg-sky-50", icon_: "text-sky-600" },
  rejected: { icon: AlertTriangle, box: "border-amber-200 bg-amber-50", icon_: "text-amber-600" },
  approved: { icon: CheckCircle2, box: "border-emerald-200 bg-emerald-50", icon_: "text-emerald-600" },
  archived: { icon: Archive, box: "border-slate-200 bg-slate-100", icon_: "text-slate-500" },
};

interface ProgramStatusBannerProps {
  program: ConsultantProgram;
  /**
   * Rejected only: where the fix is, when we know it (a rejected video or an incomplete
   * section). The admin's note is free text, so otherwise there's nowhere to point and
   * no button is shown.
   */
  action?: { label: string; onClick: () => void };
}

// A draft needs no banner — the checklist already says what's left.
export function ProgramStatusBanner({ program, action }: ProgramStatusBannerProps) {
  const t = useTranslations("consultantPrograms.editor.banner");
  const tone = tones[program.status];
  if (!tone) return null;

  const Icon = tone.icon;
  const status = program.status as Exclude<ProgramStatus, "draft">;

  return (
    <div
      role="status"
      className={cn(
        "flex flex-col gap-4 rounded-2xl border p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5",
        tone.box,
      )}
    >
      <div className="flex items-start gap-3">
        <Icon className={cn("mt-0.5 h-6 w-6 shrink-0", tone.icon_)} />
        <div className="space-y-1">
          <p className="text-base font-bold">{t(`${status}.title`)}</p>
          <p className="text-sm text-muted-foreground">{t(`${status}.desc`)}</p>
          {status === "rejected" && program.rejection_reason && (
            <p className="mt-2 rounded-lg bg-white p-3 text-sm">
              <span className="font-semibold">{t("rejected.reasonLabel")}</span>{" "}
              {program.rejection_reason}
            </p>
          )}
        </div>
      </div>

      {status === "rejected" && action && (
        <Button type="button" className="w-auto shrink-0" onClick={action.onClick}>
          {action.label}
        </Button>
      )}
    </div>
  );
}
