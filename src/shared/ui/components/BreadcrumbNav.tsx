// Shared breadcrumb for the public pages (programs, specialists, devices...).
// A slim, start-aligned line on the same container and side as the page content below it,
// so it reads as part of the page instead of a separate banner.
import { Link } from "@/i18n/navigation";
import { ChevronRight, HomeIcon } from "lucide-react";
import { useTranslations } from "next-intl";

interface BreadcrumbNavProps {
  currentPage: string;
  homeHref?: string;
  homeText?: string;
}

export default function BreadcrumbNav({
  currentPage,
  homeHref = "/",
  homeText,
}: BreadcrumbNavProps) {
  const tNavbar = useTranslations("navbar");
  const tCommon = useTranslations("common");
  const resolvedHomeText = homeText ?? tNavbar("home");

  return (
    <nav aria-label={tCommon("breadcrumb")} className="border-b border-gray-100 bg-white">
      <ol className="mx-auto flex max-w-7xl items-center gap-1.5 px-4 py-3 text-sm text-gray-500 sm:px-6 lg:px-8">
        <li className="shrink-0">
          <Link href={homeHref} className="inline-flex items-center gap-1.5 transition-colors hover:text-primary">
            <HomeIcon className="h-4 w-4" aria-hidden="true" />
            {resolvedHomeText}
          </Link>
        </li>
        <li aria-hidden="true" className="shrink-0 text-gray-300">
          <ChevronRight className="h-4 w-4 rtl:rotate-180" />
        </li>
        <li aria-current="page" className="min-w-0 truncate font-medium text-gray-800">
          {currentPage}
        </li>
      </ol>
    </nav>
  );
}
