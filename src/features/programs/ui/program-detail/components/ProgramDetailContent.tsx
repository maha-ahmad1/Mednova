import { useTranslations } from "next-intl"
import { CheckCircle2 } from "lucide-react"
import type { ProgramDetail } from "@/features/programs/types/program"

interface ProgramDetailContentProps {
  program: ProgramDetail
}

// "What you'll learn" first (the strongest reason to buy), then the full description and the
// specialist. The old "Overview" stat boxes repeated the numbers already in the hero.
export function ProgramDetailContent({ program }: ProgramDetailContentProps) {
  const t = useTranslations("programs.detail")
  // One point per line. If the specialist left it empty the section is hidden — we never show
  // generic points as if they were theirs.
  const learningItems = (program.what_you_will_learn ?? "")
    .split("\n")
    .map((line) => line.replace(/^\s*(?:[-•*]|\d+\s*[-.)])\s*/, "").trim())
    .filter(Boolean)
  const instructorName = program.creator?.name || t("creatorFallback")
  const instructorRole =
    program.creator?.type === "rehabilitation_center" ? t("instructorCenter") : t("instructorTherapist")

  return (
    <div className="space-y-6">
      {learningItems.length > 0 && (
        <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-xl font-bold text-gray-900">{t("whatYouLearn")}</h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {learningItems.map((item, index) => (
              <li key={`${item}-${index}`} className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                <span dir="auto" className="text-sm leading-relaxed text-gray-700">{item}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        <h2 className="mb-3 text-xl font-bold text-gray-900">{t("aboutProgram")}</h2>
        <p dir="auto" className="whitespace-pre-wrap leading-relaxed text-gray-700">
          {program.description}
        </p>
      </section>

      <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-xl font-bold text-gray-900">{t("aboutInstructor")}</h2>
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-primary/10">
            <span className="text-2xl font-bold text-primary">{instructorName.charAt(0)}</span>
          </div>
          <div>
            <h3 dir="auto" className="font-bold text-gray-900">{instructorName}</h3>
            <p className="text-sm text-muted-foreground">{instructorRole}</p>
          </div>
        </div>
      </section>
    </div>
  )
}
