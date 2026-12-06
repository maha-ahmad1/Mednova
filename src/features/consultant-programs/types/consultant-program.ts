export type ProgramStatus =
  | "draft"
  | "pending"
  | "approved"
  | "rejected"
  | "archived";
export type VideoReviewStatus = "pending" | "approved" | "rejected";

export interface ConsultantProgramCan {
  edit: boolean;
  delete: boolean;
  submit: boolean;
  archive: boolean;
  add_video: boolean;
  /** Not in the contract yet — when present it overrides the local draft/rejected rule. */
  reorder?: boolean;
}

/** Sections the backend groups readiness errors under (API contract, Nov 2026). */
export type ReadinessSection = "basics" | "cover_price" | "videos";

export type ReadinessCode =
  | "title_missing"
  | "description_missing"
  | "learn_missing"
  | "cover_missing"
  | "price_out_of_range"
  | "videos_min"
  | "videos_max"
  | "video_title_missing"
  | "video_file_missing"
  | "video_duration_missing"
  | "intro_missing"
  | "intro_multiple"
  | "free_limit"
  | "order_invalid";

/**
 * One reason the program can't be submitted yet. Returned under `data.readiness_errors`
 * with GET /api/consultant/programs/{id} (and in the same shape in the submit 422).
 * An empty list means the program is ready (and `can.submit` is true).
 */
export interface ReadinessError {
  // Unknown future codes still render (falling back to the backend message).
  code: ReadinessCode | (string & {});
  section: ReadinessSection;
  field?: string | null;
  message?: string | null;
  video_id?: number | null;
}

export interface ConsultantProgramVideo {
  id: number;
  title_ar: string;
  title_en: string;
  description_ar?: string | null;
  description_en?: string | null;
  order: number;
  // Computed by the backend from the uploaded file (no longer entered by the specialist).
  // null = the file couldn't be read (shows as video_duration_missing in readiness_errors).
  duration_seconds?: number | null;
  /** @deprecated legacy field; prefer duration_seconds. */
  duration_minute?: number | null;
  is_program_intro: boolean;
  is_free: boolean;
  review_status: VideoReviewStatus;
  rejection_reason: string | null;
}

export interface ConsultantProgram {
  id: number;
  title_ar: string;
  title_en: string;
  description_ar?: string;
  description_en?: string;
  what_you_will_learn_ar?: string;
  what_you_will_learn_en?: string;
  cover_image?: string | null;
  price: string | null; // "20.000" — null while a draft has no price yet
  status: ProgramStatus;
  status_label: string;
  rejection_reason: string | null; // سبب رفض الكورس ككل (وليس فيديو منفرد)
  platform_commission_rate: string; // "10.00"
  your_earning_per_sale: string; // "18.000"
  sales_count: number;
  can: ConsultantProgramCan;
  videos: ConsultantProgramVideo[];
  /** Missing until the backend update is deployed — treat undefined as "unknown". */
  readiness_errors?: ReadinessError[];
  total_duration_seconds?: number | null;
  // ISO timestamps returned with every program (list and details).
  submitted_at?: string | null;
  updated_at?: string | null;
}

export interface ProgramSalesStats {
  sales_count: number;
  total_earnings: string;
  by_month: { month: string; sales_count: number; earnings: string }[];
}

export interface ConsultantProgramsResponse {
  success: boolean;
  message: string;
  data: ConsultantProgram[];
  status: string;
}

export interface ConsultantProgramResponse {
  success: boolean;
  message: string;
  data: ConsultantProgram;
  status: string;
}

export interface ProgramSalesResponse {
  success: boolean;
  message: string;
  data: ProgramSalesStats;
  status: string;
}

// Only title_ar is mandatory — everything else can be filled in later, before submitting.
export interface ConsultantProgramFormPayload {
  title_ar: string;
  title_en?: string;
  description_ar?: string;
  description_en?: string;
  what_you_will_learn_ar?: string;
  what_you_will_learn_en?: string;
  price?: number | null;
  cover_image?: File;
}

export interface ConsultantProgramVideoPayload {
  title_ar: string;
  // English is always optional (API contract).
  title_en?: string;
  description_ar?: string;
  description_en?: string;
  order: number;
  is_program_intro: boolean;
  is_free: boolean;
  video: File;
}
