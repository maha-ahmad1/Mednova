import {
  LayoutDashboard,
  Users,
  Calendar,
  FileText,
  Settings,
  HelpCircle,
  Activity,
  UserPlus,
  Wallet,
  BookOpen,
  HeartPulse,
} from "lucide-react";

export const sidebarMenus = {
  patient: [
    { icon: LayoutDashboard, labelKey: "home", shortLabelKey: "short.home", href: "/" },
    { icon: UserPlus, labelKey: "myProfile", shortLabelKey: "short.profile", href: "/profile" },
    // { icon: Users, labelKey: "users", href: "/coming-soon" },
    {
      icon: Calendar,
      labelKey: "consultationRequests", shortLabelKey: "short.consultations",
      href: "/profile/consultations",
    },
    // { icon: Activity, labelKey: "sessions", href: "/coming-soon" },
    { icon: Wallet, labelKey: "financialWallet", shortLabelKey: "short.wallet", href: "/profile/financial" },
    {
      icon: BookOpen,
      labelKey: "myEnrolledPrograms", shortLabelKey: "short.programs",
      href: "/profile/my-programs",
    },
    // Home-care (Kawader) requests: patients only, so only this role's menu has it.
    { icon: HeartPulse, labelKey: "kawader", href: "/profile/kawader" },

    // { icon: FileText, labelKey: "reports", href: "/coming-soon" },
    // { icon: Settings, labelKey: "settings", href: "/coming-soon" },
    // { icon: HelpCircle, labelKey: "help", href: "/coming-soon" },
  ],

  therapist: [
    { icon: LayoutDashboard, labelKey: "home", shortLabelKey: "short.home", href: "/" },
    { icon: UserPlus, labelKey: "myProfile", shortLabelKey: "short.profile", href: "/profile" },
 {
      icon: Calendar,
      labelKey: "consultationRequests", shortLabelKey: "short.consultations",
      href: "/profile/consultations",
    },
    // { icon: Activity, labelKey: "sessions", href: "/coming-soon" },
    { icon: Wallet, labelKey: "financialWallet", shortLabelKey: "short.wallet", href: "/profile/financial" },
    { icon: BookOpen, labelKey: "myPrograms", shortLabelKey: "short.programs", href: "/profile/programs" },
    // { icon: FileText, labelKey: "reports", href: "/coming-soon" },
    // { icon: HelpCircle, labelKey: "help", href: "/coming-soon" },
  ],

  rehabilitation_center: [
    { icon: LayoutDashboard, labelKey: "home", shortLabelKey: "short.home", href: "/" },
    { icon: UserPlus, labelKey: "myProfile", shortLabelKey: "short.profile", href: "/profile" },
    {
      icon: Calendar,
      labelKey: "consultationRequests", shortLabelKey: "short.consultations",
      href: "/profile/consultations",
    },
    { icon: Wallet, labelKey: "financialWallet", shortLabelKey: "short.wallet", href: "/profile/financial" },
    { icon: BookOpen, labelKey: "myPrograms", shortLabelKey: "short.programs", href: "/profile/programs" },
    // { icon: LayoutDashboard, labelKey: "home", href: "/" },
    // { icon: Calendar, labelKey: "appointments", href: "/appointments" },
    // { icon: Users, labelKey: "patients", href: "/patients" },
    // { icon: BookOpen, labelKey: "myPrograms", href: "/profile/programs" },
    // { icon: HelpCircle, labelKey: "help", href: "/coming-soon" },
  ],
};

// Bottom bar (below lg), for menus that don't fit five columns: these show in this order and
// the rest open from "More".
export const mobileBarHrefs: Partial<Record<keyof typeof sidebarMenus, string[]>> = {
  patient: ["/", "/profile/consultations", "/profile/my-programs", "/profile"],
};
