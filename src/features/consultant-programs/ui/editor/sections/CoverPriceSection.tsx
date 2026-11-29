"use client";

import { useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { zodResolver } from "@hookform/resolvers/zod";
import { ImageIcon, Loader2 } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { ProfileImageUpload } from "@/shared/ui/forms";
import { useUpdateConsultantProgram } from "../../../hooks/useUpdateConsultantProgram";
import {
  PRICE_MAX,
  PRICE_MIN,
  createProgramCoverPriceSchema,
  type ProgramCoverPriceFormValues,
} from "../../../types/consultant-program-form";
import type { ConsultantProgram } from "../../../types/consultant-program";
import { programToPayload } from "../../../utils/readiness";
import { COVER_ACCEPT } from "../../../utils/upload-rules";
import { ReadOnlyNote, SectionCard, SectionIssues } from "../EditorParts";

interface CoverPriceSectionProps {
  program: ConsultantProgram;
  readOnly: boolean;
  issueMessages: string[];
  onContinue: () => void;
}

export function CoverPriceSection({ program, readOnly, issueMessages, onContinue }: CoverPriceSectionProps) {
  const t = useTranslations("consultantPrograms.editor");
  const tf = useTranslations("consultantPrograms.form");
  const tv = useTranslations("consultantPrograms.validation");
  const locale = useLocale();
  const schema = useMemo(() => createProgramCoverPriceSchema(tv), [tv]);
  const { updateProgram, isLoading } = useUpdateConsultantProgram(program.id);

  const savedPrice = program.price != null && program.price !== "" ? Number(program.price) : null;

  const form = useForm<ProgramCoverPriceFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { price: savedPrice, cover_image: undefined },
  });

  // Live preview of the course card: a newly picked file wins over the saved cover.
  const pickedCover = useWatch({ control: form.control, name: "cover_image" });
  const price = useWatch({ control: form.control, name: "price" });
  const [pickedCoverUrl, setPickedCoverUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!(pickedCover instanceof File)) {
      setPickedCoverUrl(null);
      return;
    }
    const url = URL.createObjectURL(pickedCover);
    setPickedCoverUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [pickedCover]);
  const previewCover = pickedCoverUrl ?? program.cover_image ?? null;
  const previewTitle = locale === "en" && program.title_en ? program.title_en : program.title_ar;

  const save = (goNext: boolean) =>
    form.handleSubmit(async (values) => {
      if (isLoading) return;
      try {
        await updateProgram({
          ...programToPayload(program),
          price: values.price ?? null,
          cover_image: values.cover_image as File | undefined,
        });
        form.reset({ price: values.price ?? null, cover_image: undefined });
        if (goNext) onContinue();
      } catch {
        // The hook already showed the error.
      }
    });

  return (
    <SectionCard title={t("sections.cover_price.title")} description={t("coverPriceDesc")}>
      <SectionIssues messages={issueMessages} />
      {readOnly && <ReadOnlyNote />}

      <Form {...form}>
        <form onSubmit={save(false)}>
          <fieldset disabled={readOnly} className="space-y-6">
            <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_260px]">
              <FormField
                control={form.control}
                name="cover_image"
                render={({ field: { onChange, value } }) => (
                  <FormItem>
                    <FormControl>
                      <ProfileImageUpload
                        label={tf("cover")}
                        accept={COVER_ACCEPT}
                        value={(value as File | null) ?? program.cover_image ?? null}
                        onChange={(file) => {
                          onChange(file ?? undefined);
                          // Validate right away so a wrong type/size shows before saving.
                          if (file) void form.trigger("cover_image");
                        }}
                        // The saved cover can only be replaced; "remove" only undoes a newly picked file.
                        removable={value instanceof File}
                      />
                    </FormControl>
                    <FormDescription>{tf("coverHint")}</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="space-y-2">
                <p className="text-xs text-muted-foreground">{t("cardPreview")}</p>
                <div className="overflow-hidden rounded-xl border bg-white">
                  <div className="flex aspect-video items-center justify-center bg-muted">
                    {previewCover ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={previewCover} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <ImageIcon className="h-8 w-8 text-muted-foreground/60" />
                    )}
                  </div>
                  <div className="space-y-1 p-3">
                    <p className="line-clamp-2 text-sm font-semibold">{previewTitle}</p>
                    <p className="text-sm text-muted-foreground">
                      {typeof price === "number" && !Number.isNaN(price)
                        ? t("pricePreview", { price })
                        : t("noPriceYet")}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <FormField
              control={form.control}
              name="price"
              render={({ field }) => (
                <FormItem className="max-w-xs">
                  <FormLabel className="data-[error=true]:text-foreground">{tf("price")}</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      min={PRICE_MIN}
                      max={PRICE_MAX}
                      inputMode="decimal"
                      placeholder={tf("pricePlaceholder")}
                      value={field.value ?? ""}
                      onChange={(event) =>
                        field.onChange(event.target.value === "" ? null : Number(event.target.value))
                      }
                      onBlur={field.onBlur}
                      name={field.name}
                      ref={field.ref}
                      className="no-spinner"
                    />
                  </FormControl>
                  <FormDescription>{tf("priceHint", { min: PRICE_MIN, max: PRICE_MAX })}</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            {!readOnly && (
              <div className="flex flex-wrap justify-end gap-2">
                <Button type="button" className="min-w-36" disabled={isLoading} onClick={save(true)}>
                  {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                  {t("saveAndContinue")}
                </Button>
                <Button type="submit" variant="outline" disabled={isLoading}>
                  {t("save")}
                </Button>
              </div>
            )}
          </fieldset>
        </form>
      </Form>
    </SectionCard>
  );
}
