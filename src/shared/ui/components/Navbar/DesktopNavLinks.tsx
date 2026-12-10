"use client";

import { Link, usePathname } from "@/i18n/navigation";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { ChevronDown } from "lucide-react";
import { NavLinks, isNavLinkActive, isPathActive } from "./NavLinks";
import { cn } from "@/lib/utils";
import { useTranslations } from 'next-intl';

export function DesktopNavLinks() {
  const t = useTranslations('navbar');
  const pathname = usePathname();
  return (
    <>
      {NavLinks.map((link) => {
        // The current section: brand colour + underline, no background.
        const active = isNavLinkActive(pathname, link);
        return (
        <div key={link.id} className="relative group">
          {link.dropdown ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  className={cn(
                    "flex items-center gap-1 px-4 py-2 rounded-xl transition-all duration-200 font-medium hover:text-primary",
                    active ? "text-primary font-semibold underline decoration-2 underline-offset-8 hover:bg-transparent" : "text-gray-700",
                  )}
                >
                  {t(link.titleKey)}
                  <ChevronDown className="w-4 h-4 transition-transform duration-200" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="w-64 bg-white/95 backdrop-blur-sm border border-gray-200 rounded-2xl shadow-2xl p-2"
              >
                {link.dropdown.map((item) => (
                  <DropdownMenuItem
                    key={item.id}
                    className={cn(
                      "flex items-center gap-2 px-3 py-3 rounded-xl hover:text-primary cursor-pointer transition-all duration-200 text-start",
                      isPathActive(pathname, item.link) && "text-primary font-semibold",
                    )}
                    asChild
                  >
                    <Link
                      href={item.link}
                      aria-current={isPathActive(pathname, item.link) ? "page" : undefined}
                    >
                      <div className="w-2 h-2 bg-[#32A88D] rounded-full"></div>
                      <span className="text-sm font-medium">
                        {t(item.titleKey)}
                      </span>
                    </Link>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Link
              href={link.link}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex items-center gap-1 px-4 py-2 rounded-xl transition-all duration-200 font-medium hover:text-primary",
                active ? "text-primary font-semibold underline decoration-2 underline-offset-8" : "text-gray-700",
              )}
            >
              {t(link.titleKey)}
            </Link>
          )}
        </div>
        );
      })}
    </>
  );
}
