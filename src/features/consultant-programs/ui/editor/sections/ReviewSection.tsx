"use client";

import { AlertCircle, CheckCircle2, Loader2, Send } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import type { ConsultantProgram, ReadinessSection } from "../../../types/consultant-program";
import {
  CONTENT_SECTIONS,
  isEditableStatus,
  type EditorSection,
} from "../../../utils/readiness";
import { SectionCard } from "../EditorParts";

interface ReviewSectionProps {
  program: ConsultantProgram;
  /** Readiness messages per content section (already translated). */
  messagesBySection: Record<ReadinessSection, string[]>;
  onGoTo: (section: EditorSection) => void;
  onSubmit: () => void;
  isSubmitting: boolean;
  isUploading: boolean;
}

export function ReviewSection({
  program,
  messagesBySection,
  onGoTo,
  onSubmit,
  isSubmitting,
  isUploading,
}: ReviewSectionProps) {
  const t = useTranslations("consultantPrograms.editor");
  const editable = isEditableStatus(program.status);
  const isReady = CONTENT_SECTIONS.every((section) => messagesBySection[section].length === 0);
  const readinessUnknown = program.readiness_errors === undefined;

  if (!editable) {
    return (
      <SectionCard title={t("sections.review.title")}>
        <p className="text-sm text-muted-foreground">{t("reviewLocked")}</p>
      </SectionCard>
    );
  }

  return (
    <SectionCard title={t("reviewTitle")} description={t("reviewDesc")}>
      <ul className="space-y-2">
        {CONTENT_SECTIONS.map((section) => {
          const messages = messagesBySection[section];
          const ok = messages.length === 0;
          return (
            <li
              key={section}
              className={
                ok
                  ? "flex items-start justify-between gap-3 rounded-xl bg-muted/40 p-4"
                  : "flex items-start justify-between gap-3 rounded-xl bg-amber-50 p-4"
              }
            >
              <div className="flex min-w-0 items-start gap-3">
                {ok ? (
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                ) : (
                  <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                )}
                <div className="min-w-0 space-y-1">
                  <p className="font-semibold">{t(`sections.${section}.title`)}</p>
                  {ok ? (
                    <p className="text-sm text-muted-foreground">{t("sectionComplete")}</p>
                  ) : (
                    <ul className="list-disc space-y-0.5 ps-5 text-sm text-amber-900">
                      {messages.map((message) => (
                        <li key={message}>{message}</li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
              {!ok && (
                <Button
                  type="button"
                  variant="link"
                  className="h-auto shrink-0 p-0"
                  onClick={() => onGoTo(section)}
                >
                  {t("reviewGoTo")}
                </Button>
              )}
            </li>
          );
        })}
      </ul>

      {readinessUnknown && (
        <p className="text-xs text-muted-foreground">{t("readinessUnknown")}</p>
      )}

      <div className="flex flex-col items-stretch gap-3 border-t pt-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground">
          {!isReady
            ? t("submitHintIncomplete")
            : program.status === "rejected"
              ? t("reviewRejectedDesc")
              : t("reviewReadyDesc")}
        </p>
        {/* On desktop the sidebar's submit button is always on screen, so a second one here
            only competes with it. On mobile the sidebar sits far above, so keep this one. */}
        <Button
          type="button"
          className="min-w-40 lg:hidden"
          disabled={!program.can.submit || isSubmitting || isUploading}
          onClick={onSubmit}
        >
          {isSubmitting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Send className="h-4 w-4 rtl:-scale-x-100" />
          )}
          {isSubmitting
            ? t("submitting")
            : program.status === "rejected"
              ? t("resubmit")
              : t("submit")}
        </Button>
      </div>
    </SectionCard>
  );
}
