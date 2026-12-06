"use client";

import { Volume2, VolumeX } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import {
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { useNotificationSoundStore } from "@/store/notificationSoundStore";

export interface NotificationHeaderProps {
  unreadCount: number;
  onMarkAllAsRead: () => void;
}

export function NotificationHeader({
  unreadCount,
  onMarkAllAsRead,
}: NotificationHeaderProps) {
  const t = useTranslations("notifications");
  const muted = useNotificationSoundStore((state) => state.muted);
  const toggleMute = useNotificationSoundStore((state) => state.toggleMute);
  const soundLabel = muted ? t("unmute") : t("mute");

  return (
    <>
      {/* Title at the start, actions at the end — a normal flex row so nothing overlaps. */}
      <DropdownMenuLabel className="flex items-center gap-2">
        <span className="font-semibold">{t("title")}</span>

        <div className="ms-auto flex items-center gap-1">
          {unreadCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-xs"
              onClick={onMarkAllAsRead}
            >
              {t("markAllAsRead")}
            </Button>
          )}

          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={(e) => {
              e.preventDefault();
              toggleMute();
            }}
            title={soundLabel}
            aria-label={soundLabel}
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </Button>
        </div>
      </DropdownMenuLabel>

      <DropdownMenuSeparator />
    </>
  );
}
