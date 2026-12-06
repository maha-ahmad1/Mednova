"use client";

import { useTranslations } from "next-intl";

import { BackToProgramsLink } from "./components/BackToProgramsLink";
import { ProgramChecklist } from "./editor/ProgramChecklist";
import { BasicsSection } from "./editor/sections/BasicsSection";

const NOT_STARTED = {
  basics: "todo",
  cover_price: "todo",
  videos: "todo",
  review: "todo",
} as const;

/**
 * New program = the same editor, but only "Basic info" exists until the first save.
 * Creating the draft needs the Arabic title only; then the editor opens on "Cover & price".
 */
export function ConsultantCreateProgramPage() {
  const t = useTranslations("consultantPrograms.create");

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5 p-4 sm:p-6">
      <div className="min-w-0 space-y-1">
        <BackToProgramsLink />
        <h1 className="text-2xl font-bold">{t("title")}</h1>
        <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
      </div>

      <div className="grid gap-5 lg:grid-cols-[280px_minmax(0,1fr)] lg:items-start">
        <ProgramChecklist
          active="basics"
          onSelect={() => {}}
          states={NOT_STARTED}
          issueCounts={{}}
          showSubmit={false}
          canSubmit={false}
          isResubmit={false}
          isSubmitting={false}
          isUploading={false}
          onSubmit={() => {}}
          disabledSections={["cover_price", "videos", "review"]}
        />
        <div className="min-w-0">
          <BasicsSection />
        </div>
      </div>
    </div>
  );
}
