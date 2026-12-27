"use client";

import React from "react";
import { useParams } from "next/navigation";
import { useSession } from "next-auth/react";
import BookingPage from "@/features/consultationtype/video/ui/BookingPage";
import Navbar from "@/shared/ui/components/Navbar/Navbar";

export default function AppointmentPage() {
  // The URL is the single source of truth for which provider is booked.
  const { doctorId } = useParams<{ doctorId: string }>();
  const { data: session } = useSession();

  return (
    <>
      <Navbar variant="landing" />
      <BookingPage doctorId={doctorId} patientId={session?.user?.id} />
    </>
  );
}
