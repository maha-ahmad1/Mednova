"use client";

import { useTranslations, useLocale } from "next-intl";
import { Calendar, Clock, Video, MapPin, MessageCircle, type LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import type { ConsultationDetails } from "@/features/payment/types";
import { formatAppointmentTime } from "@/features/consultations/utils/appointmentTime";

// A compact "icon · label · value" line below md, a box from md up.
function InfoRow({
  icon: Icon,
  label,
  value,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-3 py-1.5 md:rounded-xl md:border md:border-border/40 md:bg-card/30 md:p-3">
      <div className="shrink-0 md:rounded-full md:bg-primary/10 md:p-2">
        <Icon className="h-4 w-4 text-primary" />
      </div>
      <div className="flex min-w-0 flex-1 items-center justify-between gap-2 md:block">
        <p className="text-[11px] font-medium uppercase text-muted-foreground">{label}</p>
        <p className="whitespace-nowrap text-sm font-semibold">{value}</p>
      </div>
    </div>
  );
}

interface AppointmentInfoCardProps {
  details: ConsultationDetails;
}

export default function AppointmentInfoCard({
  details,
}: AppointmentInfoCardProps) {
  const t = useTranslations("consultations.details.appointment");
  const locale = useLocale();

  if (details.type === "chat") {
    return (
      <Card className="border-0 shadow-xl max-md:rounded-none max-md:border-t max-md:border-gray-200 max-md:bg-transparent max-md:py-0 max-md:pt-5 max-md:shadow-none">
        <CardContent className="space-y-3 p-0 md:space-y-4 md:p-6">
          <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
            {t("title")}
          </p>
          <div className="flex items-center gap-3 md:rounded-xl md:border md:border-border/40 md:bg-card/30 md:p-4">
            <div className="rounded-full bg-primary/10 p-2">
              <MessageCircle className="h-4 w-4 text-primary" />
            </div>
            <div>
              <p className="text-sm font-semibold">{t("instantChat")}</p>
              <p className="text-xs text-muted-foreground">
                {t("instantChatDesc")}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  const appointment = formatAppointmentTime(
    details.data.appointment.requested_time,
    locale,
  );

  return (
    <Card className="border-0 shadow-xl max-md:rounded-none max-md:border-t max-md:border-gray-200 max-md:bg-transparent max-md:py-0 max-md:pt-5 max-md:shadow-none">
      <CardContent className="space-y-3 p-0 md:space-y-4 md:p-6">
        <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
          {t("title")}
        </p>
        <div className="grid gap-1 md:grid-cols-2 md:gap-3">
          <InfoRow
            icon={Calendar}
            label={t("date")}
            value={appointment ? `${appointment.dayName} ${appointment.date}` : "—"}
          />
          <InfoRow icon={Clock} label={t("time")} value={appointment?.time ?? "—"} />
          <InfoRow icon={Video} label={t("platform")} value={t("platformValue")} />
          <InfoRow icon={MapPin} label={t("location")} value={t("locationOnline")} />
        </div>
      </CardContent>
    </Card>
  );
}
