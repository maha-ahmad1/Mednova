"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Search, MessageCircle, Clock } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Link } from "@/i18n/navigation";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import type { ConsultationRequest } from "@/types/consultation";
import { formatLocalizedDate } from "@/utils/dateUtils";
import {
  type DisplayStatus,
  getDisplayStatus,
  getStatusBadge,
  getTypeIcon,
} from "@/features/consultations/utils/consultation-helpers";
import { cn } from "@/lib/utils";

// Set to false to hide the search box and ignore its term.
const SHOW_CONSULTATION_SEARCH: boolean = true;

interface ConsultationListProps {
  requests: ConsultationRequest[];
  selectedRequest: ConsultationRequest | null;
  onSelectRequest: (request: ConsultationRequest) => void;
  userRole: "patient" | "consultable" | undefined;
}

export default function ConsultationList({
  requests,
  selectedRequest,
  onSelectRequest,
  userRole,
}: ConsultationListProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<"all" | "video" | "chat">("all");
  const t = useTranslations("consultations.list");
  const locale = useLocale();
  const tStatus = useTranslations("consultations.status");
  const getStatusLabel = (status: DisplayStatus) => tStatus(status);

  const isPatient = userRole === "patient";
  const getDisplayName = (request: ConsultationRequest) =>
    isPatient
      ? request.data.consultant.full_name
      : request.data.patient.full_name;

  const filteredRequests = requests.filter((request) => {
    if (request.status === "cancelled") {
      return false;
    }

    if (activeTab === "all") return true;
    return request.type === activeTab;
  });

  const searchedRequests = filteredRequests.filter(
    (request) =>
      !SHOW_CONSULTATION_SEARCH ||
      getDisplayName(request)
        .toLowerCase()
        .includes(searchQuery.toLowerCase())
  );

  // Deduplicate requests by `id` to avoid duplicate React keys
  const uniqueRequestsMap = new Map<number, typeof requests[0]>();
  for (const req of searchedRequests) {
    if (!uniqueRequestsMap.has(req.id)) {
      uniqueRequestsMap.set(req.id, req);
    }
  }
  const uniqueRequests = Array.from(uniqueRequestsMap.values());

  return (
    <div
      className={
        selectedRequest
          ? "hidden xl:flex xl:min-h-0 xl:flex-col"
          : "block md:flex md:min-h-0 md:flex-col"
      }
    >
      <Card className="rounded-none border-0 bg-white shadow-none md:rounded-2xl md:border md:border-gray-200 md:bg-gradient-to-b md:from-white md:to-gray-50/50 md:shadow-lg md:min-h-0 md:flex-1 md:overflow-hidden">
        <CardHeader className="px-4 pt-3 pb-0 border-b-0 md:px-6 md:pt-6 md:pb-4 md:border-b md:border-gray-100">
          <CardTitle className="text-lg sm:text-xl font-bold text-gray-800 flex items-center gap-2">
            <MessageCircle className="w-5 h-5 sm:w-6 sm:h-6 text-[#32A88D]" />
            {t("title")}
            <Badge
              variant="outline"
              className="bg-[#32A88D]/10 text-[#32A88D] border-[#32A88D]/20 text-xs"
            >
              {uniqueRequests.length}
            </Badge>
          </CardTitle>
        </CardHeader>

        {/* Search (when enabled) + tabs: sticky under the app header on mobile while scrolling */}
        <div className="sticky top-0 z-10 bg-white px-4 pb-1 pt-2 md:static md:bg-transparent md:px-6 md:pt-4 md:pb-4">
          {SHOW_CONSULTATION_SEARCH && (
            <div className="relative">
              <Search className="absolute end-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                type="text"
                placeholder={
                  isPatient
                    ? t("searchPlaceholderPatient")
                    : t("searchPlaceholderConsultant")
                }
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pe-10 h-11 bg-gray-50 border-gray-200 rounded-lg md:rounded-xl focus:border-[#32A88D] focus:ring-[#32A88D] text-sm sm:text-base"
              />
            </div>
          )}

          <Tabs
            value={activeTab}
            onValueChange={(value) =>
              setActiveTab(value as "all" | "video" | "chat")
            }
            className={cn("w-full", SHOW_CONSULTATION_SEARCH && "mt-3")}
          >
            <TabsList className="grid w-full grid-cols-3 p-1 bg-gray-50 rounded-lg md:rounded-xl">
              <TabsTrigger
                value="video"
                className="text-xs sm:text-sm min-h-9 data-[state=active]:bg-[#32A88D] data-[state=active]:text-white transition-all duration-200 rounded-md md:rounded-xl py-2"
              >
                {t("tabVideo")}
              </TabsTrigger>
              <TabsTrigger
                value="chat"
                className="text-xs sm:text-sm min-h-9 data-[state=active]:bg-[#32A88D] data-[state=active]:text-white transition-all duration-200 rounded-md md:rounded-xl py-2"
              >
                {t("tabChat")}
              </TabsTrigger>
              <TabsTrigger
                value="all"
                className="text-xs sm:text-sm min-h-9 data-[state=active]:bg-[#32A88D] data-[state=active]:text-white transition-all duration-200 rounded-md md:rounded-xl py-2"
              >
                {t("tabAll")}
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        <CardContent className="p-0 md:min-h-0 md:flex-1">
          <div className="scrollbar-thin max-h-none overflow-visible px-4 pb-4 md:h-full md:overflow-y-auto md:px-0 md:pb-0">
            {uniqueRequests.length === 0 ? (
              <div className="text-center py-8 sm:py-12">
                <MessageCircle className="w-12 h-12 sm:w-16 sm:h-16 text-gray-300 mx-auto mb-3 sm:mb-4" />
                <p className="text-gray-500 text-sm sm:text-base">
                  {searchQuery ? t("noSearchResults") : t("noRequests")}
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-3 md:gap-0">
                {uniqueRequests.map((request) => {
                  const displayName = getDisplayName(request);

                  return (
                    <div
                      key={request.id}
                      role="button"
                      tabIndex={0}
                      className={`rounded-xl border border-gray-100 bg-white p-3 shadow-sm md:rounded-none md:border-x-0 md:border-t-0 md:px-4 md:py-4 md:shadow-none cursor-pointer transition-colors active:bg-gray-50 md:hover:bg-white md:hover:shadow-md group ${
                        selectedRequest?.id === request.id
                          ? "bg-gradient-to-r from-[#32A88D]/5 to-white border-s-2 md:border-s-4 border-s-primary md:shadow-md"
                          : ""
                      }`}
                      onClick={() => onSelectRequest(request)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          onSelectRequest(request);
                        }
                      }}
                    >
                      <div className="flex items-center gap-3">
                        <Avatar className="w-11 h-11 sm:w-12 sm:h-12 shrink-0 border-2 border-gray-200 group-hover:border-[#32A88D]/30 transition-colors duration-300">
                          <AvatarImage
                            src={
                              isPatient
                                ? request.data.consultant.image ||
                                  "/images/placeholder.svg"
                                : request.data.patient.image ||
                                  "/images/placeholder.svg"
                            }
                            alt={t("userImageAlt")}
                          />
                          <AvatarFallback className="bg-[#32A88D]/10 text-[#32A88D]">
                            {displayName.charAt(0)}
                          </AvatarFallback>
                        </Avatar>

                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold text-gray-800 text-sm truncate group-hover:text-[#32A88D] transition-colors duration-200 text-start">
                            {displayName}
                          </h3>
                          <span className="flex items-center gap-1 whitespace-nowrap text-xs text-gray-500 mt-0.5">
                            <Clock className="w-3 h-3" />
                            {formatLocalizedDate(request.created_at, locale)}
                          </span>
                        </div>
                      </div>

                      <div className="mt-1 flex items-center justify-between gap-2 ps-[56px] sm:ps-[60px]">
                        <Link
                          href={`/profile/consultations/${request.type}/${request.id}`}
                          className="inline-flex min-h-11 items-center py-2 text-xs font-medium text-primary hover:underline"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {t("viewFinancialDetails")}
                        </Link>

                        <div className="flex shrink-0 items-center gap-1">
                          {getTypeIcon(request.type)}
                          {getStatusBadge(
                            getDisplayStatus({
                              status: request.status,
                              financialStatus: request.data.financial_status,
                              type: request.type,
                              requestedTime: request.data.appointment?.requested_time,
                            }),
                            getStatusLabel,
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
