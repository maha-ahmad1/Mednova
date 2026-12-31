"use client";

import { useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import Navbar from "@/shared/ui/components/Navbar/Navbar";
import { useConsultationDetails } from "@/features/consultations/details/hooks/useConsultationDetails";
import { isPaid as isPaidStatus } from "@/features/payment/types";
import { PaymentSuccessScreen } from "@/features/payment/ui/PaymentSuccessScreen";
import { PaymentStatusBanner } from "@/features/payment/ui/PaymentStatusBanner";

const FAST_POLL_MS = 5_000;
const SLOW_POLL_MS = 15_000;
const FAST_POLL_WINDOW_MS = 2 * 60_000;

export default function PaymentSuccessPageView() {
  const router = useRouter();
  const t = useTranslations("payment");
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();
  const consultationId = searchParams.get("consultation_id");
  const type = searchParams.get("type") as "video" | "chat" | null;

  const {
    data: details,
    isLoading,
    error,
    refetch,
  } = useConsultationDetails(consultationId, type, "payment-success");

  const isPaid = Boolean(details && isPaidStatus(details.data.financial_status));
  const awaitingPayment = Boolean(details) && !isPaid;

  // The gateway can redirect back before the backend records the payment.
  useEffect(() => {
    if (!awaitingPayment) return;

    const startedAt = Date.now();
    let timer: number;
    let stopped = false;

    const schedule = () => {
      const delay =
        Date.now() - startedAt < FAST_POLL_WINDOW_MS ? FAST_POLL_MS : SLOW_POLL_MS;
      timer = window.setTimeout(async () => {
        await refetch();
        if (!stopped) schedule();
      }, delay);
    };
    schedule();

    return () => {
      stopped = true;
      window.clearTimeout(timer);
    };
  }, [awaitingPayment, refetch]);

  // The details page and the lists still hold the unpaid status.
  const hasInvalidatedRef = useRef(false);
  useEffect(() => {
    if (!isPaid || hasInvalidatedRef.current) return;
    hasInvalidatedRef.current = true;
    queryClient.invalidateQueries({
      predicate: ({ queryKey }) =>
        queryKey[0] === "consultations" ||
        (queryKey[0] === "consultation" && queryKey[1] !== "payment-success"),
    });
  }, [isPaid, queryClient]);

  useEffect(() => {
    if (!consultationId || !type) {
      toast.error(t("invalidLink"));
      router.replace("/");
    }
  }, [consultationId, type, router, t]);

  if (!consultationId || !type) return null;

  // ── Loading ──────────────────────────────────────────────────
  if (isLoading) {
    return (
      <>
        <Navbar />
        <div className="flex min-h-screen items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </>
    );
  }

  // ── Network error ────────────────────────────────────────────
  // A failed background refetch keeps the data already on screen.
  if (error && !details) {
    return (
      <>
        <Navbar />
        <div className="flex min-h-screen items-center justify-center px-4">
          <Card className="w-full max-w-sm overflow-hidden border-0 shadow-xl">
            <CardContent className="space-y-4 p-6 text-center">
              <X className="mx-auto h-12 w-12 text-rose-500" />
              <p className="font-semibold">{t("loadError")}</p>
              <Button
                onClick={() => window.location.reload()}
                variant="outline"
                className="w-full"
              >
                {t("retry")}
              </Button>
            </CardContent>
          </Card>
        </div>
      </>
    );
  }

  // ── Not found ────────────────────────────────────────────────
  if (!details) {
    return (
      <>
        <Navbar />
        <div className="flex min-h-screen items-center justify-center px-4">
          <Card className="w-full max-w-sm overflow-hidden border-0 shadow-xl">
            <CardContent className="p-6 text-center">
              <p className="font-semibold">{t("notFound")}</p>
            </CardContent>
          </Card>
        </div>
      </>
    );
  }

  // ── Payment confirmed → success screen ──────────────────────
  if (isPaid) {
    return (
      <>
        <Navbar />
        <PaymentSuccessScreen
          consultationId={details.id}
          consultationType={details.type}
          details={details}
        />
      </>
    );
  }

  // ── Polling for backend confirmation ─────────────────────────
  return (
    <>
      <Navbar />
      <div className="flex min-h-screen items-center justify-center px-4">
        <div className="w-full max-w-md">
          <PaymentStatusBanner status="pending" />
        </div>
      </div>
    </>
  );
}
