import { useMutation } from "@tanstack/react-query";
import type { AxiosError } from "axios";
import { useTranslations } from "next-intl";
import { useAxiosInstance } from "@/lib/axios/axiosInstance";
import { toast } from "sonner";

interface ConsultationRequest {
  patient_id: string | number;
  consultant_id: string | number;
  consultant_type: string;
  consultant_nature: string;
  requested_day?: string | undefined;
  requested_time?: string | undefined;
  type_appointment?: string | undefined;
  timezone?: string | undefined;
}

interface UseConsultationRequestStoreOptions {
  onSuccess?: () => void;
  onError?: (error: AxiosError) => void;
}

export const useConsultationRequestStore = (options?: UseConsultationRequestStoreOptions) => {
  const axios = useAxiosInstance();
  const t = useTranslations("booking.toasts");

  const mutation = useMutation({
    mutationFn: async (data: ConsultationRequest) => {
      const formData = new FormData();
      Object.entries(data).forEach(([key, value]) => {
        formData.append(key, String(value));
      });

      
      const res = await axios.post("/api/consultation-request/store", formData);
      return res.data;
    },

    onSuccess: (data, variables) => {
      // رسالة نجاح مختلفة حسب نوع الاستشارة
      // if (variables.consultant_nature === 'chat') {
      //   toast.success("تم بدء الاستشارة النصية بنجاح");
      // } else {
      //   toast.success("تم حجز الموعد بنجاح");
      // }
      
      // استدعاء onSuccess إذا كان موجوداً
      if (options?.onSuccess) {
        options.onSuccess();
      }
    },

    onError: (error: AxiosError) => {

      type ErrorResponse = {
        data?: Record<string, unknown>;
      };

      const errorData = error.response?.data as ErrorResponse | undefined;

      // Only a 422 carries messages meant for the user, as the string values of `data`.
      const messages =
        error.response?.status === 422
          ? Object.values(errorData?.data ?? {}).filter(
              (val): val is string => typeof val === "string" && val.trim() !== "",
            )
          : [];

      toast.error(messages.length > 0 ? messages.join("\n") : t("bookingError"));
      
      // استدعاء onError إذا كان موجوداً
      if (options?.onError) {
        options.onError(error);
      }
    },
  });

  return {
    storeConsultationRequest: mutation.mutateAsync,
    Loading: mutation.isPending,
  };
};