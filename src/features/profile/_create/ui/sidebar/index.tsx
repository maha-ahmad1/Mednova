"use client";

import { Link, usePathname } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { mobileBarHrefs, sidebarMenus } from "@/constants/sidebar-menu";
import { MobileNav } from "./MobileNav";
import { useSession } from "next-auth/react";
import { SidebarImageEditor } from "./SidebarImageEditor";
import { useFetcher } from "@/hooks/useFetcher";
import { useEffect, useState } from "react";
import { type UserType } from "@/features/profile/_views/hooks/useUpdateProfileImage";
import { useProfileImageStore } from "@/store/useProfileImageStore";


type TherapistProfile = {
  image?: string;
  full_name?: string;
  email?: string;
};

type CenterProfile = {
  image?: string;
  full_name?: string;
  email?: string;
};

type PatientProfile = {
  image?: string;
  full_name?: string;
  email?: string;
};

type ProfileData = TherapistProfile | CenterProfile | PatientProfile;

export function Sidebar() {
  const pathname = usePathname();
  const t = useTranslations("sidebar");
  const { data: session, status } = useSession();
  const { setImage: setStoreImage } = useProfileImageStore();
  const [image, setImage] = useState<string | null>(null);
  // const { setUser } = useUserStore();

  const userType: UserType = (session?.user?.type_account as UserType) || "patient";
  const userId = session?.user?.id;
  const menuItems =
    sidebarMenus[userType as keyof typeof sidebarMenus] || sidebarMenus.patient;

  // Pick the longest href the path starts with, so nested pages (edit, new) keep their item
  // active and "/profile" doesn't win over "/profile/programs".
  const activeHref = menuItems
    .map((item) => item.href)
    .filter((href) => pathname === href || (href !== "/" && pathname.startsWith(`${href}/`)))
    .sort((a, b) => b.length - a.length)[0];
// console.log("session:", session?.user?.full_name);
// console.log("role:", session?.user?.type_account );

  const {
    data: profileData,
    isLoading: isLoadingProfile,
    refetch,
  } = useFetcher<ProfileData>(
    ["userProfile", userId],
    `/api/customer/${userId}`
  );

  useEffect(() => {
    if (profileData?.image) {
      setImage(profileData.image);
      setStoreImage(profileData.image);
    } else if (session?.user?.image) {
      setImage(session.user.image);
      setStoreImage(session.user.image);
    }
  }, [profileData?.image, session?.user?.image, setStoreImage]);

if (status === "loading" || isLoadingProfile) {
  return (
    <div className="h-full flex flex-col">
      <div className="hidden lg:flex flex-col items-center p-6 bg-[#32A88D]/10 border-b border-gray-100 animate-pulse">
        <div className="w-20 h-20 rounded-full bg-gray-200 mb-3" />
        <div className="h-4 w-32 bg-gray-200 rounded mb-2" />
        <div className="h-3 w-28 bg-gray-200 rounded" />
      </div>

      {/* تصميم loading للموبايل */}
      <div className="lg:hidden flex items-center justify-around p-2 animate-pulse">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="w-10 h-10 bg-gray-200 rounded-full" />
        ))}
      </div>

      <nav className="hidden lg:flex flex-col gap-2 p-4 bg-white animate-pulse">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="h-10 bg-gray-200 rounded-xl" />
        ))}
      </nav>

      <div className="hidden lg:block border-t border-gray-100 p-4 animate-pulse">
        <div className="h-8 bg-gray-200 rounded-xl" />
      </div>
    </div>
  );

}

  const user = {
    name: session?.user?.full_name || t("userNamePlaceholder"),
    email: session?.user?.email || "email@example.com",
    image:
      image ||
      profileData?.image ||
      session?.user?.image ||
      "/images/placeholder.svg",
  };

return (
  <div className="h-full flex flex-col">
    <div className="hidden lg:flex flex-col items-center p-6 bg-[#32A88D]/10 border-b border-gray-100">
      <SidebarImageEditor
        currentImage={user.image}
        userType={userType}
        userId={userId}
        refetch={refetch}
      />
      <h3 className="mt-3 text-lg font-semibold text-gray-800">{user.name}</h3>
      <p className="text-sm text-gray-500">{user.email}</p>
    </div>

    <MobileNav
      items={menuItems}
      barHrefs={mobileBarHrefs[userType as keyof typeof sidebarMenus]}
      activeHref={activeHref}
    />

    <nav className="hidden bg-white p-4 lg:flex lg:flex-col lg:gap-1">
      {menuItems.map((item) => {
        const isActive = item.href === activeHref;
        const label = t(item.labelKey);
        return (
          <Link
            key={`${item.href}-${item.labelKey}`}
            href={item.href}
            className={cn(
              "flex min-h-11 items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-all duration-200",
              isActive
                ? "bg-[#32A88D]/10 font-semibold text-[#32A88D]"
                : "text-gray-600 hover:bg-[#32A88D]/10 hover:text-[#32A88D]"
            )}
            title={label}
          >
            <item.icon className="h-5 w-5 flex-shrink-0 text-[#32A88D]" />
            <span className="whitespace-nowrap">{label}</span>
          </Link>
        );
      })}
    </nav>

  </div>
);

}
