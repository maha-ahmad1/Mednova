"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Plus } from "lucide-react";
import { useFieldArray, useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { Progress } from "@/components/ui/progress";
import { useDeleteConsultantProgramVideo } from "../../../hooks/useDeleteConsultantProgramVideo";
import { useUpdateConsultantProgramVideo } from "../../../hooks/useUpdateConsultantProgramVideo";
import {
  createDefaultConsultantVideo,
  createNewConsultantVideosSchema,
  type NewConsultantVideosFormValues,
} from "../../../types/consultant-program-form";
import type {
  ConsultantProgram,
  ConsultantProgramVideoPayload,
} from "../../../types/consultant-program";
import { formatDuration } from "../../../utils/readiness";
import { ConsultantVideoFormSection } from "../../components/ConsultantVideoFormSection";
import { ConsultantVideoItemCard } from "../../components/ConsultantVideoItemCard";
import { SectionCard, SectionIssues } from "../EditorParts";

export const VIDEOS_MIN = 3;
export const VIDEOS_MAX = 10;

export interface VideoUploadState {
  addVideo: (tempId: string, payload: ConsultantProgramVideoPayload) => Promise<unknown>;
  progressByTempId: Record<string, number>;
  isUploading: boolean;
}

interface VideosSectionProps {
  program: ConsultantProgram;
  /** Messages not tied to one video (videos_min, intro_missing...). */
  issueMessages: string[];
  /** Messages tied to a video, shown on that video's card. */
  issuesByVideoId: Record<number, string[]>;
  upload: VideoUploadState;
}

export function VideosSection({ program, issueMessages, issuesByVideoId, upload }: VideosSectionProps) {
  const t = useTranslations("consultantPrograms.editor");
  const tf = useTranslations("consultantPrograms.form");
  const tv = useTranslations("consultantPrograms.validation");
  const newVideosSchema = useMemo(() => createNewConsultantVideosSchema(tv), [tv]);
  const { deleteVideo, isLoading: isDeletingVideo } = useDeleteConsultantProgramVideo(program.id);
  const { updateVideo, isLoading: isUpdatingVideo } = useUpdateConsultantProgramVideo(program.id);
  const { addVideo, progressByTempId, isUploading } = upload;
  const [isAddFormOpen, setIsAddFormOpen] = useState(false);

  const sortedVideos = useMemo(
    () => [...program.videos].sort((a, b) => a.order - b.order),
    [program.videos],
  );
  const canAddMore = program.can.add_video && program.videos.length < VIDEOS_MAX;

  const totalSeconds =
    program.total_duration_seconds ??
    program.videos.reduce((sum, video) => sum + (video.duration_seconds ?? 0), 0);

  const addVideoForm = useForm<NewConsultantVideosFormValues>({
    resolver: zodResolver(newVideosSchema),
    defaultValues: { videos: [createDefaultConsultantVideo(program.videos.length + 1)] },
  });
  const addVideoFieldArray = useFieldArray({ control: addVideoForm.control, name: "videos" });

  const openAddForm = () => {
    addVideoForm.reset({ videos: [createDefaultConsultantVideo(program.videos.length + 1)] });
    setIsAddFormOpen(true);
  };

  const submitAddVideos = addVideoForm.handleSubmit(async (values) => {
    if (isUploading) return;
    try {
      for (const video of values.videos) {
        const tempId = `${Date.now()}-${Math.random()}`;
        await addVideo(tempId, {
          title_ar: video.title_ar,
          title_en: video.title_en,
          description_ar: video.description_ar,
          description_en: video.description_en,
          order: video.order,
          is_program_intro: video.is_program_intro,
          is_free: video.is_free,
          video: video.video as File,
        });
      }
      setIsAddFormOpen(false);
    } catch {
      // The hook already showed the error; keep the form so nothing has to be re-entered.
    }
  });

  return (
    <SectionCard
      title={t("sections.videos.title")}
      description={t("videosRules", { min: VIDEOS_MIN, max: VIDEOS_MAX })}
      actions={
        canAddMore && !isAddFormOpen ? (
          <Button type="button" onClick={openAddForm}>
            <Plus className="h-4 w-4" />
            {tf("addVideo")}
          </Button>
        ) : undefined
      }
    >
      <p className="text-sm text-muted-foreground">
        {t("videosCount", { count: program.videos.length, max: VIDEOS_MAX })}
        {totalSeconds > 0 && (
          <>
            {" · "}
            {t("totalDuration")} <span dir="ltr">{formatDuration(totalSeconds)}</span>
          </>
        )}
      </p>

      <SectionIssues messages={issueMessages} />

      <div className="space-y-3">
        {sortedVideos.length === 0 ? (
          <div className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
            {tf("noVideos")}
          </div>
        ) : (
          sortedVideos.map((video) => (
            <ConsultantVideoItemCard
              key={video.id}
              video={video}
              programStatus={program.status}
              issues={issuesByVideoId[video.id]}
              isDeleting={isDeletingVideo}
              isUpdating={isUpdatingVideo}
              onDelete={async (videoId) => {
                await deleteVideo(videoId);
              }}
              onUpdate={async (videoId, values) => {
                await updateVideo({ videoId, payload: values });
              }}
            />
          ))
        )}
      </div>

      {isAddFormOpen && (
        <Form {...addVideoForm}>
          <form onSubmit={submitAddVideos} className="space-y-4 rounded-xl border bg-muted/20 p-4">
            <h3 className="font-semibold">{tf("addNew")}</h3>
            {addVideoFieldArray.fields.map((field, index) => (
              <ConsultantVideoFormSection
                key={field.id}
                index={index}
                form={addVideoForm}
                basePath={`videos.${index}` as const}
                canRemove={addVideoFieldArray.fields.length > 1}
                onRemove={() => addVideoFieldArray.remove(index)}
              />
            ))}

            {Object.entries(progressByTempId).map(([tempId, percent]) => (
              <div key={tempId} className="space-y-1">
                <p className="text-xs text-muted-foreground">{tf("uploading", { percent })}</p>
                <Progress value={percent} />
              </div>
            ))}

            <div className="flex flex-wrap justify-end gap-2">
              <Button type="submit" className="min-w-28" disabled={isUploading}>
                {isUploading && <Loader2 className="h-4 w-4 animate-spin" />}
                {isUploading ? tf("uploadingShort") : tf("saveVideo")}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsAddFormOpen(false)}
                disabled={isUploading}
              >
                {tf("cancel")}
              </Button>
            </div>
          </form>
        </Form>
      )}

      {program.can.add_video && !canAddMore && (
        <p className="text-sm text-muted-foreground">{t("videosMaxReached", { max: VIDEOS_MAX })}</p>
      )}
    </SectionCard>
  );
}
