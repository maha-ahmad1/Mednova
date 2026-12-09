export interface NavLink {
  id: number;
  titleKey: string;
  link: string;
  /** Other routes that belong to this section (keeps the link active on detail pages). */
  match?: string[];
  dropdown?: DropdownItem[];
}

export interface DropdownItem {
  id: number;
  titleKey: string;
  link: string;
}

export const NavLinks: NavLink[] = [
  {
    id: 1,
    titleKey: "home",
    link: "/",
  },
  {
    id: 2,
    titleKey: "specialists",
    link: "/specialists",
    match: ["/therapists", "/centers"],
  },
  {
    id: 3,
    titleKey: "programs",
    link: "/programs",
  },
  {
    id: 4,
    titleKey: "devices",
    link: "#",
    dropdown: [
      { id: 1, titleKey: "smartGlove", link: "/smartgloves" },
      { id: 2, titleKey: "smartDevicesCatalog", link: "/smart-devices" },
    ],
  },
];

/** True when `pathname` (locale-free, from @/i18n/navigation) is inside `path`. */
export const isPathActive = (pathname: string, path: string): boolean => {
  if (!path || path === "#") return false;
  if (path === "/") return pathname === "/";
  return pathname === path || pathname.startsWith(`${path}/`);
};

/** Whether a navbar entry is the current section (its link, extra matches or dropdown items). */
export const isNavLinkActive = (pathname: string, link: NavLink): boolean =>
  [link.link, ...(link.match ?? []), ...(link.dropdown?.map((item) => item.link) ?? [])].some((path) =>
    isPathActive(pathname, path),
  );
