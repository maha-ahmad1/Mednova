"use client";

import { AlertCircle, CheckCircle2, Circle, CircleDot, Loader2, Send } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import {
  EDITOR_SECTIONS,
  type EditorSection,
  type SectionState,
} from "../../utils/readiness";

interface ProgramChecklistProps {
  active: EditorSection;
  onSelect: (section: EditorSection) => void;
  states: Record<EditorSection, SectionState>;
  issueCounts: Partial<Record<EditorSection, number>>;
  /** Submit button shown only while the program can still be sent (draft/rejected). */
  showSubmit: boolean;
  canSubmit: boolean;
  isResubmit: boolean;
  isSubmitting: boolean;
  isUploading: boolean;
  onSubmit: () => void;
  /** Sections that can't be opened yet (create page: everything after the basics). */
  disabledSections?: EditorSection[];
}

const stateIcon = (state: SectionState, isActive: boolean) => {
  if (state === "done") return <CheckCircle2 className="h-5 w-5 text-emerald-600" />;
  if (state === "warning") return <AlertCircle className="h-5 w-5 text-amber-600" />;
  if (isActive) return <CircleDot className="h-5 w-5 text-primary" />;
  return <Circle className="h-5 w-5 text-muted-foreground/60" />;
};

export function ProgramChecklist({
  active,
  onSelect,
  states,
  issueCounts,
  showSubmit,
  canSubmit,
  isResubmit,
  isSubmitting,
  isUploading,
  onSubmit,
  disabledSections = [],
}: ProgramChecklistProps) {
  const t = useTranslations("consultantPrograms.editor");
  const doneCount = EDITOR_SECTIONS.filter((section) => states[section] === "done").length;

  const hint = isUploading
    ? t("submitHintUploading")
    : canSubmit
      ? isResubmit
        ? t("submitHintRejected")
        : t("submitHintReady")
      : t("submitHintIncomplete");

  return (
    <aside className="space-y-4 rounded-2xl border bg-white p-4 lg:sticky lg:top-24">
      <div className="space-y-2">
        <h2 className="text-base font-bold">{t("checklistTitle")}</h2>
        <p className="text-xs text-muted-foreground">
          {t("progress", { done: doneCount, total: EDITOR_SECTIONS.length })}
        </p>
        <Progress value={(doneCount / EDITOR_SECTIONS.length) * 100} className="h-1.5" />
      </div>

      <nav aria-label={t("checklistTitle")}>
        <ol className="space-y-1">
          {EDITOR_SECTIONS.map((section, index) => {
            const isActive = section === active;
            const isDisabled = disabledSections.includes(section);
            const issues = issueCounts[section] ?? 0;
            return (
              <li key={section}>
                <button
                  type="button"
                  onClick={() => onSelect(section)}
                  disabled={isDisabled}
                  aria-current={isActive ? "step" : undefined}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-start transition-colors",
                    isActive ? "bg-primary/10" : "hover:bg-primary/10",
                    isDisabled && "cursor-not-allowed opacity-50 hover:bg-transparent",
                  )}
                >
                  {stateIcon(states[section], isActive)}
                  <span className="min-w-0 flex-1">
                    <span className={cn("block text-sm", isActive ? "font-bold" : "font-semibold")}>
                      {index + 1}. {t(`sections.${section}.title`)}
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      {isDisabled
                        ? t("saveBasicsFirst")
                        : issues > 0 && section !== "review"
                          ? t("issues", { count: issues })
                          : t(`sections.${section}.hint`)}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      {showSubmit && (
        <div className="space-y-2 border-t pt-4">
          <Button
            type="button"
            className="w-full"
            disabled={!canSubmit || isSubmitting || isUploading}
            onClick={onSubmit}
          >
            {isSubmitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4 rtl:-scale-x-100" />
            )}
            {isSubmitting ? t("submitting") : isResubmit ? t("resubmit") : t("submit")}
          </Button>
          <p className="text-center text-xs text-muted-foreground">{hint}</p>
        </div>
      )}
    </aside>
  );
}
