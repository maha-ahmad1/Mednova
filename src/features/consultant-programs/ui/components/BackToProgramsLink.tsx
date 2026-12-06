"use client";

import { useTranslations } from "next-intl";
import { ChevronRight } from "lucide-react";
import { Link } from "@/i18n/navigation";

/**
 * The one "back to my programs" control on the create / edit / error pages.
 * The chevron sits before the label and points back toward the start of the line:
 * right in Arabic, left in English.
 */
export function BackToProgramsLink() {
  const t = useTranslations("consultantPrograms.edit");

  return (
    <Link
      href="/profile/programs"
      className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
    >
      <ChevronRight className="h-4 w-4 ltr:rotate-180" />
      {t("backToList")}
    </Link>
  );
}
