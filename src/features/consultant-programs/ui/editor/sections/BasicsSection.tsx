"use client";

import { useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { zodResolver } from "@hookform/resolvers/zod";
import { ChevronDown, Loader2 } from "lucide-react";
import { useForm, useWatch, type Control } from "react-hook-form";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { useCreateConsultantProgram } from "../../../hooks/useCreateConsultantProgram";
import { useUpdateConsultantProgram } from "../../../hooks/useUpdateConsultantProgram";
import {
  TEXT_LIMITS,
  createProgramBasicsSchema,
  type ProgramBasicsFormValues,
} from "../../../types/consultant-program-form";
import type { ConsultantProgram } from "../../../types/consultant-program";
import { programToPayload } from "../../../utils/readiness";
import { CharCount, ReadOnlyNote, SectionCard, SectionIssues } from "../EditorParts";

type BasicsField = keyof ProgramBasicsFormValues;

const ENGLISH_FIELDS: BasicsField[] = ["title_en", "description_en", "what_you_will_learn_en"];

interface TextFieldProps {
  control: Control<ProgramBasicsFormValues>;
  name: BasicsField;
  label: string;
  max: number;
  placeholder?: string;
  hint?: string;
  rows?: number;
  dir: "rtl" | "ltr" | "auto";
}

function TextField({ control, name, label, max, placeholder, hint, rows, dir }: TextFieldProps) {
  const value = useWatch({ control, name });
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel className="data-[error=true]:text-foreground">{label}</FormLabel>
          <FormControl>
            {rows ? (
              <Textarea rows={rows} placeholder={placeholder} dir={dir} {...field} value={field.value ?? ""} />
            ) : (
              <Input placeholder={placeholder} dir={dir} {...field} value={field.value ?? ""} />
            )}
          </FormControl>
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
              <FormMessage />
            </div>
            <CharCount value={value} max={max} />
          </div>
        </FormItem>
      )}
    />
  );
}

interface BasicsSectionProps {
  /** undefined = creating a new program (only this section exists until the first save). */
  program?: ConsultantProgram;
  readOnly?: boolean;
  issueMessages?: string[];
  onContinue?: () => void;
}

export function BasicsSection({
  program,
  readOnly = false,
  issueMessages = [],
  onContinue,
}: BasicsSectionProps) {
  const t = useTranslations("consultantPrograms.editor");
  // Arabic-content fields: RTL in Arabic; "auto" in English so the English placeholder reads
  // left-to-right while typed Arabic still flows right-to-left.
  const arabicFieldDir = useLocale() === "ar" ? "rtl" : "auto";
  const tf = useTranslations("consultantPrograms.form");
  const tv = useTranslations("consultantPrograms.validation");
  const schema = useMemo(
    () =>
      createProgramBasicsSchema(tv, {
        originalTitleAr: program?.title_ar,
        originalTitleEn: program?.title_en,
      }),
    [tv, program?.title_ar, program?.title_en],
  );
  const { updateProgram, isLoading: isUpdating } = useUpdateConsultantProgram(program?.id ?? 0);
  const { createProgram, isLoading: isCreating } = useCreateConsultantProgram();
  // Blocks a second create while the page is navigating to the new program.
  const createdRef = useRef(false);
  const isLoading = isUpdating || isCreating;

  // English is optional, so it starts collapsed unless something was already written.
  const [showEnglish, setShowEnglish] = useState(
    Boolean(program?.title_en || program?.description_en || program?.what_you_will_learn_en),
  );

  const form = useForm<ProgramBasicsFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      title_ar: program?.title_ar ?? "",
      title_en: program?.title_en ?? "",
      description_ar: program?.description_ar ?? "",
      description_en: program?.description_en ?? "",
      what_you_will_learn_ar: program?.what_you_will_learn_ar ?? "",
      what_you_will_learn_en: program?.what_you_will_learn_en ?? "",
    },
  });

  const save = (goNext: boolean) =>
    form.handleSubmit(
      async (values) => {
        if (isLoading || createdRef.current) return;
        try {
          if (!program) {
            // Only title_ar is required to create the draft; the hook then opens the
            // editor on the next section (cover & price).
            createdRef.current = true;
            await createProgram({ ...values, price: null });
            return;
          }
          // Send the saved price/other fields too — the update endpoint replaces every field.
          await updateProgram({ ...programToPayload(program), ...values });
          form.reset(values);
          if (goNext) onContinue?.();
        } catch {
          createdRef.current = false;
          // The hook already showed the error.
        }
      },
      // An error inside the collapsed English block must not stay hidden.
      (errors) => {
        if (ENGLISH_FIELDS.some((field) => errors[field])) setShowEnglish(true);
      },
    );

  return (
    <SectionCard title={t("sections.basics.title")} description={t("basicsDesc")}>
      <SectionIssues messages={issueMessages} />
      {readOnly && <ReadOnlyNote />}

      <Form {...form}>
        <form onSubmit={save(!program)}>
          <fieldset disabled={readOnly} className="space-y-5">
            <TextField
              control={form.control}
              name="title_ar"
              label={t("titleAr")}
              placeholder={t("titleArPlaceholder")}
              max={TEXT_LIMITS.programTitle}
              dir={arabicFieldDir}
            />
            <TextField
              control={form.control}
              name="description_ar"
              label={t("descAr")}
              placeholder={tf("descArPlaceholder")}
              max={TEXT_LIMITS.programDescription}
              rows={5}
              dir={arabicFieldDir}
            />
            <TextField
              control={form.control}
              name="what_you_will_learn_ar"
              label={t("learnAr")}
              placeholder={t("learnArPlaceholder")}
              hint={t("learnHint")}
              max={TEXT_LIMITS.programLearn}
              rows={5}
              dir={arabicFieldDir}
            />

            <div className="rounded-xl border border-dashed bg-muted/30">
              <button
                type="button"
                onClick={() => setShowEnglish((prev) => !prev)}
                aria-expanded={showEnglish}
                className="flex w-full items-center justify-between gap-3 p-4 text-start"
              >
                <span className="space-y-0.5">
                  <span className="block text-sm font-semibold">{t("englishToggle")}</span>
                  <span className="block text-xs text-muted-foreground">{t("englishHint")}</span>
                </span>
                <ChevronDown
                  className={cn("h-5 w-5 shrink-0 transition-transform", showEnglish && "rotate-180")}
                />
              </button>

              {showEnglish && (
                <div className="space-y-5 border-t p-4">
                  <TextField
                    control={form.control}
                    name="title_en"
                    label={tf("titleEn")}
                    placeholder="e.g. Knee physiotherapy basics"
                    max={TEXT_LIMITS.programTitle}
                    dir="ltr"
                  />
                  <TextField
                    control={form.control}
                    name="description_en"
                    label={tf("descEn")}
                    placeholder="Write the course description"
                    max={TEXT_LIMITS.programDescription}
                    rows={5}
                    dir="ltr"
                  />
                  <TextField
                    control={form.control}
                    name="what_you_will_learn_en"
                    label={tf("learnEn")}
                    placeholder="One learning outcome per line"
                    max={TEXT_LIMITS.programLearn}
                    rows={5}
                    dir="ltr"
                  />
                </div>
              )}
            </div>

            {!readOnly && (
              <div className="flex flex-wrap justify-end gap-2">
                {/* Primary action first, so it sits at the start in both RTL and LTR. */}
                <Button type="button" className="min-w-36" disabled={isLoading} onClick={save(true)}>
                  {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                  {program ? t("saveAndContinue") : t("createAndContinue")}
                </Button>
                {program && (
                  <Button type="submit" variant="outline" disabled={isLoading}>
                    {t("save")}
                  </Button>
                )}
              </div>
            )}
          </fieldset>
        </form>
      </Form>
    </SectionCard>
  );
}
