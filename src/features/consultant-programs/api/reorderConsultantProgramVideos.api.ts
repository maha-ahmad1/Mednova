import type { AxiosInstance } from "axios";

/**
 * PUT /api/consultant/programs/{id}/videos/reorder
 * `video_ids` must contain every video of the program exactly once (otherwise 422).
 * Only allowed while the program is draft or rejected (approved/pending/archived → 422).
 */
export const reorderConsultantProgramVideos = async (
  axiosInstance: AxiosInstance,
  programId: number,
  videoIds: number[],
) => {
  const response = await axiosInstance.put<{ success: boolean; message: string }>(
    `/api/consultant/programs/${programId}/videos/reorder`,
    { video_ids: videoIds },
  );

  return response.data;
};
