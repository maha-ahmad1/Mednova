import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Calendar } from "lucide-react";
import type { NormalizedProvider } from "@/utils/normalizeProvider";
import WorkingSchedule from "./WorkingSchedule";

interface ScheduleCardProps {
  provider: NormalizedProvider;
}

export default function ScheduleCard({ provider }: ScheduleCardProps) {
  const t = useTranslations("specialists.publicProfile.schedule");
  const locale = useLocale() === "ar" ? "ar" : "en";
  const schedule = provider.schedule;

  if (schedule) return <WorkingSchedule schedule={schedule} />;

  const defaultDays =
    locale === "ar"
      ? ["السبت", "الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس"]
      : ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday"];

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <h4 className="font-semibold text-gray-800 flex items-center gap-2">
          <Calendar className="w-5 h-5 text-primary" />
          {t("availableDays")}
        </h4>
        <div className="flex flex-wrap gap-2">
          {defaultDays.map((day) => (
            <Badge
              key={day}
              variant="outline"
              className="bg-gray-50 border-gray-200 px-3 py-1.5"
            >
              {day}
            </Badge>
          ))}
        </div>
      </div>
    </div>
  );
}
