
import { ReactNode } from "react";





export interface ApiNotification {
  id: number;
  type: string;
  data: Record<string, unknown>;
  read_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data: T;
  message?: string;
}

export interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  data: Record<string, unknown>;
  read: boolean;
  createdAt: string;
  source: 'api' | 'pusher';
}

export type NotificationType =
  // Consultation lifecycle
  | 'consultation_requested'
  | 'consultation_accepted'
  | 'consultation_active'
  | 'consultation_cancelled'
  | 'consultation_cancelled_by_consultant'
  | 'consultation_cancelled_by_patient'
  | 'consultation_completed'
  | 'consultation_updated'
  | 'consultation_cancelled_by_system'
  | 'consultation_review_window_opened'
  | 'consultation_review_window_expiring_patient'
  | 'consultation_settlement_completed_patient'
  | 'consultation_reminder_for_all'
  | 'consultation_refund_issued'
  // Account status
  | 'account_approved'
  | 'account_rejected'
  // Measurement session outcomes
  | 'measurement_completed'
  | 'measurement_cancelled_by_doctor'
  | 'measurement_stopped_by_patient'
  | 'measurement_stopped_by_therapist'
  | 'measurement_pain'
  | 'measurement_technical_error'
  | 'measurement_expired'
  | 'measurement_unknown'
  // Messaging / Social
  | 'message'
  | 'comment'
  | 'like'
  | 'follow'
  // System
  | 'system'
  | 'alert'
  | (string & {}); // escape hatch for future/unknown types — keeps literals useful

export interface NotificationsPageResult {
  notifications: Notification[];
  nextCursor: string | null;
}

export interface NotificationsQueryParams {
  limit?: number;
  cursor?: string | null;
}




export interface NotificationData {
  consultation_id?: number;
  patient_name?: string;
  video_room_link?: string;
  consultation_type?: 'chat' | 'video';
}

export interface NotificationItemProps {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  data: NotificationData;
  read: boolean;
  // createdAt: string;
  source: "api" | "pusher";
  onMarkAsRead: (id: string) => void;
  getIcon: (type: NotificationType) => ReactNode;
  getColor: (type: NotificationType) => string;
  formatTimeAgo: (dateString: string) => string;
}
