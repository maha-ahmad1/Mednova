"use client";

import { useLocale, useTranslations } from "next-intl";

import { ArrowLeft, ChevronLeft } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { classifyApiError } from "@/lib/classifyApiError";
import { ErrorState } from "@/shared/ui/components/states/ErrorState";
import { useConsultantProgramDetail } from "../hooks/useConsultantProgramDetail";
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

  if (isError || !program) {
    const { title, message } = isError
      ? classifyApiError(error)
      : { title: tApi("genericTitle"), message: t("loadError") };

    return (
      <div className="mx-auto w-full max-w-5xl space-y-3 p-4 sm:p-6">
        <ErrorState
          title={title}
          description={message}
          onRetry={() => refetch()}
        />
        <Card>
          <CardContent className="space-y-3 pt-6 text-center">
            <Button asChild variant="outline">
              <Link href="/profile/programs">{t("backToList")}</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const programTitle = locale === "en" && program.title_en ? program.title_en : program.title_ar;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5 p-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <Link
            href="/profile/programs"
            className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
          >
            {t("backToList")}
            <ChevronLeft className="h-4 w-4 ltr:rotate-180" />
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold">{programTitle}</h1>
            <ConsultantProgramStatusBadge status={program.status} label={program.status_label} />
          </div>
        </div>
        <Button asChild variant="outline" className="gap-2">
          <Link href="/profile/programs">
            <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
            {t("back")}
          </Link>
        </Button>
      </div>

      {/* key: a different program must not inherit the previous one's form state. */}
      <ConsultantProgramEditor key={program.id} program={program} />
    </div>
  );
}
