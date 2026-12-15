"use client";

import { LogIn } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Link, usePathname } from "@/i18n/navigation";
import { buildLoginHref, getSafeRedirect } from "@/lib/safe-redirect";
import WorkingSchedule from "@/features/service-provider/public-profile/ui/profile/WorkingSchedule";
import type { ServiceProvider } from "@/features/service-provider/types/provider";

type ProviderSchedule = NonNullable<ServiceProvider["schedules"]>[number];

interface GuestBookingStateProps {
  schedule?: ProviderSchedule | null;
}

// Shown instead of the date/time selector when the visitor is not signed in:
// provider data and slots need a session, so the calendar would stay empty.
export default function GuestBookingState({ schedule }: GuestBookingStateProps) {
  const t = useTranslations("booking.guest");
  const pathname = usePathname();

  const safeRedirect = getSafeRedirect(pathname);
  const registerHref = safeRedirect
    ? `/register?redirect=${encodeURIComponent(safeRedirect)}`
    : "/register";

  return (
    <section className="rounded-2xl border border-gray-100 bg-white px-6 py-10 text-center shadow-sm">
      <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
        <LogIn className="h-8 w-8 text-primary rtl:-scale-x-100" aria-hidden />
      </div>
      <h2 className="mb-2 text-lg font-semibold text-gray-800">{t("title")}</h2>
      <p className="mx-auto max-w-md text-sm text-muted-foreground">
        {t("description")}
      </p>
      <div className="mx-auto mt-6 flex max-w-xs flex-col gap-3">
        <Button asChild size="lg">
          <Link href={buildLoginHref(pathname)}>{t("login")}</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href={registerHref}>{t("register")}</Link>
        </Button>
      </div>
      {schedule && (
        <div className="mt-8 border-t border-gray-100 pt-6 text-start">
          <WorkingSchedule schedule={schedule} />
        </div>
      )}
    </section>
  );
}
