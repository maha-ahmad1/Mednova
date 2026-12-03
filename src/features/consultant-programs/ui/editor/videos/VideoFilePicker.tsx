"use client";

import type { ComponentProps } from "react";
import { Upload } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { VIDEO_ACCEPT } from "../../../utils/upload-rules";

type LabelProps = Omit<ComponentProps<"label">, "onChange">;

interface VideoFilePickerProps extends LabelProps {
  value?: File;
  onFileChange: (file: File | undefined) => void;
  name?: string;
  /** Edit mode: there is already a file, so the empty state says "keep current". */
  hasExistingFile?: boolean;
}

/**
 * Arabic-friendly replacement for <input type="file">: the native button and
 * "No file chosen" text stay in the OS language and don't match the other fields.
 * Same height/border as <Input>, and a long file name is truncated instead of overflowing.
 * Receives id/aria-* from <FormControl> on the outer label.
 */
export function VideoFilePicker({
  value,
  onFileChange,
  name,
  hasExistingFile = false,
  className,
  ...labelProps
}: VideoFilePickerProps) {
  const t = useTranslations("consultantPrograms.video");
  const sizeMb = value ? (value.size / (1024 * 1024)).toFixed(1) : null;

  return (
    <label
      {...labelProps}
      className={cn(
        "flex h-[42px] w-full min-w-0 cursor-pointer items-center gap-3 overflow-hidden rounded-md border border-input bg-transparent ps-1.5 pe-3 text-sm shadow-xs transition-[color,box-shadow]",
        "focus-within:border-primary focus-within:ring-[3px] focus-within:ring-primary/50",
        "aria-invalid:border-destructive aria-invalid:ring-destructive/20",
        className,
      )}
    >
      <input
        type="file"
        accept={VIDEO_ACCEPT}
        className="sr-only"
        name={name}
        onChange={(event) => onFileChange(event.target.files?.[0])}
      />
      <span className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md bg-muted px-3 font-medium">
        <Upload className="h-4 w-4" />
        {value || hasExistingFile ? t("changeFile") : t("chooseFile")}
      </span>
      <span className="flex min-w-0 flex-1 items-center gap-1.5">
        {value ? (
          <>
            <span className="min-w-0 truncate" title={value.name}>
              {value.name}
            </span>
            <span dir="ltr" className="shrink-0 text-xs text-muted-foreground">
              {sizeMb} MB
            </span>
          </>
        ) : (
          <span className="truncate text-muted-foreground">
            {hasExistingFile ? t("keepCurrentFile") : t("noFileChosen")}
          </span>
        )}
      </span>
    </label>
  );
}
