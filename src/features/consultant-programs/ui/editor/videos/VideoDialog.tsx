"use client";

import { useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { zodResolver } from "@hookform/resolvers/zod";
import { ChevronDown, Loader2, X } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import {
  TEXT_LIMITS,
  createConsultantVideoEditSchema,
  createConsultantVideoSchema,
  type ConsultantVideoFormValues,
} from "../../../types/consultant-program-form";
import type { ConsultantProgramVideo } from "../../../types/consultant-program";
import { isAllowedVideoSize, isAllowedVideoType } from "../../../utils/upload-rules";
import { CharCount } from "../EditorParts";
import { VideoFilePicker } from "./VideoFilePicker";

export interface VideoDialogValues {
  title_ar: string;
  title_en?: string;
  description_ar?: string;
  description_en?: string;
  is_program_intro: boolean;
  is_free: boolean;
  video?: File;
}

interface VideoDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** undefined = add a new video. */
  video?: ConsultantProgramVideo;
  /** Order the new video gets (end of the list). Ignored when editing. */
  nextOrder: number;
  /** Title of another video that is already the intro / the free one (one of each allowed). */
  introTakenBy?: string | null;
  freeTakenBy?: string | null;
  /** The current holder can be unmarked automatically (it's still editable). */
  introSwappable?: boolean;
  freeSwappable?: boolean;
  isSaving: boolean;
  onSubmit: (values: VideoDialogValues) => Promise<void> | void;
}

export function VideoDialog({
  open,
  onOpenChange,
  video,
  nextOrder,
  introTakenBy,
  freeTakenBy,
  introSwappable = false,
  freeSwappable = false,
  isSaving,
  onSubmit,
}: VideoDialogProps) {
  const t = useTranslations("consultantPrograms.video");
  const tEditor = useTranslations("consultantPrograms.editor");
  const tv = useTranslations("consultantPrograms.validation");
  const isEdit = Boolean(video);
  // The dialog renders in a portal outside the page's RTL wrapper, so set the direction here.
  const dir = useLocale() === "ar" ? "rtl" : "ltr";
  // Arabic-content fields: RTL in Arabic; "auto" in English so the English placeholder reads
  // left-to-right while typed Arabic still flows right-to-left.
  const arabicFieldDir = dir === "rtl" ? "rtl" : "auto";

  const schema = useMemo(
    () =>
      isEdit
        ? // Replacing the file is optional when editing — but a picked file is still checked.
          createConsultantVideoEditSchema(tv).extend({
            video: z
              .custom<File | undefined>()
              .refine((file) => !(file instanceof File) || isAllowedVideoType(file), tv("videoType"))
              .refine((file) => !(file instanceof File) || isAllowedVideoSize(file), tv("videoSize")),
          })
        : createConsultantVideoSchema(tv),
    [isEdit, tv],
  );

  const defaults = (): ConsultantVideoFormValues => ({
    title_ar: video?.title_ar ?? "",
    title_en: video?.title_en ?? "",
    description_ar: video?.description_ar ?? "",
    description_en: video?.description_en ?? "",
    // Order is managed from the list (↑↓), never typed in here.
    order: video?.order ?? nextOrder,
    is_program_intro: video?.is_program_intro ?? false,
    is_free: video?.is_free ?? false,
    video: undefined,
  });

  const form = useForm<ConsultantVideoFormValues>({
    resolver: zodResolver(schema as unknown as ReturnType<typeof createConsultantVideoSchema>),
    defaultValues: defaults(),
  });

  const [showEnglish, setShowEnglish] = useState(Boolean(video?.title_en || video?.description_en));

  // Fresh values every time the dialog opens (add after edit, or another video).
  useEffect(() => {
    if (open) {
      form.reset(defaults());
      setShowEnglish(Boolean(video?.title_en || video?.description_en));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, video?.id]);

  const isIntro = useWatch({ control: form.control, name: "is_program_intro" });
  const isFree = useWatch({ control: form.control, name: "is_free" });
  const titleAr = useWatch({ control: form.control, name: "title_ar" });
  const titleEn = useWatch({ control: form.control, name: "title_en" });
  const descAr = useWatch({ control: form.control, name: "description_ar" });
  const descEn = useWatch({ control: form.control, name: "description_en" });

  // Backend rules: exactly one intro, at most one free video besides the intro,
  // and the intro is never "free" (it's public anyway).
  // When another video holds the flag: if it's still editable the flag simply moves here
  // (the section unmarks it on save); otherwise (e.g. approved, or still uploading) it's locked.
  const introTaken = Boolean(introTakenBy) && !video?.is_program_intro;
  const freeTaken = Boolean(freeTakenBy) && !video?.is_free;
  const introLocked = introTaken && !introSwappable;
  const freeLocked = (freeTaken && !freeSwappable) || Boolean(isIntro);

  const submit = form.handleSubmit(
    async (values) => {
      if (isSaving) return;
      await onSubmit({
        title_ar: values.title_ar,
        title_en: values.title_en,
        description_ar: values.description_ar,
        description_en: values.description_en,
        is_program_intro: values.is_program_intro,
        is_free: values.is_program_intro ? false : values.is_free,
        video: values.video instanceof File ? values.video : undefined,
      });
    },
    (errors) => {
      if (errors.title_en || errors.description_en) setShowEnglish(true);
    },
  );

  return (
    <Dialog open={open} onOpenChange={(next) => !isSaving && onOpenChange(next)}>
      {/* Own close button: the built-in one is pinned to the right and collides with the RTL title. */}
      <DialogContent dir={dir} showCloseButton={false} className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={() => !isSaving && onOpenChange(false)}
          aria-label={t("cancel")}
          className="absolute end-3 top-3 text-muted-foreground"
        >
          <X className="h-4 w-4" />
        </Button>
        <DialogHeader className="pe-8 text-start sm:text-start">
          <DialogTitle>{isEdit ? t("editTitle") : t("addTitle")}</DialogTitle>
          <DialogDescription>{isEdit ? t("editDesc") : t("addDesc")}</DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={submit} className="space-y-4">
            <FormField
              control={form.control}
              name="video"
              render={({ field }) => (
                <FormItem className="min-w-0">
                  <FormLabel className="data-[error=true]:text-foreground">
                    {isEdit ? t("replaceFile") : t("upload")}
                  </FormLabel>
                  <FormControl>
                    <VideoFilePicker
                      name={field.name}
                      value={field.value as File | undefined}
                      hasExistingFile={isEdit}
                      onFileChange={(file) => {
                        field.onChange(file);
                        // Check type/size right away, before the user hits save.
                        void form.trigger("video");
                      }}
                    />
                  </FormControl>
                  <FormDescription>{t("uploadHint")}</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="title_ar"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="data-[error=true]:text-foreground">{t("titleAr")}</FormLabel>
                  <FormControl>
                    <Input placeholder={t("titlePlaceholder")} dir={arabicFieldDir} {...field} />
                  </FormControl>
                  <div className="flex items-start justify-between gap-3">
                    <FormMessage />
                    <span className="ms-auto">
                      <CharCount value={titleAr} max={TEXT_LIMITS.videoTitle} />
                    </span>
                  </div>
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description_ar"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="data-[error=true]:text-foreground">{t("descAr")}</FormLabel>
                  <FormControl>
                    <Textarea
                      rows={3}
                      placeholder={t("descPlaceholder")}
                      dir={arabicFieldDir}
                      {...field}
                      value={field.value ?? ""}
                    />
                  </FormControl>
                  <div className="flex items-start justify-between gap-3">
                    <FormMessage />
                    <span className="ms-auto">
                      <CharCount value={descAr} max={TEXT_LIMITS.videoDescription} />
                    </span>
                  </div>
                </FormItem>
              )}
            />

            <div className="rounded-xl border border-dashed bg-muted/30">
              <button
                type="button"
                onClick={() => setShowEnglish((prev) => !prev)}
                aria-expanded={showEnglish}
                className="flex w-full items-center justify-between gap-3 p-3 text-start text-sm font-semibold"
              >
                {tEditor("englishToggle")}
                <ChevronDown className={cn("h-4 w-4 transition-transform", showEnglish && "rotate-180")} />
              </button>
              {showEnglish && (
                <div className="space-y-4 border-t p-3">
                  <FormField
                    control={form.control}
                    name="title_en"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="data-[error=true]:text-foreground">{t("titleEn")}</FormLabel>
                        <FormControl>
                          <Input placeholder="Video title" dir="ltr" {...field} value={field.value ?? ""} />
                        </FormControl>
                        <div className="flex items-start justify-between gap-3">
                          <FormMessage />
                          <span className="ms-auto">
                            <CharCount value={titleEn} max={TEXT_LIMITS.videoTitle} />
                          </span>
                        </div>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="description_en"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="data-[error=true]:text-foreground">{t("descEn")}</FormLabel>
                        <FormControl>
                          <Textarea rows={3} dir="ltr" {...field} value={field.value ?? ""} />
                        </FormControl>
                        <div className="flex items-start justify-between gap-3">
                          <FormMessage />
                          <span className="ms-auto">
                            <CharCount value={descEn} max={TEXT_LIMITS.videoDescription} />
                          </span>
                        </div>
                      </FormItem>
                    )}
                  />
                </div>
              )}
            </div>

            <div className="space-y-3 rounded-xl border p-3">
              <FormField
                control={form.control}
                name="is_program_intro"
                render={({ field }) => (
                  <FormItem className="flex items-start gap-3 space-y-0">
                    <FormControl>
                      <Checkbox
                        checked={Boolean(field.value)}
                        disabled={introLocked}
                        onCheckedChange={(checked) => {
                          field.onChange(Boolean(checked));
                          if (checked) form.setValue("is_free", false);
                        }}
                      />
                    </FormControl>
                    <div className="space-y-0.5">
                      <FormLabel className="font-semibold">{t("isIntro")}</FormLabel>
                      <p
                        className={cn(
                          "text-xs",
                          introLocked || (introTaken && isIntro) ? "text-amber-700" : "text-muted-foreground",
                        )}
                      >
                        {introLocked
                          ? t("introTakenBy", { title: introTakenBy ?? "" })
                          : introTaken && isIntro
                            ? t("introWillReplace", { title: introTakenBy ?? "" })
                            : t("introHint")}
                      </p>
                    </div>
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="is_free"
                render={({ field }) => (
                  <FormItem className="flex items-start gap-3 space-y-0">
                    <FormControl>
                      <Checkbox
                        checked={Boolean(field.value)}
                        disabled={freeLocked}
                        onCheckedChange={(checked) => field.onChange(Boolean(checked))}
                      />
                    </FormControl>
                    <div className="space-y-0.5">
                      <FormLabel className="font-semibold">{t("isFreePreview")}</FormLabel>
                      <p
                        className={cn(
                          "text-xs",
                          (freeLocked && !isIntro) || (freeTaken && isFree) ? "text-amber-700" : "text-muted-foreground",
                        )}
                      >
                        {isIntro
                          ? t("introIsPublic")
                          : freeLocked
                            ? t("freeTakenBy", { title: freeTakenBy ?? "" })
                            : freeTaken && isFree
                              ? t("freeWillReplace", { title: freeTakenBy ?? "" })
                              : t("freeHint")}
                      </p>
                    </div>
                  </FormItem>
                )}
              />
            </div>

            <DialogFooter className="gap-2 sm:justify-start">
              <Button type="submit" className="min-w-32" disabled={isSaving}>
                {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
                {isEdit ? t("saveEdit") : t("uploadAndSave")}
              </Button>
              <Button type="button" variant="outline" disabled={isSaving} onClick={() => onOpenChange(false)}>
                {t("cancel")}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
