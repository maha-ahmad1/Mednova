"use client";

import { Sidebar } from "@/features/profile/_create/ui/sidebar";
import { cn } from "@/lib/utils";
import { usePathname } from "next/navigation";
import { useLocale } from "next-intl";
import Navbar from "@/shared/ui/components/Navbar/Navbar";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const locale = useLocale();
  const dir = locale === "ar" ? "rtl" : "ltr";

  const isCreatePage = pathname.includes("/create");
  const isPendingPage = pathname.includes("/pending");
  const isRejectedPage = pathname.includes("/rejected");
  const hideChrome = isCreatePage || isPendingPage || isRejectedPage;

  return (
    <div className="flex min-h-screen flex-col bg-gray-50" dir={dir}>
      {!hideChrome && <Navbar variant="dashboard" />}

      {/* flex-1, not a second min-h-screen: that would add the header height to every page. */}
      <div className="flex flex-1">
        {!hideChrome && (
          <div
            className="   fixed bottom-0 start-0 end-0
    pb-[env(safe-area-inset-bottom)]
    lg:top-36 lg:bottom-auto lg:start-10 lg:end-auto lg:pb-0 lg:h-auto lg:w-70
    z-40 lg:z-30
    bg-white border-t lg:border lg:border-gray-100
    lg:rounded-2xl shadow-lg lg:shadow-xl
    overflow-hidden"
          >
            <Sidebar />
          </div>
        )}

        {/* المحتوى الرئيسي */}
        <div
          className={cn(
            "flex-1 transition-all duration-300 w-full",
            !hideChrome &&
              "pb-[calc(4rem+env(safe-area-inset-bottom))] lg:pb-0 lg:ms-80"
          )}
        >
          <main className="container mx-auto px-4 py-4 md:px-6 md:py-8">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
