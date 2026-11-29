import { useTranslations } from "next-intl";
import { Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { FieldValues, Path, UseFormReturn } from "react-hook-form";
import { TEXT_LIMITS } from "../../types/consultant-program-form";
import { VIDEO_ACCEPT } from "../../utils/upload-rules";

interface ConsultantVideoFormSectionProps<TValues extends FieldValues> {
  index: number;
  form: UseFormReturn<TValues>;
  basePath: Path<TValues>;
  title?: string;
  canRemove: boolean;
  onRemove: () => void;
}

// Lightweight sibling of the admin VideoFormSection (control-panel/programs) —
// same visual card, but only the fields the consultant contract defines
// (English is optional; the duration is computed by the backend from the uploaded file).
export function ConsultantVideoFormSection<TValues extends FieldValues>({
  index,
  form,
  basePath,
  title,
  canRemove,
  onRemove,
}: ConsultantVideoFormSectionProps<TValues>) {
  const t = useTranslations("consultantPrograms.video");
  const path = (name: string) => `${String(basePath)}.${name}` as Path<TValues>;

  return (
    <Card className="border-dashed">
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <CardTitle className="text-base font-semibold">
          {title ?? t("defaultTitle", { n: index + 1 })}
        </CardTitle>
        <Button type="button" variant="ghost" size="icon" onClick={onRemove} disabled={!canRemove}>
          <Trash2 className="h-4 w-4" />
        </Button>
      </CardHeader>
      <CardContent className="grid gap-4 md:grid-cols-2">
        <FormField
          control={form.control}
          name={path("title_ar")}
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t("titleAr")}</FormLabel>
              <FormControl>
                <Input placeholder={t("titlePlaceholder")} maxLength={TEXT_LIMITS.videoTitle} {...field} dir="rtl" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name={path("title_en")}
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t("titleEn")}</FormLabel>
              <FormControl>
                <Input placeholder="Enter video title" maxLength={TEXT_LIMITS.videoTitle} {...field} value={(field.value as string | undefined) ?? ""} dir="ltr" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name={path("description_ar")}
          render={({ field }) => (
            <FormItem className="md:col-span-2">
              <FormLabel>{t("descAr")}</FormLabel>
              <FormControl>
                <Textarea
                  rows={3}
                  placeholder={t("descPlaceholder")}
                  maxLength={TEXT_LIMITS.videoDescription}
                  {...field}
                  value={(field.value as string | undefined) ?? ""}
                  dir="rtl"
                />
              </FormControl>
              <FormDescription>{t("descHint", { max: TEXT_LIMITS.videoDescription })}</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name={path("order")}
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t("order")}</FormLabel>
              <FormControl>
                <Input
                  type="number"
                  min={1}
                  value={(field.value as number | undefined) ?? ""}
                  onChange={(event) =>
                    field.onChange(event.target.value === "" ? null : Number(event.target.value))
                  }
                  className="no-spinner"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />


        <FormField
          control={form.control}
          name={path("video")}
          render={({ field }) => {
            const file = field.value as File | undefined;
            return (
              <FormItem>
                <FormLabel>{t("upload")}</FormLabel>
                {/* Custom picker instead of the native file input: the browser's own button and
                    "No file chosen" text stay in the OS language and don't match the other fields. */}
                <FormControl>
                  <label
                    className={cn(
                      "flex h-[42px] w-full cursor-pointer items-center gap-3 rounded-md border border-input bg-transparent ps-1.5 pe-3 text-sm shadow-xs transition-[color,box-shadow]",
                      "focus-within:border-[#32A88D] focus-within:ring-[3px] focus-within:ring-[#32A88D]/50",
                      "aria-invalid:border-destructive aria-invalid:ring-destructive/20",
                    )}
                  >
                    <input
                      type="file"
                      accept={VIDEO_ACCEPT}
                      className="sr-only"
                      name={field.name}
                      ref={field.ref}
                      onBlur={field.onBlur}
                      onChange={(event) => {
                        field.onChange(event.target.files?.[0]);
                        // Check type/size immediately, before the user hits save.
                        void form.trigger(path("video"));
                      }}
                    />
                    <span className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md bg-muted px-3 font-medium">
                      <Upload className="h-4 w-4" />
                      {file ? t("changeFile") : t("chooseFile")}
                    </span>
                    <span
                      className={cn("min-w-0 flex-1 truncate", file ? "text-foreground" : "text-muted-foreground")}
                    >
                      {file ? (
                        <>
                          {file.name}{" "}
                          <span dir="ltr" className="text-muted-foreground">
                            ({(file.size / (1024 * 1024)).toFixed(1)} MB)
                          </span>
                        </>
                      ) : (
                        t("noFileChosen")
                      )}
                    </span>
                  </label>
                </FormControl>
                <FormDescription>{t("uploadHint")}</FormDescription>
                <FormMessage />
              </FormItem>
            );
          }}
        />

        <FormField
          control={form.control}
          name={path("is_program_intro")}
          render={({ field }) => (
            <FormItem className="flex flex-row items-center gap-2 space-y-0 rounded-lg border p-3">
              <FormControl>
                <Checkbox
                  checked={Boolean(field.value)}
                  onCheckedChange={(checked) => field.onChange(Boolean(checked))}
                />
              </FormControl>
              <FormLabel className="mb-0 cursor-pointer">{t("isIntro")}</FormLabel>
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name={path("is_free")}
          render={({ field }) => (
            <FormItem className="flex flex-row items-center gap-2 space-y-0 rounded-lg border p-3">
              <FormControl>
                <Checkbox
                  checked={Boolean(field.value)}
                  onCheckedChange={(checked) => field.onChange(Boolean(checked))}
                />
              </FormControl>
              <FormLabel className="mb-0 cursor-pointer">{t("isFree")}</FormLabel>
            </FormItem>
          )}
        />
      </CardContent>
    </Card>
  );
}
