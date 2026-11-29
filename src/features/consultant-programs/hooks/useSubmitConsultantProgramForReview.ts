"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { AxiosError } from "axios";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { useAxiosInstance } from "@/lib/axios/axiosInstance";
import { handleBackendFormError } from "@/lib/backendFormErrors";
import { submitConsultantProgramForReview } from "../api";

type SubmitErrorResponse = { message?: string; data?: Record<string, unknown> };

export function useSubmitConsultantProgramForReview(id: number) {
  const t = useTranslations("consultantPrograms.toast");
  const axiosInstance = useAxiosInstance();
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: () => submitConsultantProgramForReview(axiosInstance, id),
    onSuccess: (response) => {
      queryClient.invalidateQueries({ queryKey: ["consultant-programs"] });
      queryClient.invalidateQueries({ queryKey: ["consultant-program", id] });
      toast.success(response.message || t("submitSuccess"));
    },
    onError: (error: AxiosError<SubmitErrorResponse>) => {
      const data = error.response?.data?.data;
      // An incomplete program comes back as 422 with readiness_errors (same shape as GET).
      // The checklist re-renders from the refetched program, so a short toast is enough.
      if (error.response?.status === 422 && data && "readiness_errors" in data) {
        toast.error(t("submitIncomplete"));
      } else {
        handleBackendFormError(error);
      }
      queryClient.invalidateQueries({ queryKey: ["consultant-program", id] });
    },
  });

  return { submitForReview: mutation.mutateAsync, isLoading: mutation.isPending };
}
