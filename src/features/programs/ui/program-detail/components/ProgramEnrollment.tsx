"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useRouter } from "@/i18n/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import axios from "axios";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import * as Sentry from "@sentry/nextjs";
import { Loader2, Check, PlayCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Checkbox } from "@/components/ui/checkbox";
import type { ProgramDetail, ProgramVideo } from "@/features/programs/types/program";
import { SignedVideoPlayer } from "@/features/programs/ui/shared/SignedVideoPlayer";
import { getProgramTotalMinutes, splitMinutes } from "@/features/programs/utils/programDuration";
import { useProgramPurchase } from "@/features/programs/hooks/useProgramPurchase";
import { useProgramPaymentLink } from "@/features/programs/hooks/useProgramPaymentLink";
import { useProgramPurchaseStatus } from "@/features/programs/hooks/useProgramPurchaseStatus";
import { isAllowedCheckoutUrl } from "@/features/programs/utils/checkoutUrl";
import { ProgramPurchaseStatusBanner, type PurchaseBannerStatus } from "./ProgramPurchaseStatusBanner";
import { ProgramPurchaseSuccessDialog } from "./ProgramPurchaseSuccessDialog";
import Image from "next/image";
import { useTranslations } from "next-intl";

interface ProgramEnrollmentProps {
  program: ProgramDetail;
  /** Free intro video, played right on the card's cover for people who haven't bought yet. */
  introVideo?: ProgramVideo | null;
}

const CHECKOUT_ERROR = "checkout_url_not_allowed";

export function ProgramEnrollment({ program, introVideo }: ProgramEnrollmentProps) {
  const t = useTranslations("programs");
  const td = useTranslations("programs.detail");
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();

  const [agreedNoRefund, setAgreedNoRefund] = useState(false);
  const {
    session,
    isLoading: isAuthLoading,
    isAuthenticated,
    redirectToLogin,
  } = useRequireAuth();

  const { mutateAsync: purchaseProgram, isPending: isPurchasing } = useProgramPurchase();
  const { mutateAsync: createPaymentLink, isPending: isCreatingLink } = useProgramPaymentLink();

  // purchase_id is ours — we're the ones who put it in the return URL
  // (/{locale}/programs/{id}?purchase_id={id}), so it's the only trusted signal
  // here. Any other query param the gateway might tack on when it redirects back
  // (payment_return, gateway_payment_id, biller_ref, status...) is never read for
  // its value — only purchase_id decides whether we poll, and only our own
  // status endpoint decides what actually happened.
  const purchaseIdParam = searchParams.get("purchase_id");
  const purchaseId = purchaseIdParam ? Number(purchaseIdParam) : undefined;

  const { data: purchaseStatus } = useProgramPurchaseStatus({ purchaseId });
  const router = useRouter();
  const tp = useTranslations("programs.purchase");
  const [showSuccess, setShowSuccess] = useState(false);
  const [pollTimedOut, setPollTimedOut] = useState(false);
  const handledStatusRef = useRef<string | null>(null);

  const status = purchaseStatus?.status;
  const isEnrolledNow = Boolean(purchaseStatus?.is_enrolled) || status === "paid";

  // Polling gives up after 3 minutes so the banner doesn't spin forever.
  useEffect(() => {
    if (status !== "unpaid") return;
    const timer = setTimeout(() => setPollTimedOut(true), 180_000);
    return () => clearTimeout(timer);
  }, [status, purchaseId]);

  // React once per purchase to a settled status (ref + sessionStorage guard against
  // Strict Mode double-effects and page refreshes). Access itself comes from the program
  // data, which we re-fetch here — never from the URL.
  useEffect(() => {
    if (!purchaseId || !status || status === "unpaid") return;
    const handledKey = `${purchaseId}:${status}`;
    if (handledStatusRef.current === handledKey) return;
    handledStatusRef.current = handledKey;

    const storageKey = `purchase-success-shown:${purchaseId}`;
    let alreadyShown = false;
    try {
      alreadyShown = sessionStorage.getItem(storageKey) === "1";
    } catch {}

    if (isEnrolledNow) {
      queryClient.invalidateQueries({ queryKey: ["program", program.id] });
      queryClient.invalidateQueries({ queryKey: ["my-courses"] });
      queryClient.invalidateQueries({ queryKey: ["programs"] });
      queryClient.invalidateQueries({ queryKey: ["getTopEnrolledProgram"] });
      if (!alreadyShown) {
        try {
          sessionStorage.setItem(storageKey, "1");
        } catch {}
        setShowSuccess(true);
      }
      router.replace(`/programs/${program.id}`);
    } else if (!alreadyShown) {
      toast.error(tp("failedToast"));
    }
  }, [purchaseId, status, isEnrolledNow, queryClient, program.id, router, tp]);

  // is_enrolled from GET /api/programs/{id} is the only source of truth for access.
  const isEnrolled = program.is_enrolled === true;
  const isProcessing = isPurchasing || isCreatingLink;

  // Mobile: a fixed bottom bar keeps the price + main action in reach while scrolling, and
  // hides itself whenever the card's own button is on screen.
  const cardRef = useRef<HTMLDivElement>(null);
  const [cardVisible, setCardVisible] = useState(true);
  useEffect(() => {
    const node = cardRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setCardVisible(entry.isIntersecting), {
      threshold: 0.2,
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const scrollToCard = () => {
    cardRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const { h, m } = splitMinutes(getProgramTotalMinutes(program));
  const durationLabel = h > 0 ? td("durationHM", { h, m }) : td("durationM", { m });
  const showIntro = !isEnrolled && !!introVideo && !introVideo.is_locked;

  // Enrolled patients watch on the learning page.
  const openLearn = () => router.push(`/learn/${program.id}`);

  const startWatching = () => {
    setShowSuccess(false);
    openLearn();
  };

  const handleSubscribe = async () => {
    // Guards the handler itself (not just the button's disabled prop) against a
    // second click landing before the button visually disables.
    if (isProcessing || !agreedNoRefund) return;

    if (isAuthLoading) return;
    if (!isAuthenticated) {
      redirectToLogin();
      return;
    }
    if ((session?.role ?? session?.user?.type_account) !== "patient") {
      toast.error(tp("patientsOnly"));
      return;
    }

    try {
      const purchase = await purchaseProgram(program.id);

      if (purchase.status === "paid" || purchase.is_enrolled) {
        // Free program — access is granted immediately, no payment step at all.
        queryClient.invalidateQueries({ queryKey: ["program", program.id] });
        queryClient.invalidateQueries({ queryKey: ["my-courses"] });
        queryClient.invalidateQueries({ queryKey: ["programs"] });
        queryClient.invalidateQueries({ queryKey: ["getTopEnrolledProgram"] });
        toast.success(tp("freeEnrolled"));
        return;
      }

      const link = await createPaymentLink({
        purchaseId: purchase.id,
        payload: { payment_method: "card", card_type: "domestic" },
      });

      if (!isAllowedCheckoutUrl(link.checkout_url)) {
        throw new Error(CHECKOUT_ERROR);
      }

      window.location.href = link.checkout_url;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        redirectToLogin();
        return;
      }
      Sentry.captureException(error);
      const isCheckoutError =
        error instanceof Error && error.message === CHECKOUT_ERROR;
      toast.error(
        isCheckoutError
          ? tp("checkoutError")
          : tp("linkError"),
      );
    }
  };

  const mainLabel = isProcessing ? td("processing") : isEnrolled ? t("continueWatching") : td("subscribeNow");

  return (
    <div id="program-enrollment" className="space-y-4 lg:sticky lg:top-24">
      {/* Success is announced by the dialog; the banner covers the in-between and failure states. */}
      {purchaseId && status && status !== "paid" && (
        <ProgramPurchaseStatusBanner
          status={(status === "unpaid" && pollTimedOut ? "timeout" : status) as PurchaseBannerStatus}
        />
      )}
      <ProgramPurchaseSuccessDialog
        open={showSuccess}
        programTitle={program.title}
        onStart={startWatching}
        onClose={() => setShowSuccess(false)}
      />

      <div
        ref={cardRef}
        className="overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-lg"
      >
        {/* Cover: the free intro plays right here (strongest reason to buy); otherwise the image. */}
        <div className="relative aspect-video w-full bg-muted">
          {showIntro && introVideo ? (
            <>
              <SignedVideoPlayer
                programId={program.id}
                videoId={introVideo.id}
                poster={program.cover_image}
                className="h-full w-full"
              />
              <span className="pointer-events-none absolute start-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-secondary shadow-sm">
                <PlayCircle className="h-3.5 w-3.5" />
                {td("watchIntro")}
              </span>
            </>
          ) : program.cover_image ? (
            <Image
              src={program.cover_image}
              alt={program.title}
              fill
              sizes="(min-width: 1024px) 400px, 100vw"
              className="object-cover"
              unoptimized
            />
          ) : null}
        </div>

        <div className="space-y-4 p-6">
          {isEnrolled ? (
            <div className="flex items-center gap-2 rounded-xl bg-primary/10 px-4 py-3 text-sm font-semibold text-secondary">
              <Check className="h-4 w-4" />
              {t("enrolledBadge")}
            </div>
          ) : (
            <div className="flex items-center gap-1 text-3xl font-bold text-gray-900">
              <span>{program.price}</span>
              <Image width={24} height={24} src="/images/Light22.svg" className="h-6 w-6" alt="" aria-hidden />
            </div>
          )}

          {!isEnrolled && (
            <label className="flex items-start gap-2 text-sm text-muted-foreground">
              <Checkbox
                checked={agreedNoRefund}
                onCheckedChange={(checked) => setAgreedNoRefund(Boolean(checked))}
                className="mt-0.5"
              />
              <span>{td("noRefund")}</span>
            </label>
          )}

          <Button
            onClick={isEnrolled ? openLearn : handleSubscribe}
            disabled={!isEnrolled && (!agreedNoRefund || isProcessing)}
            size="lg"
            className="w-full text-base font-bold"
          >
            {isProcessing && <Loader2 className="h-5 w-5 animate-spin" />}
            {mainLabel}
          </Button>

          {/* Only what the platform actually does — no certificate or lifetime-access promises. */}
          <div className="space-y-3 border-t border-gray-100 pt-4">
            <h3 className="font-bold text-gray-900">{td("whatYouGet")}</h3>
            <ul className="space-y-2.5 text-sm text-gray-700">
              {[
                td("videosWithDuration", { count: program.videos_count, duration: durationLabel }),
                td("fullAccess"),
                td("resumeProgress"),
              ].map((line) => (
                <li key={line} className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  {line}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Mobile sticky bar. "Subscribe" first brings the card (and its no-refund checkbox) into
          view; once agreed it buys directly. */}
      <div
        className={cn(
          "fixed inset-x-0 bottom-0 z-40 border-t border-gray-200 bg-white/95 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] shadow-[0_-4px_16px_rgba(0,0,0,0.06)] backdrop-blur transition-transform duration-300 lg:hidden",
          cardVisible ? "translate-y-full" : "translate-y-0",
        )}
        aria-hidden={cardVisible}
      >
        <div className="mx-auto flex max-w-xl items-center gap-3">
          {!isEnrolled && (
            <div className="shrink-0">
              <div className="flex items-center gap-1 text-xl font-bold text-gray-900">
                <span>{program.price}</span>
                <Image width={18} height={18} src="/images/Light22.svg" className="h-5 w-5" alt="" aria-hidden />
              </div>
              <p className="text-[11px] text-muted-foreground">{td("nonRefundableShort")}</p>
            </div>
          )}
          <Button
            className="flex-1"
            size="lg"
            tabIndex={cardVisible ? -1 : 0}
            disabled={isProcessing}
            onClick={isEnrolled ? openLearn : agreedNoRefund ? handleSubscribe : scrollToCard}
          >
            {isProcessing && <Loader2 className="h-5 w-5 animate-spin" />}
            {mainLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
