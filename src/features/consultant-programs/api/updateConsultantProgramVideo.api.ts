import type { AxiosInstance } from "axios";
import type {
  ConsultantProgramResponse,
  ConsultantProgramVideoPayload,
} from "../types/consultant-program";
import { appendTextField } from "./appendTextField";

interface UpdateConsultantProgramVideoArgs {
  programId: number;
  videoId: number;
  payload: Omit<ConsultantProgramVideoPayload, "video"> & { video?: File };
}

export const updateConsultantProgramVideo = async (
  axiosInstance: AxiosInstance,
  { programId, videoId, payload }: UpdateConsultantProgramVideoArgs,
): Promise<ConsultantProgramResponse> => {
  const formData = new FormData();
  formData.append("title_ar", payload.title_ar);
  // Sent even when empty so clearing an optional field actually clears it.
  appendTextField(formData, "title_en", payload.title_en, true);
  appendTextField(formData, "description_ar", payload.description_ar, true);
  appendTextField(formData, "description_en", payload.description_en, true);
  formData.append("order", String(payload.order));
  formData.append("is_program_intro", payload.is_program_intro ? "1" : "0");
  formData.append("is_free", payload.is_free ? "1" : "0");

  if (payload.video instanceof File) {
    formData.append("video", payload.video);
  }

  // Laravel method-spoofing — multipart bodies must be sent as POST.
  formData.append("_method", "PUT");

  const response = await axiosInstance.post<ConsultantProgramResponse>(
    `/api/consultant/programs/${programId}/videos/${videoId}`,
    formData,
    { headers: { "Content-Type": "multipart/form-data" } },
  );

  return response.data;
};
