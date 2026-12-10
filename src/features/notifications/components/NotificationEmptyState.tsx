"use client";

import { useTranslations } from "next-intl";

export interface NotificationEmptyStateProps {
  isLoading: boolean;
}

export function NotificationEmptyState({ isLoading }: NotificationEmptyStateProps) {
  const t = useTranslations("notifications");

  return (
    <div className="py-8 text-center text-muted-foreground">
      {isLoading ? t("loading") : t("empty")}
    </div>
  );
}
