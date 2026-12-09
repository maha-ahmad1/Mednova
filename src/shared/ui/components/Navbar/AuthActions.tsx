"use client";

import { useEffect, useState } from "react";
import { Link } from "@/i18n/navigation";
import { MessageCircle } from "lucide-react";
import { useSession } from "next-auth/react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { NotificationDropdown } from "@/features/notifications/components/NotificationDropdown";
import { UserMenu } from "./UserMenu";

interface AuthActionsProps {
  variant?: "landing" | "dashboard";
}

export function AuthActions({ variant = "landing" }: AuthActionsProps) {
  const { data: session, status } = useSession();
  const t = useTranslations("navbar");
  const isMounted = useIsMounted();

  // The server can't know the session, and the client may already have it cached. Until we're
  // mounted and the session has resolved, render the same neutral placeholder on both sides —
  // otherwise React hits a hydration mismatch and signed-in users see "Log in" flash first.
  if (!isMounted || status === "loading") {
    return (
      <div className="flex items-center gap-2" aria-hidden>
        <div className="h-9 w-9 animate-pulse rounded-full bg-gray-100" />
        <div className="h-10 w-10 animate-pulse rounded-full bg-gray-100" />
      </div>
    );
  }

  if (!session?.user) {
    return (
      <Button
        variant="outline"
        className="rounded-xl border-primary px-6 py-2 text-primary transition-all duration-200 hover:bg-primary/10 hover:text-primary"
        asChild
      >
        <Link href="/login">{t("login")}</Link>
      </Button>
    );
  }

  return (
    <div className="flex items-center gap-1 sm:gap-2 lg:gap-4">
      {/* On landing, chat is reachable from UserMenu on mobile instead — there's no bottom nav to fall back on there. */}
      <Button
        variant="ghost"
        size="icon"
        asChild
        className={variant === "landing" ? "hidden lg:inline-flex" : undefined}
      >
        <Link href="/profile/chat" aria-label={t("chat")}>
          <MessageCircle className="h-5 w-5" />
        </Link>
      </Button>
      <NotificationDropdown />
      <UserMenu />
    </div>
  );
}

function useIsMounted() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted;
}
