import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import axios from "axios";
import { useFetcher } from "@/hooks/useFetcher";
import type { ServiceProvider } from "@/features/service-provider/types/provider";
import { useSession } from "next-auth/react";
import { useTranslations } from "next-intl";
import { useNavigationLoader } from "@/hooks/useNavigationLoader";
import { usePathname } from "@/i18n/navigation";
import { buildLoginHref } from "@/lib/safe-redirect";
import { toast } from "sonner";
import { useConsultationTypeStore } from "@/store/ConsultationTypeStore";
import { useConsultationRequestStore } from "@/features/home/hooks/useConsultationRequestStore";
import { getProviderSpecializationLabel } from "@/features/service-provider/utils/provider-specializations";
import { ar, enUS } from "date-fns/locale";
import { format } from "date-fns";
import { slotsApi, type CheckAvailableSlotsParams } from "@/app/api/slots";
import { useAxiosInstance } from "@/lib/axios/axiosInstance";
import {
  formatTime,
  detectUserTimeZone,
  categorizeTimeSlots,
  isSlotAvailable,
  getTimeZoneLabel,
  SUPPORTED_TIME_ZONES,
} from "@/utils/timeUtils";
import {
  translateDay,
  translateSessionType,
  translateProviderType,
  getLocalizedDay,
} from "@/utils/translationUtils";

export function useBookingLogic({
  doctorId,
  patientId,
}: {
  doctorId?: string;
  patientId?: string;
}) {
  const t = useTranslations("booking.toasts");
  const tProviderCard = useTranslations("booking.providerCard");
  const { currentConsultation, clearConsultation } =
    useConsultationTypeStore();

  // doctorId comes from the URL and alone decides which provider is booked.
  // The persisted store is only trusted once it has rehydrated, and only when
  // its entry belongs to that provider.
  const [isStoreHydrated, setIsStoreHydrated] = useState(false);

  useEffect(() => {
    const { persist } = useConsultationTypeStore;
    const unsubscribe = persist.onFinishHydration(() => setIsStoreHydrated(true));
    if (persist.hasHydrated()) setIsStoreHydrated(true);
    return unsubscribe;
  }, []);

  const storedConsultation =
    isStoreHydrated && currentConsultation?.providerId === doctorId
      ? currentConsultation
      : null;

  // Drop an entry left over from another provider.
  useEffect(() => {
    if (
      isStoreHydrated &&
      currentConsultation &&
      currentConsultation.providerId !== doctorId
    ) {
      clearConsultation();
    }
  }, [isStoreHydrated, currentConsultation, doctorId, clearConsultation]);

  const [selectedDate, setSelectedDate] = useState<Date | undefined>();
  const [selectedTime, setSelectedTime] = useState<string>("");
  const [selectedTimeZone, setSelectedTimeZone] = useState<string>("");
  const [isPageLoading, setIsPageLoading] = useState(true);
  const [isLoadingSlots, setIsLoadingSlots] = useState(false);
  const [groupedSlots, setGroupedSlots] = useState({
    morning: [] as string[],
    evening: [] as string[],
  });

  const { data: session, status } = useSession();
  const { push } = useNavigationLoader();
  const pathname = usePathname();
  const axiosInstance = useAxiosInstance();

  // Id of the newest slots request; responses from older requests are ignored.
  const latestSlotsRequestRef = useRef(0);

  const {
    data: provider,
    isLoading: isLoadingProvider,
    isSuccess: isProviderLoaded,
    error: providerError,
    refetch: refetchProvider,
  } = useFetcher<ServiceProvider | null>(
    ["providerProfile", doctorId],
    doctorId ? `/api/customer/${doctorId}` : null,
    // Public endpoint (same as SpecialistProfile): guests see the provider too.
    { requiresAuth: false },
  );

  // اكتشاف المنطقة الزمنية للمستخدم عند التحميل
  useEffect(() => {
    const detectedTimeZone = detectUserTimeZone();
    setSelectedTimeZone(detectedTimeZone);
  }, []);

  const providerType =
    provider?.type_account === "therapist" ||
    provider?.type_account === "rehabilitation_center"
      ? provider.type_account
      : undefined;

  // Never guessed: undefined until the store entry or the provider says so.
  const consultantType = storedConsultation?.consultantType ?? providerType;

  const ensureDate = useCallback(
    (date: Date | string | null | undefined): Date | null => {
      if (!date) return null;

      // If already a Date object, return it
      if (date instanceof Date) {
        return isNaN(date.getTime()) ? null : date;
      }

      // If it's a string, try to convert it
      if (typeof date === "string") {
        const parsed = new Date(date);
        return isNaN(parsed.getTime()) ? null : parsed;
      }

      return null;
    },
    [],
  );

  // Slots and booking wait for consultant_type.
  const consultantTypeKnown = !!consultantType;

  // A 404 or a non-provider account (e.g. a patient) is "not found".
  const isMissingProvider =
    axios.isAxiosError(providerError) && providerError.response?.status === 404;
  const isProviderNotFound =
    isMissingProvider || (isProviderLoaded && !providerType);
  const isProviderLoadFailed =
    !!providerError && !isMissingProvider && !provider;

  // دالة لتحميل الأوقات المتاحة مع المنطقة الزمنية
  const loadAvailableSlots = useCallback(
    async (date: Date, timezone: string) => {
      // A newer call (or an early return) invalidates responses still in flight.
      const requestId = ++latestSlotsRequestRef.current;

      const validDate = ensureDate(date);
      if (
        !validDate ||
        !doctorId ||
        !consultantType
      ) {
        setGroupedSlots({ morning: [], evening: [] });
        setIsLoadingSlots(false);
        return;
      }

      setIsLoadingSlots(true);

      try {
        // تنسيق التاريخ بشكل مناسب للـ API
        const formattedDate = validDate.toISOString().split("T")[0]; // YYYY-MM-DD
        const dayName = getLocalizedDay(validDate, "en");

        // معلمات الـ API
        const params: CheckAvailableSlotsParams = {
          consultant_id: doctorId,
          consultant_type: consultantType,
          day: dayName,
          date: formattedDate,
          type_appointment: "online",
          patient_id: patientId || session?.user?.id,
          timezone: timezone,
        };


        // استدعاء الـ API الحقيقي
        const response = await slotsApi.checkAvailableSlots(axiosInstance, params);
        if (requestId !== latestSlotsRequestRef.current) return;

        if (
          response.success &&
          response.data &&
          response.data.available_slots
        ) {
          // استخدام categorizeTimeSlots المشتركة
          setGroupedSlots(categorizeTimeSlots(response.data.available_slots));
        } else {
          setGroupedSlots({ morning: [], evening: [] });
        }
      } catch {
        if (requestId !== latestSlotsRequestRef.current) return;
        setGroupedSlots({ morning: [], evening: [] });
      } finally {
        if (requestId === latestSlotsRequestRef.current) {
          setIsLoadingSlots(false);
        }
      }
    },
    [
      doctorId,
      consultantType,
      patientId,
      session?.user?.id,
      axiosInstance,
      ensureDate,
    ],
  );

  // Bumped to reload the current date's slots, e.g. after a slot turned out to be taken.
  const [slotsReloadKey, setSlotsReloadKey] = useState(0);

  // Reload when the date or timezone changes, when loadAvailableSlots changes
  // (provider loaded, consultant type, patient id or axios instance changed),
  // or when a reload is asked for.
  useEffect(() => {
    if (selectedDate && selectedTimeZone) {
      void loadAvailableSlots(selectedDate, selectedTimeZone);
      setSelectedTime(""); // إعادة تعيين الوقت المحدد
    } else {
      latestSlotsRequestRef.current += 1; // drop any response still in flight
      setIsLoadingSlots(false);
      setGroupedSlots({ morning: [], evening: [] });
    }
  }, [selectedDate, selectedTimeZone, loadAvailableSlots, slotsReloadKey]);

  // تأثير لتحديث المنطقة الزمنية للمستخدم عند التحميل
  useEffect(() => {
    if (!selectedTimeZone && provider) {
      const detectedTimeZone = detectUserTimeZone();
      setSelectedTimeZone(detectedTimeZone);
    }
  }, [provider, selectedTimeZone]);

  // The effect above reloads the slots. Calling loadAvailableSlots here too sent
  // duplicate requests, some through an old closure.
  const handleTimeZoneChange = useCallback((newTimeZone?: string) => {
    if (newTimeZone) setSelectedTimeZone(newTimeZone);
  }, []);

  const handleSelectDate = useCallback(
    (date: Date | undefined | string) => {
      if (date === undefined) {
        setSelectedDate(undefined);
      } else {
        const validDate = ensureDate(date);
        setSelectedDate(validDate || undefined);
      }
      if (date) {
        setSelectedTime(""); // إعادة تعيين الوقت عند تغيير التاريخ
      }
    },
    [ensureDate],
  );

  const handleSelectTime = useCallback((time: string) => {
    setSelectedTime(time);
  }, []);

  const { storeConsultationRequest, Loading: isSubmitting } =
    useConsultationRequestStore();

  useEffect(() => {
    const timer = setTimeout(() => setIsPageLoading(false), 1500);
    return () => clearTimeout(timer);
  }, []);

  const getEnglishDay = (date: Date): string => {
    // استخدام getLocalizedDay من المساعدين المشتركة
    return getLocalizedDay(date, "en");
  };

  const handleBooking = async () => {
    if (!selectedDate || !selectedTime) {
      toast.error(t("selectDateTime"));
      return;
    }

    if (!session?.user?.id) {
      // Come back to this booking page after signing in.
      push(buildLoginHref(pathname));
      return;
    }

    if (!doctorId) {
      toast.error(t("noConsultantId"));
      return;
    }

    if (!consultantTypeKnown) {
      toast.error(t("bookingError"));
      return;
    }

    try {
      const consultationData = {
        patient_id: session.user.id,
        consultant_id: doctorId,
        consultant_type: consultantType,
        consultant_nature: "video",
        requested_day: getEnglishDay(selectedDate),
        requested_time: `${format(selectedDate, "yyyy-MM-dd")} ${selectedTime}`,
        type_appointment: "online",
        timezone: selectedTimeZone,
      };


      const consultationResponse = await storeConsultationRequest(consultationData);

      const consultationRequestId = consultationResponse?.data?.id || consultationResponse?.id;

      push(`/payment?consultation_id=${consultationRequestId}&type=video`);

      setSelectedTime("");
      setSelectedDate(undefined);
    } catch (error) {
      // useConsultationRequestStore already shows the error toast. When the slot
      // is the problem, reload the slots; the effect above also clears the time.
      if (
        axios.isAxiosError(error) &&
        error.response?.status === 422 &&
        typeof error.response.data?.data?.requested_time === "string"
      ) {
        setSlotsReloadKey((key) => key + 1);
      }
    }
  };

  const getSpecialty = () =>
    getProviderSpecializationLabel(provider, tProviderCard("specialtyFallback"));

  const getAddress = () =>
    provider?.location_details?.formatted_address || tProviderCard("addressFallback");

  const getProviderImage = () =>
    provider?.image ||
    (consultantType === "therapist"
      ? "/default-doctor.png"
      : "/default-center.png");

  const getProviderIcon = () =>
    consultantType === "therapist" ? "Users" : "Building2";

  const formatDateArabic = (date: Date) =>
    format(date, "dd MMMM yyyy", { locale: ar });

  // حساب عدد الأوقات المتاحة
  const availableSlotsLength = useMemo(
    () =>
      groupedSlots.morning.length +
      groupedSlots.evening.length,
    [groupedSlots],
  );

  // تحويل الأوقات إلى مصفوفة مسطحة
  const availableSlots = useMemo(
    () => [
      ...groupedSlots.morning,
      ...groupedSlots.evening,
    ],
    [groupedSlots],
  );

  // دالة للتحقق من توفر الوقت المحدد
  const isSelectedTimeAvailable = useMemo(() => {
    if (!selectedTime || !selectedDate) return false;
    return isSlotAvailable(selectedTime, availableSlots, selectedDate);
  }, [selectedTime, selectedDate, availableSlots]);

  return {
    // state
    selectedDate,
    setSelectedDate: handleSelectDate,
    selectedTime,
    setSelectedTime: handleSelectTime,
    selectedTimeZone,
    setSelectedTimeZone: handleTimeZoneChange,
    timeZone: selectedTimeZone,
    setTimeZone: handleTimeZoneChange,
    sessionStatus: status,
    isPageLoading,
    isLoadingProvider,
    isLoadingSlots,
    isSelectedTimeAvailable,
    // data
    provider,
    providerType: consultantType,
    isProviderNotFound,
    isProviderLoadFailed,
    refetchProvider,
    availableSlots,
    groupedSlots,
    availableSlotsLength,
    supportedTimeZones: SUPPORTED_TIME_ZONES,
    timeZoneLabel: getTimeZoneLabel(selectedTimeZone),
    // actions
    handleBooking,
    isSubmitting,
    loadAvailableSlots,
    // utils
    getEnglishDay,
    formatDateArabic,
    getSpecialty,
    getAddress,
    getProviderImage,
    getProviderIcon,
    clearConsultation,
    // المساعدين المشتركة
    formatTime,
    translateDay,
    translateSessionType,
    translateProviderType,
    getLocalizedDay,
    detectUserTimeZone,
    getTimeZoneLabel,
  } as const;
}
