export type ProgramStatus = "draft" | "pending" | "approved" | "rejected" | "published" | "archived";

export type VideoReviewStatus = "pending" | "approved" | "rejected";

export type ProgramApprovalFilter = "all" | "approved" | "unapproved";
export type ProgramSortBy = "id" | "title" | "price";

export interface ControlPanelProgram {
  id: number;
  title: string;
  creator: string;
  /** Used to tell the admin's own programs (which they publish themselves) from specialists'. */
  creatorId: number | null;
  status: ProgramStatus;
  isApproved: boolean;
  price: number | null;
  currency: string | null;
  coverImage: string | null;
}

export interface ProgramsFilters {
  search: string;
  status: "all" | ProgramStatus;
  approval: ProgramApprovalFilter;
  sortBy: ProgramSortBy;
  sortOrder: "asc" | "desc";
  page: number;
  limit: number;
}

export interface ProgramsApiItem {
  id: number;
  title: string;
  creator?: {
    id?: number | null;
    full_name?: string | null;
    name?: string | null;
  } | null;
  creator_name?: string | null;
  status: ProgramStatus;
  is_approved: 0 | 1;
  price: number | string | null;
  currency: string | null;
  cover_image: string | null;
}

export interface ControlPanelProgramVideo {
  id: number;
  title: string;
  description: string;
  titleAr: string;
  descriptionAr: string;
  durationMinute: number | null;
  order: number | null;
  isProgramIntro: boolean;
  isFree: boolean;
  videoPath: string | null;
  reviewStatus: VideoReviewStatus | null;
  rejectionReason: string | null;
}

export interface ControlPanelProgramDetails {
  id: number;
  title: string;
  titleAr: string;
  description: string;
  descriptionAr: string;
  whatYouWillLearn: string;
  whatYouWillLearnAr: string;
  creator: string;
  status: ProgramStatus;
  price: number | null;
  currency: string | null;
  coverImage: string | null;
  rejectionReason: string | null;
  submissionCount: number;
  submittedAt: string | null;
  creatorType: string | null;
  videos: ControlPanelProgramVideo[];
}

export interface ProgramsPaginationMeta {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

export interface ProgramsApiPaginatedData {
  data: ProgramsApiItem[];
  pagination?: ProgramsPaginationMeta;
}
