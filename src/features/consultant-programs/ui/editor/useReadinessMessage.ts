"use client";

import { useCallback } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { ConsultantProgram, ReadinessError } from "../../types/consultant-program";
import { VIDEOS_MIN, isKnownReadinessCode } from "../../utils/readiness";

/** Turns a readiness error into a sentence, naming the video when the error is about one. */
export function useReadinessMessage(program: ConsultantProgram) {
  const t = useTranslations("consultantPrograms.readiness");
  const tEditor = useTranslations("consultantPrograms.editor");
  const locale = useLocale();

  return useCallback(
    (error: ReadinessError) => {
      // "Add at least 3 videos" reads as "add 3 more" when some exist: say how many are missing.
      const missingVideos = VIDEOS_MIN - program.videos.length;
      const message =
        error.code === "videos_min" && program.videos.length > 0 && missingVideos > 0
          ? t("videos_min_more", { count: missingVideos, min: VIDEOS_MIN })
          : isKnownReadinessCode(error.code)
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
