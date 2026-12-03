"use client";

import { useLocale, useTranslations } from "next-intl";

import type { AxiosError } from "axios";
import { SearchX } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { classifyApiError } from "@/lib/classifyApiError";
import { ErrorState } from "@/shared/ui/components/states/ErrorState";
import { useConsultantProgramDetail } from "../hooks/useConsultantProgramDetail";
import { BackToProgramsLink } from "./components/BackToProgramsLink";
import { ConsultantProgramFormSkeleton } from "./components/ConsultantProgramFormSkeleton";
import { ConsultantProgramStatusBadge } from "./components/ConsultantProgramStatusBadge";
import { ConsultantProgramEditor } from "./editor/ConsultantProgramEditor";

interface ConsultantEditProgramPageProps {
  programId: number;
}

export function ConsultantEditProgramPage({ programId }: ConsultantEditProgramPageProps) {
  const t = useTranslations("consultantPrograms.edit");
  const tApi = useTranslations("apiErrors");
  const locale = useLocale();
  const { data, isLoading, isError, error, refetch } = useConsultantProgramDetail(programId);
  const program = data?.data;

  if (isLoading) {
    return <ConsultantProgramFormSkeleton />;
  }

  // 404, or 403 (another specialist's program — shown as missing so we don't reveal it exists):
  // nothing failed, so a calm empty state instead of a red error with a pointless retry.
  const status = (error as AxiosError | null)?.response?.status;
  if (isError && (status === 404 || status === 403)) {
    return (
      // The box's own button is the way back here, so no second back link above it.
      <div className="mx-auto w-full max-w-5xl p-4 sm:p-6">
        <div className="mx-auto mt-8 max-w-md rounded-2xl border border-gray-100 bg-white px-6 py-12 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-gray-100">
            <SearchX className="h-8 w-8 text-gray-400" />
          </div>
          <h2 className="text-lg font-semibold text-gray-800">{t("notFoundTitle")}</h2>
          <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">{t("notFoundDesc")}</p>
          <Button asChild className="mt-6">
            <Link href="/profile/programs">{t("backToList")}</Link>
          </Button>
        </div>
      </div>
    );
  }

  if (isError || !program) {
    const { title, message } = isError
      ? classifyApiError(error)
      : { title: tApi("genericTitle"), message: t("loadError") };

    // Same back link, in the same place, as the loaded page.
    return (
      <div className="mx-auto w-full max-w-5xl space-y-4 p-4 sm:p-6">
        <BackToProgramsLink />
        <ErrorState
          title={title}
          description={message}
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  const programTitle = locale === "en" && program.title_en ? program.title_en : program.title_ar;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5 p-4 sm:p-6">
      <div className="min-w-0 space-y-1">
        <BackToProgramsLink />
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold">{programTitle}</h1>
          <ConsultantProgramStatusBadge status={program.status} />
        </div>
      </div>

      {/* key: a different program must not inherit the previous one's form state. */}
      <ConsultantProgramEditor key={program.id} program={program} />
    </div>
  );
}
