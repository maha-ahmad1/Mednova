"use client";
 
import React from "react";
import { useTranslations } from "next-intl";
import Image from "next/image";
import { Star, MapPin, Banknote, Stethoscope } from "lucide-react";
import { ServiceProvider } from "../types/provider";
import { ConsultationDialog } from "./ConsultationDialog";
import { CurrencyRenderer } from "./CurrencyRenderer";
import { Link } from "@/i18n/navigation";
import { getProviderSpecializationNames } from "@/features/service-provider/utils/provider-specializations";
import { getProviderProfilePath } from "@/features/service-provider/utils/providerPaths";
 
interface ProviderCardProps {
  provider: ServiceProvider;
  showLocation?: boolean;
  locationText?: string;
  showStatusBadge?: boolean;
}
 
/* =======================
   Specialties Display
======================= */
const SpecialtiesDisplay = ({
  specialtyNames,
  isTherapist,
}: {
  specialtyNames: string[];
  isTherapist: boolean;
}) => {
  const t = useTranslations("specialists.card");
  const MAX_VISIBLE = 2;
  const visible = specialtyNames.slice(0, MAX_VISIBLE);
  const hidden = specialtyNames.slice(MAX_VISIBLE);
  const hasMore = hidden.length > 0;

  const fallback = isTherapist ? t("generalSpecialty") : t("rehabCenter");
  const displayNames = specialtyNames.length > 0 ? visible : [fallback];
 
  return (
    <div className="flex items-center gap-1.5 mb-4 min-h-[28px]">
      {/* أيقونة التخصص */}
      <Stethoscope className="w-3.5 h-3.5 text-[#32A88D] flex-shrink-0" />
 
      {/* التخصصات inline مع فاصل */}
      <p className="text-sm text-gray-600 leading-tight line-clamp-1">
        {displayNames.map((name, index) => (
          <React.Fragment key={name}>
            {index > 0 && (
              <span className="mx-1.5 text-gray-300 select-none">•</span>
            )}
            <span className="font-medium text-gray-700">{name}</span>
          </React.Fragment>
        ))}
 
        {/* عرض +X بشكل نظيف */}
        {hasMore && (
          <span
            className="ms-1.5 text-[#32A88D] font-semibold cursor-help text-xs"
            title={hidden.join("، ")}
          >
            +{hidden.length}
          </span>
        )}
      </p>
    </div>
  );
};
 
/* =======================
   Provider Card
======================= */
export const ProviderCard: React.FC<ProviderCardProps> = ({ provider }) => {
  const t = useTranslations("specialists.card");
  const isTherapist = provider.type_account === "therapist";
  const rating = provider.average_rating
    ? Number(provider.average_rating)
    : 0;
 
  const specialtyNames = getProviderSpecializationNames(provider);
 
  // A missing or zero price is not shown: the API sends the real ones, we never guess.
  const toPrice = (value: string | number | null | undefined): number | null => {
    const parsed = typeof value === "string" ? Number.parseFloat(value) : value;
    return typeof parsed === "number" && Number.isFinite(parsed) && parsed > 0
      ? parsed
      : null;
  };

  const details = isTherapist ? provider.therapist_details : provider.center_details;
  const prices = {
    chatPrice: toPrice(details?.chat_consultation_price),
    videoPrice: toPrice(details?.video_consultation_price),
    currency: details?.currency || "OMR",
  };
 
  return (
    <div className="group bg-white rounded-2xl shadow-md border border-gray-100 overflow-hidden hover:shadow-xl transition-all duration-400 hover:-translate-y-1">
      
      {/* ======= الصورة ======= */}
      <div className="relative overflow-hidden">
        <Image
          src={provider.image || "/images/home/therapist.jpg"}
          width={1080}
          height={840}
          sizes="(max-width: 767px) 100vw, (max-width: 1279px) 50vw, 300px"
          alt={provider.full_name}
          className="w-full aspect-[9/7] object-cover group-hover:scale-105 transition-transform duration-500"
        />
 
        {/* الموقع */}
        <div className="absolute top-3 left-3">
          <div className="flex items-center gap-1 bg-white/90 backdrop-blur-sm text-gray-700 px-2.5 py-1 rounded-full text-xs font-medium shadow-sm">
            <MapPin className="w-3 h-3 text-[#32A88D]" />
            <span>{provider.location_details?.city || t("notSpecified")}</span>
          </div>
        </div>
 
        {/* التقييم */}
        <div className="absolute top-3 right-3">
          <div className="flex items-center gap-1 bg-black/65 backdrop-blur-sm text-white px-2.5 py-1 rounded-full text-xs">
            <Star className="w-3 h-3 fill-yellow-400 text-yellow-400" />
            <span>{rating.toFixed(1)}</span>
          </div>
        </div>
      </div>
 
      {/* ======= المحتوى ======= */}
      <div className="p-4">
 
        {/* الاسم */}
        <Link href={getProviderProfilePath(provider)}>
          <h3 className="text-lg font-bold text-gray-800 mb-1 line-clamp-1 hover:text-[#32A88D] transition-colors duration-200">
            {provider.full_name}
          </h3>
        </Link>
 
        {/* ======= التخصصات ======= */}
        <SpecialtiesDisplay
          specialtyNames={specialtyNames}
          isTherapist={isTherapist}
        />
 
        {/* ======= الأسعار ======= */}
        {(prices.chatPrice !== null || prices.videoPrice !== null) && (
          <div className="flex items-center gap-2 mb-4 bg-gray-50 rounded-xl px-3 py-2">
            <Banknote className="w-4 h-4 text-[#32A88D] flex-shrink-0" />
            <div className="flex items-center gap-3 text-sm w-full">
              {/* محادثة */}
              {prices.chatPrice !== null && (
                <div className="flex items-center gap-1">
                  <span className="text-gray-500">{t("chat")}</span>
                  <span className="font-bold text-[#32A88D]">
                    {prices.chatPrice}
                  </span>
                  <CurrencyRenderer currency={prices.currency} />
                </div>
              )}

              {prices.chatPrice !== null && prices.videoPrice !== null && (
                <span className="text-gray-200 select-none">|</span>
              )}

              {/* فيديو */}
              {prices.videoPrice !== null && (
                <div className="flex items-center gap-1">
                  <span className="text-gray-500">{t("video")}</span>
                  <span className="font-bold text-[#32A88D]">
                    {prices.videoPrice}
                  </span>
                  <CurrencyRenderer currency={prices.currency} />
                </div>
              )}
            </div>
          </div>
        )}
 
        {/* ======= الأزرار ======= */}
        <ConsultationDialog provider={provider} />
      </div>
    </div>
  );
};
