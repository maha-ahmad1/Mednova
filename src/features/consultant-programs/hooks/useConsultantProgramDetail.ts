"use client";

import { useQuery } from "@tanstack/react-query";
import type { AxiosError } from "axios";
import { useAxiosInstance } from "@/lib/axios/axiosInstance";
import { getConsultantProgramById } from "../api";

export function useConsultantProgramDetail(id: number) {
  const axiosInstance = useAxiosInstance();

  return useQuery({
    queryKey: ["consultant-program", id],
    queryFn: () => getConsultantProgramById(axiosInstance, id),
    enabled: !!id,
    // Missing or not yours won't change on a retry: show the answer right away.
    retry: (failureCount, error) => {
      const status = (error as AxiosError | undefined)?.response?.status;
      if (status === 403 || status === 404) return false;
      return failureCount < 3;
    },
  });
}
