import { useTranslations } from "next-intl";
import type { NormalizedProvider } from "@/utils/normalizeProvider";
import { CurrencyRenderer } from "@/features/service-provider/ui/CurrencyRenderer";

interface ServicesPricingProps {
  provider: NormalizedProvider;
}

export default function ServicesPricing({ provider }: ServicesPricingProps) {
  const t = useTranslations("specialists.publicProfile.services");
  // No real prices from the API: render nothing rather than a made-up price.
  if (provider.services.length === 0) return null;
  return (
    <div className="space-y-6 ">
      <h3 className="text-gray-500 text-sm mb-4">{t("pricesTitle")}</h3>
      <div className="space-y-4">
        {provider.services.map((service) => (
          <div
            key={service.id}
            className="flex items-center justify-between p-4 bg-gray-50 rounded-xl"
          >
            <div>
              <div className="font-semibold text-gray-800">{service.name}</div>
              <div className="text-sm text-gray-500">{service.description}</div>
            </div>
            <div className="text-end">
              <div className="flex items-center text-2xl font-bold text-[#32A88D]">
                <span className="me-1">{service.price}</span>
                <CurrencyRenderer currency={service.currency} iconClassName="w-6 h-6" />
              </div>
              {/* <div className="text-sm text-gray-500">{service.duration}</div> */}
            </div>
          </div>
        ))}
      </div>

      {/* <div className="bg-blue-50 border border-blue-100 rounded-xl p-4">
        <p className="text-sm text-blue-700 text-center">
          جميع الأسعار تشمل ضريبة القيمة المضافة ورسوم الخدمة
        </p>
      </div> */}
    </div>
  );
}
