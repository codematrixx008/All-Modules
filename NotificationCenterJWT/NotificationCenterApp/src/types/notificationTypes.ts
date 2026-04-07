export type NotificationType =
  | 'Broadcast'
  | 'Normal'
  | 'Warning'
  | 'CriticalL1'
  | 'CriticalL2'
  | 'CriticalL3';

export type NotificationRecipientStatus =
  | 'New'
  | 'Seen'
  | 'Clicked'
  | 'ActionRequired'
  | 'Postponed'
  | 'Resolved'
  | 'Closed'
  | 'Expired';

export type NotificationBucket = 'Inbox' | 'NeedsAction' | 'Postponed' | 'History';

export interface AuthenticatedUser {
  userId: number;
  userName: string;
  displayName: string;
  roleNames: string[];
}

export interface DemoLoginUser extends AuthenticatedUser {}

export interface LoginRequest {
  userName: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  expiresAtUtc: string;
  user: AuthenticatedUser;
}

export interface NotificationSummary {
  totalVisibleCount: number;
  unreadCount: number;
  needsActionCount: number;
  postponedCount: number;
  hasWarning: boolean;
  hasCritical: boolean;
  hasBlockingCritical: boolean;
  highestSeverity?: NotificationType | null;
}

export interface NotificationListItem {
  notificationRecipientId: number;
  notificationId: number;
  title: string;
  message: string;
  notificationType: NotificationType;
  deliveryStatus: NotificationRecipientStatus;
  actionComponentType: string;
  entityType?: string | null;
  entityId?: string | null;
  isBlocking: boolean;
  startUtc: string;
  endUtc?: string | null;
  createdUtc: string;
  seenUtc?: string | null;
  clickedUtc?: string | null;
  postponedUntilUtc?: string | null;
  payloadJson?: string | null;
}

export interface NotificationDetail extends NotificationListItem {
  prioritySort: number;
  closedUtc?: string | null;
  resolvedUtc?: string | null;
  lastActionCode?: string | null;
  lastActionNote?: string | null;
}

export interface PostponeRequest {
  postponedUntilUtc: string;
  note?: string;
}

export interface ResolveRequest {
  note?: string;
}

export interface CloseRequest {
  note?: string;
}

export interface GenericNotificationActionRequest {
  actionCode: string;
  note?: string;
  payloadJson?: string;
}

export interface AdminLookupUser {
  userId: number;
  userName: string;
  displayName: string;
  roleNames: string[];
}

export interface AdminLookupRole {
  roleName: string;
  userCount: number;
}

export interface AdminNotificationLookups {
  users: AdminLookupUser[];
  roles: AdminLookupRole[];
}

export interface CreateUserNotificationRequest {
  userIds: number[];
  title: string;
  message: string;
  notificationType: NotificationType;
  actionComponentType: string;
  entityType?: string | null;
  entityId?: string | null;
  prioritySort: number;
  isBlocking: boolean;
  startUtc: string;
  endUtc?: string | null;
  payloadJson?: string | null;
}

export interface CreateRoleNotificationRequest {
  roleNames: string[];
  title: string;
  message: string;
  notificationType: NotificationType;
  actionComponentType: string;
  entityType?: string | null;
  entityId?: string | null;
  prioritySort: number;
  isBlocking: boolean;
  startUtc: string;
  endUtc?: string | null;
  payloadJson?: string | null;
}

export interface CreateBroadcastNotificationRequest {
  title: string;
  message: string;
  notificationType: NotificationType;
  actionComponentType: string;
  entityType?: string | null;
  entityId?: string | null;
  prioritySort: number;
  isBlocking: boolean;
  startUtc: string;
  endUtc?: string | null;
  payloadJson?: string | null;
}

export interface WebPushConfiguration {
  enabled: boolean;
  publicKey: string;
  subject: string;
}

export interface RegisterWebPushSubscriptionRequest {
  endpoint: string;
  p256dh: string;
  auth: string;
  deviceName?: string | null;
  browserName?: string | null;
  userAgent?: string | null;
}

export interface UnregisterWebPushSubscriptionRequest {
  endpoint: string;
}

export interface LoginApiResponse {
  isSuccessful: boolean;
  data: LoginResponse;
}