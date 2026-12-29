import { format } from "date-fns";
import { ar, enUS } from "date-fns/locale";

// `requested_time` is "Y-m-d H:i" and the backend has already converted it to the zone sent as
// `current_time_zone`. It is read as local wall-clock time; never convert it again here.
const APPOINTMENT_TIME_PATTERN = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/;

export const parseAppointmentTime = (value: string | null | undefined): Date | null => {
  const match = value?.match(APPOINTMENT_TIME_PATTERN);
  if (!match) return null;
  const [, year, month, day, hours, minutes] = match.map(Number);
  return new Date(year, month - 1, day, hours, minutes);
};

/** The day name comes from the converted date: `requested_day` can be a day off. */
export const formatAppointmentTime = (value: string | null | undefined, locale: string) => {
  const date = parseAppointmentTime(value);
  if (!date) return null;
  const options = { locale: locale === "ar" ? ar : enUS };
  return {
    dayName: format(date, "EEEE", options),
    date: format(date, "d MMMM yyyy", options),
    time: format(date, "HH:mm"),
  };
};
