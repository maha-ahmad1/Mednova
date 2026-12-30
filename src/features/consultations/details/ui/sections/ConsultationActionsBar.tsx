"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { CreditCard, Video, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { FinancialStatus, ConsultationStatus } from "@/features/payment/types";
import { useZoomSessionState } from "@/features/consultations/hooks/useZoomSessionState";
import { useAppointmentPassed } from "@/features/consultations/hooks/useAppointmentPassed";

interface ConsultationActionsBarProps {
  consultationId: number;
  consultationType: "video" | "chat";
  financialStatus: FinancialStatus;
  status: ConsultationStatus;
  videoRoomLink: string | null;
  requestedTime: string | null | undefined;
  endTime: string | null | undefined;
  consultantId: number;
  viewerIsPatient: boolean;
}

export default function ConsultationActionsBar({
  consultationId,
  consultationType,
  financialStatus,
  status,
  videoRoomLink,
  requestedTime,
  endTime,
  consultantId,
  viewerIsPatient,
}: ConsultationActionsBarProps) {
  const t = useTranslations("consultations.details.actions");
  const tActions = useTranslations("consultations.actions");
  const tExpired = useTranslations("payment.expired");
  const zoomState = useZoomSessionState(status, requestedTime, endTime);
  const isAppointmentPast = useAppointmentPassed(consultationType, requestedTime);

  if (financialStatus === "unpaid") {
    if (!viewerIsPatient || status === "cancelled") {
      return null;
    }

    if (isAppointmentPast) {
      return (
        <div className="flex flex-col items-start gap-2">
          <p className="text-sm font-semibold">{tExpired("title")}</p>
          <Button asChild variant="outline">
            <Link href={`/appointment/${consultantId}`}>{tExpired("bookAgain")}</Link>
          </Button>
        </div>
      );
    }

    return (
      <div className="flex flex-wrap gap-3">
        <Button asChild className="gap-2">
          <Link
            href={`/payment?consultation_id=${consultationId}&type=${consultationType}`}
          >
            <CreditCard className="h-4 w-4" />
            {t("completePayment")}
          </Link>
        </Button>
      </div>
    );
  }

  if (financialStatus === "held") {
    if (!["accepted", "active"].includes(status)) {
      return null;
    }

    return (
      <div className="flex flex-wrap gap-3">
        {consultationType === "video" ? (
          zoomState === "ended" ? (
            <p className="text-sm text-muted-foreground">{tActions("sessionEndedNote")}</p>
          ) : videoRoomLink ? (
            zoomState === "open" ? (
              <Button asChild className="gap-2">
                <a
                  href={videoRoomLink}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Video className="h-4 w-4" />
                  {t("startZoom")}
                </a>
              </Button>
            ) : (
              <div className="flex flex-col items-start gap-1">
                <Button disabled className="gap-2">
                  <Video className="h-4 w-4" />
                  {t("startZoom")}
                </Button>
                <span className="text-xs text-muted-foreground">
                  {tActions("zoomAvailableSoonNote")}
                </span>
              </div>
            )
          ) : (
            <div className="flex flex-col items-start gap-0.5">
              <Button disabled className="gap-2">
                <Video className="h-4 w-4" />
                {t("startZoom")}
              </Button>
              <span className="text-xs text-muted-foreground opacity-70">
                {t("zoomPending")}
              </span>
            </div>
          )
        ) : (
          <Button asChild className="gap-2">
            <Link href="/profile/chat">
              <MessageCircle className="h-4 w-4" />
              {t("openChat")}
            </Link>
          </Button>
        )}
      </div>
    );
  }

  if (financialStatus === "review_window") {
    return (
      <div className="flex flex-wrap gap-3">
        {consultationType === "video" ? (
          videoRoomLink ? (
            <Button asChild variant="outline" className="gap-2">
              <a
                href={videoRoomLink}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Video className="h-4 w-4" />
                {t("reviewZoom")}
              </a>
            </Button>
          ) : (
            <div className="flex flex-col items-start gap-0.5">
              <Button disabled variant="outline" className="gap-2">
                <Video className="h-4 w-4" />
                {t("reviewZoom")}
              </Button>
              <span className="text-xs text-muted-foreground opacity-70">
                {t("zoomNotAvailable")}
              </span>
            </div>
          )
        ) : (
          <Button asChild variant="outline" className="gap-2">
            <Link href="/profile/chat">
              <MessageCircle className="h-4 w-4" />
              {t("reviewChat")}
            </Link>
          </Button>
        )}
      </div>
    );
  }

  return null;
}
