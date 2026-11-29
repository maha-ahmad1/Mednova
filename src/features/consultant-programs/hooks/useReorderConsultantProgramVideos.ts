"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { AxiosError } from "axios";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { useAxiosInstance } from "@/lib/axios/axiosInstance";
import { handleBackendFormError } from "@/lib/backendFormErrors";
import { reorderConsultantProgramVideos } from "../api";

export function useReorderConsultantProgramVideos(programId: number) {
  const t = useTranslations("consultantPrograms.toast");
  const axiosInstance = useAxiosInstance();
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: (videoIds: number[]) =>
      reorderConsultantProgramVideos(axiosInstance, programId, videoIds),
    onSuccess: () => {
      toast.success(t("reorderSuccess"));
    },
    onError: (error: AxiosError<{ message?: string; data?: Record<string, unknown> }>) => {
      handleBackendFormError(error);
    },
    // Refetch either way: on failure this puts the list back in the server's order.
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["consultant-program", programId] });
    },
  });

  return { reorderVideos: mutation.mutateAsync, isLoading: mutation.isPending };
}
