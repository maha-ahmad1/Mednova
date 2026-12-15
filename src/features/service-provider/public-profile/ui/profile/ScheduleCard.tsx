import { useTranslations } from "next-intl";
import { EmptyState } from "@/shared/ui/components/EmptyState";
import type { NormalizedProvider } from "@/utils/normalizeProvider";
import WorkingSchedule from "./WorkingSchedule";

interface ScheduleCardProps {
  provider: NormalizedProvider;
}

export default function ScheduleCard({ provider }: ScheduleCardProps) {
  const t = useTranslations("specialists.publicProfile.schedule");
  const schedule = provider.schedule;

  if (!schedule) {
    return (
      <EmptyState
        type="no-data"
        title={t("emptyTitle")}
        description={t("emptyDescription")}
        className="px-0 py-4"
      />
    );
  }

  return <WorkingSchedule schedule={schedule} />;
}
