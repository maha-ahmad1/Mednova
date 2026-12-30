import { Badge } from "@/components/ui/badge"
import { MessageCircle, Video } from "lucide-react"
import type { ConsultationStatus } from "@/types/consultation"
import type { FinancialStatus } from "@/features/payment/types"
import { parseAppointmentTime } from "./appointmentTime"

export type DisplayStatus = ConsultationStatus | "awaiting_payment" | "expired"

/**
 * The status to show in a badge: a pending, unpaid consultation is waiting for the patient to pay,
 * not for approval. For display only; logic keeps reading the real status.
 */
export const getDisplayStatus = ({
  status,
  financialStatus,
  type,
  requestedTime,
}: {
  status: ConsultationStatus
  financialStatus: FinancialStatus | null | undefined
  type: string
  requestedTime: string | null | undefined
}): DisplayStatus => {
  if (status !== "pending" || financialStatus !== "unpaid") return status

  // Chat never expires.
  const startsAt = type === "video" ? parseAppointmentTime(requestedTime) : null
  return startsAt && Date.now() >= startsAt.getTime() ? "expired" : "awaiting_payment"
}

const statusVariants = {
  pending: {
    variant: "secondary" as const,
    className: "bg-amber-100 text-amber-800 border-amber-200",
  },
  accepted: {
    variant: "default" as const,
    className: "bg-green-100 text-green-800 border-green-200",
  },
  cancelled: {
    variant: "destructive" as const,
    className: "bg-red-100 text-red-800 border-red-200",
  },
  active: {
    variant: "outline" as const,
    className: "bg-blue-100 text-blue-800 border-blue-200",
  },
  completed: {
    variant: "default" as const,
    className: "bg-gray-100 text-gray-800 border-gray-200",
  },
  awaiting_payment: {
    variant: "secondary" as const,
    className: "bg-orange-100 text-orange-800 border-orange-200",
  },
  expired: {
    variant: "default" as const,
    className: "bg-gray-100 text-gray-800 border-gray-200",
  },
}

export const getStatusBadge = (
  status: DisplayStatus,
  getLabel: (status: DisplayStatus) => string,
) => {
  const config = statusVariants[status] || statusVariants.pending

  return (
    <Badge variant={config.variant} className={`text-xs border ${config.className}`}>
      {getLabel(status)}
    </Badge>
  )
}

export const getTypeIcon = (type: string) => {
  return type === "video" ? (
    <Video className="w-4 h-4 text-blue-600" />
  ) : (
    <MessageCircle className="w-4 h-4 text-green-600" />
  )
}

export const getRemainingTime = (createdAt: string) => {
  const created = new Date(createdAt)
  const now = new Date()
  const diffHours = Math.floor((now.getTime() - created.getTime()) / (1000 * 60 * 60))
  const remaining = 24 - diffHours

  return remaining > 0 ? `${remaining} ساعة ` : "منتهي"
}
