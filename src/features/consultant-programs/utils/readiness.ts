import type {
  ConsultantProgram,
  ReadinessError,
  ReadinessSection,
} from "../types/consultant-program";

/** Sections of the program editor, in the order they appear in the checklist. */
export const EDITOR_SECTIONS = ["basics", "cover_price", "videos", "review"] as const;
export type EditorSection = (typeof EDITOR_SECTIONS)[number];

/** Videos per program (API contract: 3 to 10). */
export const VIDEOS_MIN = 3;
export const VIDEOS_MAX = 10;

export const CONTENT_SECTIONS: ReadinessSection[] = ["basics", "cover_price", "videos"];

/** done = nothing missing · todo = something missing · warning = needs a fix after review. */
export type SectionState = "done" | "todo" | "warning";

// Codes with a local translation under `consultantPrograms.readiness`. Anything else falls
// back to the backend's own message, so a new backend code never breaks the page.
const KNOWN_CODES = new Set([
  "title_missing",
  "description_missing",
  "learn_missing",
  "cover_missing",
  "price_out_of_range",
  "videos_min",
  "videos_max",
  "video_title_missing",
  "video_file_missing",
  "video_duration_missing",
  "intro_missing",
  "intro_multiple",
  "free_limit",
  "order_invalid",
]);

export const isKnownReadinessCode = (code: string) => KNOWN_CODES.has(code);

export const groupReadinessErrors = (errors: ReadinessError[] = []) => {
  const grouped: Record<ReadinessSection, ReadinessError[]> = {
    basics: [],
    cover_price: [],
    videos: [],
  };
  for (const error of errors) {
    (grouped[error.section] ?? grouped.videos).push(error);
  }
  return grouped;
};

/** Whether this program's content can still be changed (draft or sent back by the admin). */
export const isEditableStatus = (status: ConsultantProgram["status"]) =>
  status === "draft" || status === "rejected";

export const getSectionStates = (program: ConsultantProgram) => {
  const grouped = groupReadinessErrors(program.readiness_errors);
  const hasRejectedVideo = program.videos.some((video) => video.review_status === "rejected");

  const contentState = (section: ReadinessSection): SectionState => {
    if (grouped[section].length > 0) return "todo";
    if (section === "videos" && hasRejectedVideo && program.status === "rejected") return "warning";
    return "done";
  };

  const states: Record<EditorSection, SectionState> = {
    basics: contentState("basics"),
    cover_price: contentState("cover_price"),
    videos: contentState("videos"),
    // Done once it has actually been sent (or published).
    review: program.status === "pending" || program.status === "approved" ? "done" : "todo",
  };

  return { states, grouped };
};

/** The section a specialist most likely wants when opening the editor. */
export const getInitialSection = (program: ConsultantProgram): EditorSection => {
  if (!isEditableStatus(program.status)) {
    return program.can.add_video ? "videos" : "basics";
  }
  const { states } = getSectionStates(program);
  return CONTENT_SECTIONS.find((section) => states[section] !== "done") ?? "review";
};

export const formatDuration = (totalSeconds: number) => {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = Math.floor(totalSeconds % 60);
  const pad = (n: number) => String(n).padStart(2, "0");
  return hours > 0 ? `${hours}:${pad(minutes)}:${pad(seconds)}` : `${minutes}:${pad(seconds)}`;
};

/** Current saved program values as an update payload (each section only overrides its fields). */
export const programToPayload = (program: ConsultantProgram) => ({
  title_ar: program.title_ar,
  title_en: program.title_en ?? "",
  description_ar: program.description_ar ?? "",
  description_en: program.description_en ?? "",
  what_you_will_learn_ar: program.what_you_will_learn_ar ?? "",
  what_you_will_learn_en: program.what_you_will_learn_en ?? "",
  price: program.price != null && program.price !== "" ? Number(program.price) : null,
});
