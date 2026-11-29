import { z } from "zod";
import {
  isAllowedCoverSize,
  isAllowedCoverType,
  isAllowedVideoSize,
  isAllowedVideoType,
} from "../utils/upload-rules";

/** Translator scoped to `consultantPrograms.validation` (`useTranslations("consultantPrograms.validation")`). */
export type ValidationTranslator = (key: string) => string;

// Only title_ar is required to save (create or update) — the program is a draft until it is
// submitted for review, and the backend checks completeness (cover included) at submit time.
export const PRICE_MIN = 1;
export const PRICE_MAX = 9999;

/**
 * Text limits. The backend accepts 255 for titles, but the UI keeps program titles to 60 so
 * they fit on course cards and mobile search (Udemy's standard). Video titles follow
 * YouTube (100). Descriptions use the backend limits from the API contract.
 */
export const TEXT_LIMITS = {
  programTitle: 60,
  programDescription: 5000,
  programLearn: 2000,
  videoTitle: 100,
  videoDescription: 1000,
} as const;

interface ProgramSchemaOptions {
  /** Saved titles: a legacy title longer than the UI limit can still be saved unchanged. */
  originalTitleAr?: string | null;
  originalTitleEn?: string | null;
}

const withinLimit = (max: number, original?: string | null) => (value?: string) =>
  !value || value.length <= max || value === (original ?? "").trim();

const limitedText = (max: number, message: string, original?: string | null) =>
  z.string().trim().optional().refine(withinLimit(max, original), message);

export const createConsultantProgramSchema = (
  t: ValidationTranslator,
  { originalTitleAr, originalTitleEn }: ProgramSchemaOptions = {},
) =>
  z.object({
    title_ar: z
      .string()
      .trim()
      .min(1, t("programTitleAr"))
      .refine(withinLimit(TEXT_LIMITS.programTitle, originalTitleAr), t("programTitleMax")),
    title_en: limitedText(TEXT_LIMITS.programTitle, t("programTitleMax"), originalTitleEn),
    description_ar: limitedText(TEXT_LIMITS.programDescription, t("programDescMax")),
    description_en: limitedText(TEXT_LIMITS.programDescription, t("programDescMax")),
    what_you_will_learn_ar: limitedText(TEXT_LIMITS.programLearn, t("learnMax")),
    what_you_will_learn_en: limitedText(TEXT_LIMITS.programLearn, t("learnMax")),
    // Optional while drafting; once entered it must be within the backend's range.
    price: z
      .number({ message: t("price") })
      .min(PRICE_MIN, t("price"))
      .max(PRICE_MAX, t("price"))
      .nullable()
      .optional(),
    // Optional, but a picked file is checked before upload.
    cover_image: z
      .custom<File | undefined>()
      .refine((file) => !(file instanceof File) || isAllowedCoverType(file), t("coverType"))
      .refine((file) => !(file instanceof File) || isAllowedCoverSize(file), t("coverSize")),
  });

export type ConsultantProgramFormValues = z.input<ReturnType<typeof createConsultantProgramSchema>>;

// Section forms of the program editor — each section saves on its own.
export const createProgramBasicsSchema = (t: ValidationTranslator, options?: ProgramSchemaOptions) =>
  createConsultantProgramSchema(t, options).pick({
    title_ar: true,
    title_en: true,
    description_ar: true,
    description_en: true,
    what_you_will_learn_ar: true,
    what_you_will_learn_en: true,
  });

export type ProgramBasicsFormValues = z.input<ReturnType<typeof createProgramBasicsSchema>>;

export const createProgramCoverPriceSchema = (t: ValidationTranslator) =>
  createConsultantProgramSchema(t).pick({ price: true, cover_image: true });

export type ProgramCoverPriceFormValues = z.input<ReturnType<typeof createProgramCoverPriceSchema>>;

const videoFields = (t: ValidationTranslator) => ({
  title_ar: z
    .string()
    .trim()
    .min(1, t("videoTitleAr"))
    .max(TEXT_LIMITS.videoTitle, t("videoTitleMax")),
  // English is always optional (API contract).
  title_en: z.string().trim().max(TEXT_LIMITS.videoTitle, t("videoTitleMax")).optional(),
  description_ar: z
    .string()
    .trim()
    .max(TEXT_LIMITS.videoDescription, t("videoDescMax"))
    .optional(),
  description_en: z
    .string()
    .trim()
    .max(TEXT_LIMITS.videoDescription, t("videoDescMax"))
    .optional(),
  order: z.number({ message: t("order") }).min(1, t("order")),
  is_program_intro: z.boolean(),
  is_free: z.boolean(),
});

export const createConsultantVideoSchema = (t: ValidationTranslator) =>
  z.object({
    ...videoFields(t),
    video: z
      .custom<File | undefined>()
      .refine((file): file is File => file instanceof File, t("file"))
      .refine((file) => !(file instanceof File) || isAllowedVideoType(file), t("videoType"))
      .refine((file) => !(file instanceof File) || isAllowedVideoSize(file), t("videoSize")),
  });

export type ConsultantVideoFormValues = z.input<ReturnType<typeof createConsultantVideoSchema>>;

// Editing an existing video never requires re-uploading the file.
export const createConsultantVideoEditSchema = (t: ValidationTranslator) =>
  z.object(videoFields(t));

export type ConsultantVideoEditFormValues = z.infer<
  ReturnType<typeof createConsultantVideoEditSchema>
>;

export const createNewConsultantVideosSchema = (t: ValidationTranslator) =>
  z.object({
    videos: z.array(createConsultantVideoSchema(t)).min(1, t("videosMin")),
  });

export type NewConsultantVideosFormValues = z.input<
  ReturnType<typeof createNewConsultantVideosSchema>
>;

export const createDefaultConsultantVideo = (order = 1): ConsultantVideoFormValues => ({
  title_ar: "",
  title_en: "",
  description_ar: "",
  description_en: "",
  order,
  is_program_intro: false,
  is_free: false,
  video: undefined,
});
