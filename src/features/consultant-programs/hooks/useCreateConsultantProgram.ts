"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { AxiosError } from "axios";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { useAxiosInstance } from "@/lib/axios/axiosInstance";
import { handleBackendFormError } from "@/lib/backendFormErrors";
import { createConsultantProgram } from "../api";
import type { ConsultantProgramFormPayload } from "../types/consultant-program";

export function useCreateConsultantProgram() {
  const t = useTranslations("consultantPrograms.toast");
  const axiosInstance = useAxiosInstance();
  const queryClient = useQueryClient();
  const router = useRouter();

  const mutation = useMutation({
    mutationFn: (payload: ConsultantProgramFormPayload) =>
      createConsultantProgram(axiosInstance, payload),
    onSuccess: (response) => {
      queryClient.invalidateQueries({ queryKey: ["consultant-programs"] });
      toast.success(response.message || t("createSuccess"));
      // The draft exists now — continue in the editor with the next section.
      router.push(`/profile/programs/${response.data.id}/edit?section=cover_price`);
    },
    // 422s carry per-field messages (e.g. title too long) — show those, not a generic error.
    onError: (error: AxiosError<{ message?: string; data?: Record<string, unknown> }>) => {
      if (error.response?.status === 422) {
        handleBackendFormError(error);
      } else {
        toast.error(t("createError"));
      }
    },
  });

  return {
    createProgram: mutation.mutateAsync,
    isLoading: mutation.isPending,
  };
}
