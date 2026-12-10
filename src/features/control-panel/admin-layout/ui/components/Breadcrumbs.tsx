"use client";

import { Fragment, useMemo } from "react";
import { ChevronRight } from "lucide-react";
import { Link, usePathname } from "@/i18n/navigation";
import { adminSidebarGroups } from "../../config/navigation";

const ROOT_HREF = "/control-panel";
const DASHBOARD_GROUP_ID = "dashboard";

/** Segments that are not in the sidebar but still worth naming. Anything else is hidden. */
const ACTION_LABELS: Record<string, string> = {
  edit: "تعديل",
  create: "إنشاء",
};
const ID_LABEL = "التفاصيل";

const isUnderRoot = (href: string) => href.startsWith(`${ROOT_HREF}/`);

const commonPrefix = (hrefs: string[]): string => {
  const [first, ...rest] = hrefs.map((href) => href.split("/"));
  const shared: string[] = [];
  for (let i = 0; i < first.length; i++) {
    if (rest.some((parts) => parts[i] !== first[i])) break;
    shared.push(first[i]);
  }
  return shared.join("/");
};

/**
 * href -> Arabic label, taken from the sidebar config so both stay in sync:
 * - "/control-panel" takes the dashboard group's label.
 * - A group whose items share a deeper base path (e.g. "/control-panel/programs") names that
 *   base with the group label ("إدارة البرامج").
 * - Every other sidebar item names its own href. Management groups win over the dashboard group
 *   when they point at the same href.
 */
/** "/control-panel" has no page of its own: its crumb links to the dashboard's first item ("نظرة عامة"). */
const rootLinkHref =
  adminSidebarGroups.find((group) => group.id === DASHBOARD_GROUP_ID)?.items.find((item) => isUnderRoot(item.href))
    ?.href ?? null;

const labelsByHref = (() => {
  const labels = new Map<string, string>();
  const dashboard = adminSidebarGroups.find((group) => group.id === DASHBOARD_GROUP_ID);
  if (dashboard) labels.set(ROOT_HREF, dashboard.label);

  const others = adminSidebarGroups.filter((group) => group.id !== DASHBOARD_GROUP_ID);

  for (const group of others) {
    const hrefs = group.items.map((item) => item.href).filter(isUnderRoot);
    if (hrefs.length < 2) continue;
    const base = commonPrefix(hrefs);
    if (isUnderRoot(base) && !labels.has(base)) labels.set(base, group.label);
  }

  for (const group of dashboard ? [...others, dashboard] : others) {
    for (const item of group.items) {
      if (isUnderRoot(item.href) && !labels.has(item.href)) labels.set(item.href, item.label);
    }
  }

  return labels;
})();

const labelFor = (href: string, segment: string): string | null =>
  labelsByHref.get(href) ?? ACTION_LABELS[segment] ?? (/^\d+$/.test(segment) ? ID_LABEL : null);

export function Breadcrumbs() {
  // From @/i18n/navigation, so the locale prefix (ar/en) is already stripped.
  const pathname = usePathname();

  const crumbs = useMemo(() => {
    const segments = pathname.split("/").filter(Boolean);

    return segments
      .map((segment, index) => {
        const href = `/${segments.slice(0, index + 1).join("/")}`;
        return { href, linkHref: href === ROOT_HREF ? rootLinkHref : href, label: labelFor(href, segment) };
      })
      .filter(
        (crumb): crumb is { href: string; linkHref: string | null; label: string } => crumb.label !== null,
      );
  }, [pathname]);

  if (crumbs.length === 0) return null;

  return (
    <nav aria-label="المسار" className="hidden text-sm text-muted-foreground lg:block">
      <ol className="flex items-center gap-1">
        {crumbs.map((crumb, index) => {
          const isLast = index === crumbs.length - 1;
          const linkHref = isLast ? null : crumb.linkHref;

          return (
            <Fragment key={crumb.href}>
              {index > 0 ? (
                <li aria-hidden="true">
                  <ChevronRight className="h-3.5 w-3.5 rtl:rotate-180" />
                </li>
              ) : null}
              <li>
                {isLast ? (
                  <span aria-current="page" className="font-medium text-foreground">
                    {crumb.label}
                  </span>
                ) : linkHref ? (
                  <Link href={linkHref} className="transition-colors hover:text-foreground">
                    {crumb.label}
                  </Link>
                ) : (
                  <span>{crumb.label}</span>
                )}
              </li>
            </Fragment>
          );
        })}
      </ol>
    </nav>
  );
}
