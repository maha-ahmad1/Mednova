import { redirect } from "@/i18n/navigation";

export default async function SmartGlovesRedirectPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  redirect({ href: "/smart-devices", locale });
}
