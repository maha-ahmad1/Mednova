"use client";

import { useLocale, useTranslations } from "next-intl";
import { MoreHorizontal, type LucideIcon } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export interface MobileNavItem {
  icon: LucideIcon;
  labelKey: string;
  shortLabelKey?: string;
  href: string;
}

interface MobileNavProps {
  items: MobileNavItem[];
  /** Hrefs shown in the bar, in order; the other items open from "More". All items if absent. */
  barHrefs?: string[];
  activeHref: string | undefined;
}

const itemClass = (isActive: boolean) =>
  cn(
    "flex min-h-11 min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl px-0.5 py-1.5 text-[10px] font-medium transition-colors",
    isActive ? "text-primary" : "text-gray-500",
  );

function ItemContent({
  icon: Icon,
  label,
  isActive,
}: {
  icon: LucideIcon;
  label: string;
  isActive: boolean;
}) {
  return (
    <>
      <Icon className={cn("h-5 w-5 shrink-0", isActive ? "text-primary" : "text-gray-400")} />
      <span className="w-full truncate text-center leading-4">{label}</span>
    </>
  );
}

export function MobileNav({ items, barHrefs, activeHref }: MobileNavProps) {
  const t = useTranslations("sidebar");
  const dir = useLocale() === "ar" ? "rtl" : "ltr";

  const barItems = barHrefs
    ? barHrefs.flatMap((href) => items.filter((item) => item.href === href))
    : items;
  const moreItems = items.filter((item) => !barItems.includes(item));
  const isMoreActive = moreItems.some((item) => item.href === activeHref);

  return (
    <nav className="grid auto-cols-[minmax(0,1fr)] grid-flow-col bg-white px-1 py-1.5 lg:hidden">
      {barItems.map((item) => {
        const isActive = item.href === activeHref;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive ? "page" : undefined}
            className={itemClass(isActive)}
          >
            <ItemContent
              icon={item.icon}
              label={t(item.shortLabelKey ?? item.labelKey)}
              isActive={isActive}
            />
          </Link>
        );
      })}

      {moreItems.length > 0 && (
        <DropdownMenu dir={dir}>
          <DropdownMenuTrigger className={itemClass(isMoreActive)}>
            <ItemContent icon={MoreHorizontal} label={t("more")} isActive={isMoreActive} />
          </DropdownMenuTrigger>
          <DropdownMenuContent side="top" align="end" sideOffset={8}>
            {moreItems.map((item) => (
              <DropdownMenuItem key={item.href} asChild>
                <Link
                  href={item.href}
                  aria-current={item.href === activeHref ? "page" : undefined}
                  className={cn(
                    "min-h-11 gap-3 px-3",
                    item.href === activeHref && "bg-primary/10 font-semibold text-primary",
                  )}
                >
                  <item.icon className="h-4 w-4 text-primary" />
                  {t(item.labelKey)}
                </Link>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </nav>
  );
}
