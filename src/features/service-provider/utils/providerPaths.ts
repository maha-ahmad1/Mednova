import type { ServiceProvider } from "@/features/service-provider/types/provider";

type ProviderAccountType = ServiceProvider["type_account"];

// Public profile path for a provider, without the locale prefix.
// Centers live under /centers, every other provider type under /therapists.
export function getProviderProfilePath(
  provider: Pick<ServiceProvider, "id" | "type_account">,
): string {
  return getProfileBasePath(provider.type_account) + `/${provider.id}`;
}

export function getProfileBasePath(type: ProviderAccountType | undefined): string {
  return type === "rehabilitation_center" ? "/centers" : "/therapists";
}
