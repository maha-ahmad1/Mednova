"use client";

import { useCallback } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { ConsultantProgram, ReadinessError } from "../../types/consultant-program";
import { isKnownReadinessCode } from "../../utils/readiness";

/** Turns a readiness error into a sentence, naming the video when the error is about one. */
export function useReadinessMessage(program: ConsultantProgram) {
  const t = useTranslations("consultantPrograms.readiness");
  const tEditor = useTranslations("consultantPrograms.editor");
  const locale = useLocale();

  return useCallback(
    (error: ReadinessError) => {
      const message = isKnownReadinessCode(error.code)
        ? t(error.code)
        : error.message || t("unknown");

      if (!error.video_id) return message;

      const video = program.videos.find((item) => item.id === error.video_id);
      const title = video
        ? (locale === "en" && video.title_en ? video.title_en : video.title_ar) || `#${video.order}`
        : `#${error.video_id}`;

      return tEditor("videoIssue", { title, message });
    },
    [t, tEditor, locale, program.videos],
  );
}
