"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { AxiosError } from "axios";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { useAxiosInstance } from "@/lib/axios/axiosInstance";
import { handleBackendFormError } from "@/lib/backendFormErrors";
import { updateConsultantProgram } from "../api";
import type { ConsultantProgramFormPayload } from "../types/consultant-program";

export function useUpdateConsultantProgram(id: number) {
  const t = useTranslations("consultantPrograms.toast");
  const axiosInstance = useAxiosInstance();
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: (payload: ConsultantProgramFormPayload) =>
      updateConsultantProgram(axiosInstance, id, payload),
    onSuccess: (response) => {
      queryClient.invalidateQueries({ queryKey: ["consultant-programs"] });
      queryClient.invalidateQueries({ queryKey: ["consultant-program", id] });
      toast.success(response.message || t("updateSuccess"));
    },
    // 422s now carry per-field messages (e.g. text limits) — show those instead of a generic error.
    onError: (error: AxiosError<{ message?: string; data?: Record<string, unknown> }>) => {
      handleBackendFormError(error);
    },
  });

  return {
    updateProgram: mutation.mutateAsync,
    isLoading: mutation.isPending,
  };
}
