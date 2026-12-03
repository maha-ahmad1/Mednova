"use client";

import { useCallback, useEffect, useMemo, useSyncExternalStore } from "react";
import type { AxiosInstance } from "axios";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { useAxiosInstance } from "@/lib/axios/axiosInstance";
import { addConsultantProgramVideo } from "../api";
import type { ConsultantProgramVideoPayload } from "../types/consultant-program";

export type UploadStatus = "queued" | "uploading" | "failed";

export interface QueuedUpload {
  tempId: string;
  programId: number;
  title: string;
  payload: ConsultantProgramVideoPayload;
  status: UploadStatus;
  /** 0–100 while uploading; null while queued or after a failure. */
  percent: number | null;
}

/*
 * Module-level store, not React state: switching the language remounts the whole
 * [locale] tree, and uploads (including failed ones waiting for a retry, which still
 * hold the File) must survive that. A full page reload still clears them.
 */
let uploads: QueuedUpload[] = [];
const EMPTY: QueuedUpload[] = [];
const listeners = new Set<() => void>();
// Uploads run one at a time per program: parallel uploads split the bandwidth, so none
// finishes early and a dropped connection hurts all of them.
const queues = new Map<number, Promise<void>>();

interface Runner {
  axiosInstance: AxiosInstance;
  onSuccess: (message?: string) => void;
  onError: () => void;
}
// The latest mounted editor for each program: results are reported through it, so the
// toast uses the current language and the refetch hits the current query client.
const runners = new Map<number, Runner>();

const emit = () => listeners.forEach((listener) => listener());
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
const patch = (tempId: string, changes: Partial<QueuedUpload>) => {
  uploads = uploads.map((item) => (item.tempId === tempId ? { ...item, ...changes } : item));
  emit();
};
const remove = (tempId: string) => {
  uploads = uploads.filter((item) => item.tempId !== tempId);
  emit();
};

function enqueue(item: QueuedUpload, fallback: Runner) {
  uploads = [
    ...uploads.filter((existing) => existing.tempId !== item.tempId),
    { ...item, status: "queued", percent: null },
  ];
  emit();

  const previous = queues.get(item.programId) ?? Promise.resolve();
  const next = previous.then(async () => {
    // Dismissed while it was waiting its turn.
    if (!uploads.some((existing) => existing.tempId === item.tempId)) return;
    patch(item.tempId, { status: "uploading", percent: 0 });
    const runner = () => runners.get(item.programId) ?? fallback;
    try {
      const response = await addConsultantProgramVideo(runner().axiosInstance, {
        programId: item.programId,
        payload: item.payload,
        onUploadProgress: ({ loaded, total }) =>
          patch(item.tempId, { percent: total ? Math.round((loaded / total) * 100) : 0 }),
      });
      remove(item.tempId);
      runner().onSuccess(response.message);
    } catch {
      patch(item.tempId, { status: "failed", percent: null });
      runner().onError();
    }
  });
  queues.set(item.programId, next);
}

export function useVideoUploadQueue(programId: number) {
  const t = useTranslations("consultantPrograms.toast");
  const axiosInstance = useAxiosInstance();
  const queryClient = useQueryClient();

  const all = useSyncExternalStore(subscribe, () => uploads, () => EMPTY);
  const pending = useMemo(() => all.filter((item) => item.programId === programId), [all, programId]);
  const isUploading = pending.some((item) => item.status !== "failed");

  const runner = useMemo<Runner>(
    () => ({
      axiosInstance,
      onSuccess: (message) => {
        queryClient.invalidateQueries({ queryKey: ["consultant-programs"] });
        queryClient.invalidateQueries({ queryKey: ["consultant-program", programId] });
        toast.success(message || t("addVideoSuccess"));
      },
      onError: () => toast.error(t("addVideoError")),
    }),
    [axiosInstance, queryClient, programId, t],
  );

  useEffect(() => {
    runners.set(programId, runner);
    return () => {
      if (runners.get(programId) === runner) runners.delete(programId);
    };
  }, [programId, runner]);

  // A reload or closing the tab would drop the upload: ask first.
  useEffect(() => {
    if (!isUploading) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [isUploading]);

  const add = useCallback(
    (title: string, payload: ConsultantProgramVideoPayload) =>
      enqueue(
        { tempId: `${Date.now()}-${Math.random()}`, programId, title, payload, status: "queued", percent: null },
        runner,
      ),
    [programId, runner],
  );

  const retry = useCallback(
    (tempId: string) => {
      const item = uploads.find((existing) => existing.tempId === tempId);
      if (item) enqueue(item, runner);
    },
    [runner],
  );

  return { pending, isUploading, add, retry, dismiss: remove };
}

export type VideoUploadQueue = ReturnType<typeof useVideoUploadQueue>;
