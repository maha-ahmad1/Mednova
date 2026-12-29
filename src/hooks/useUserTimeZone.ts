"use client";

import { useEffect, useState } from "react";
import { TimeZoneService } from "@/utils/timezoneService";

/** The browser's time zone. Empty until mounted, so requests can wait for it. */
export function useUserTimeZone() {
  const [timeZone, setTimeZone] = useState("");

  useEffect(() => {
    setTimeZone(TimeZoneService.detectUserTimeZone());
  }, []);

  return timeZone;
}
