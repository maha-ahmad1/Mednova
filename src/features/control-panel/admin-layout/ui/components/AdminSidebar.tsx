"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo } from "react";
import { LogOut, PanelRightClose, PanelRightOpen } from "lucide-react";
// Locale-free pathname ("/control-panel/..."): the nav hrefs have no locale prefix.
import { usePathname } from "@/i18n/navigation";
import { useLocale } from "next-intl";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { adminSidebarGroups } from "@/features/control-panel/admin-layout/config/navigation";
import { useAdminLogout } from "@/features/control-panel/admin-auth/hooks/useAdminLogout";
import { SidebarGroup } from "./SidebarGroup";

/** The nav href the current page belongs to: the longest one that matches (so
 * /control-panel/programs/review-queue is "قائمة المراجعة", not also "جميع البرامج"). */
export const findActiveHref = (pathname: string): string | null => {
  let best: string | null = null;
  for (const group of adminSidebarGroups) {
    for (const item of group.items) {
      const matches = pathname === item.href || pathname.startsWith(`${item.href}/`);
      if (matches && (!best || item.href.length > best.length)) best = item.href;
    }
  }
  return best;
};


interface AdminSidebarProps {
  collapsed: boolean;
  openGroupId: string;
  onGroupToggle: (groupId: string) => void;
  onToggleCollapsed: () => void;
  mobileOpen: boolean;
  onMobileOpenChange: (open: boolean) => void;
}

export function AdminSidebar({
  collapsed,
  openGroupId,
  onGroupToggle,
  onToggleCollapsed,
  mobileOpen,
  onMobileOpenChange,
}: AdminSidebarProps) {
  const pathname = usePathname();
  const { logout } = useAdminLogout();
  // The mobile sheet renders in a portal outside the page's dir, so both copies set it.
  const dir = useLocale() === "ar" ? "rtl" : "ltr";
  const sidebarWidthClass = collapsed ? "lg:w-20" : "lg:w-72";

  const isItemActive = useMemo(() => {
    const activeHref = findActiveHref(pathname);
    return (href: string) => href === activeHref;
  }, [pathname]);

  const sidebarContent = (
    <div dir={dir} className="flex h-full flex-col">
      <div className="flex h-20 items-center justify-between border-b px-4">
        <Link href="/control-panel/users" className="flex items-center gap-2">
          {collapsed ? (
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-primary/15 text-sm font-bold text-primary">
              M
            </span>
          ) : (
            // The logo file is square (mark + wordmark), so it needs a square box to be readable.
            <Image
              src="/images/auth/mednova-logo.png"
              alt="MedNova"
              width={56}
              height={56}
              className="h-14 w-14"
              priority
            />
          )}
        </Link>

        <Button
          variant="ghost"
          size="icon"
          className="hidden lg:inline-flex"
          onClick={onToggleCollapsed}
          aria-label="طي الشريط الجانبي"
        >
          {collapsed ? <PanelRightOpen className="h-4 w-4" /> : <PanelRightClose className="h-4 w-4" />}
        </Button>
      </div>

      <ScrollArea dir={dir} className="flex-1 px-3 py-4">
        <div className="space-y-2">
          {adminSidebarGroups.map((group) => (
            <SidebarGroup
              key={group.id}
              group={group}
              collapsed={collapsed}
              isOpen={openGroupId === group.id}
              isItemActive={isItemActive}
              onToggle={() => onGroupToggle(group.id)}
              onNavigate={() => onMobileOpenChange(false)}
            />
          ))}
        </div>
      </ScrollArea>

      <div className="border-t p-3">
        <Button
          variant="ghost"
          onClick={async () => {
            onMobileOpenChange(false);
            await logout();
          }}
          className={cn(
            "flex w-full items-center justify-start gap-3 rounded-lg px-3 py-2.5 text-start text-sm font-medium text-destructive transition-colors hover:bg-destructive/10 hover:text-destructive",
            collapsed && "justify-center px-2 cursor-pointer",
          )}
          title={collapsed ? "تسجيل الخروج" : undefined}
        >
          <LogOut className="h-4 w-4 shrink-0" />
          {!collapsed ? <span>تسجيل الخروج</span> : null}
        </Button>
      </div>
    </div>
  );

  return (
    <>
      <aside
        className={cn(
          "fixed inset-y-0 right-0 z-40 hidden border-l bg-card lg:block",
          sidebarWidthClass,
        )}
      >
        {sidebarContent}
      </aside>

      <Sheet open={mobileOpen} onOpenChange={onMobileOpenChange}>
        <SheetContent dir={dir} side={dir === "rtl" ? "right" : "left"} className="w-[280px] p-0">
          {sidebarContent}
        </SheetContent>
      </Sheet>
    </>
  );
}
