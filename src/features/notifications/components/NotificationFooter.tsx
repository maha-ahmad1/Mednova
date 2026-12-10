"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { DropdownMenuSeparator } from "@/components/ui/dropdown-menu";

export interface NotificationFooterProps {
  totalCount: number;
}

export function NotificationFooter({ totalCount }: NotificationFooterProps) {
  const t = useTranslations("notifications");

  return (
    <>
      <DropdownMenuSeparator />
      <div className="p-2">
        <Button variant="ghost" className="w-full" asChild>
          <Link href="/notifications">{t("viewAll", { count: totalCount })}</Link>
        </Button>
      </div>
    </>
  );
}
