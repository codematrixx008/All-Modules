
import {
  AdminNotificationLookups,
  AuthenticatedUser,
  CloseRequest,
  CreateBroadcastNotificationRequest,
  CreateRoleNotificationRequest,
  CreateUserNotificationRequest,
  DemoLoginUser,
  GenericNotificationActionRequest,
  LoginApiResponse,
  LoginRequest,
  LoginResponse,
  NotificationBucket,
  NotificationDetail,
  NotificationListItem,
  NotificationSummary,
  PostponeRequest,
  RegisterWebPushSubscriptionRequest,
  ResolveRequest,
  UnregisterWebPushSubscriptionRequest,
  WebPushConfiguration,
} from '../types/notificationTypes';

declare const process: {
  env: {
    REACT_APP_API_BASE_URL?: string;
  };
};

const apiBaseUrl = process.env.REACT_APP_API_BASE_URL || 'https://localhost:51682';

function buildHeaders(accessToken?: string, includeJson: boolean = false): HeadersInit {
  return {
    ...(includeJson ? { 'Content-Type': 'application/json' } : {}),
    ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
  };
}

async function readJson<T>(response: Response): Promise<T> {
  if (!response.ok) {
    throw new Error((await response.text()) || `Request failed with status ${response.status}`);
  }
  return (await response.json()) as T;
}

async function postJson<TResponse>(url: string, accessToken: string | undefined, body: unknown): Promise<TResponse> {
  const response = await fetch(url, {
    method: 'POST',
    headers: buildHeaders(accessToken, true),
    body: JSON.stringify(body),
  });

  return readJson<TResponse>(response);
}

async function simplePost(url: string, accessToken: string, body?: unknown): Promise<void> {
  const response = await fetch(url, {
    method: 'POST',
    headers: buildHeaders(accessToken, body !== undefined),
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });

  if (!response.ok) {
    throw new Error(await response.text());
  }
}

export async function getDemoLoginUsers(): Promise<DemoLoginUser[]> {
  const response = await fetch(`${apiBaseUrl}/auth/demo-users`);
  return readJson<DemoLoginUser[]>(response);
}

export async function login(request: LoginRequest): Promise<LoginApiResponse> {
  return postJson<LoginApiResponse>(`${apiBaseUrl}/auth/login`, undefined, request);
}
export async function getCurrentUser(accessToken: string): Promise<AuthenticatedUser> {
  const response = await fetch(`${apiBaseUrl}/auth/me`, {
    headers: buildHeaders(accessToken),
  });

  return readJson<AuthenticatedUser>(response);
}

export async function getNotificationSummary(accessToken: string): Promise<NotificationSummary> {
  const response = await fetch(`${apiBaseUrl}/notifications/my/summary`, {
    headers: buildHeaders(accessToken),
  });

  return readJson<NotificationSummary>(response);
}

export async function getNotificationList(
  accessToken: string,
  bucket: NotificationBucket
): Promise<NotificationListItem[]> {
  const response = await fetch(
    `${apiBaseUrl}/notifications/my/list?bucket=${encodeURIComponent(bucket)}&page=1&pageSize=25`,
    { headers: buildHeaders(accessToken) }
  );

  return readJson<NotificationListItem[]>(response);
}

export async function getNotificationDetail(
  accessToken: string,
  notificationRecipientId: number
): Promise<NotificationDetail> {
  const response = await fetch(`${apiBaseUrl}/notifications/${notificationRecipientId}`, {
    headers: buildHeaders(accessToken),
  });

  return readJson<NotificationDetail>(response);
}

export async function getBlockingNotification(accessToken: string): Promise<NotificationDetail | null> {
  const response = await fetch(`${apiBaseUrl}/notifications/my/blocking-active`, {
    headers: buildHeaders(accessToken),
  });

  if (response.status === 204) return null;
  return readJson<NotificationDetail>(response);
}

export async function getAdminNotificationLookups(accessToken: string): Promise<AdminNotificationLookups> {
  const response = await fetch(`${apiBaseUrl}/admin/notifications/lookups`, {
    headers: buildHeaders(accessToken),
  });

  return readJson<AdminNotificationLookups>(response);
}

export async function getWebPushConfiguration(accessToken: string): Promise<WebPushConfiguration> {
  const response = await fetch(`${apiBaseUrl}/webpush/config`, {
    headers: buildHeaders(accessToken),
  });

  return readJson<WebPushConfiguration>(response);
}

export async function subscribeWebPush(
  accessToken: string,
  request: RegisterWebPushSubscriptionRequest
): Promise<void> {
  await simplePost(`${apiBaseUrl}/webpush/subscribe`, accessToken, request);
}

export async function unsubscribeWebPush(
  accessToken: string,
  request: UnregisterWebPushSubscriptionRequest
): Promise<void> {
  await simplePost(`${apiBaseUrl}/webpush/unsubscribe`, accessToken, request);
}

export const markSeen = (accessToken: string, id: number) =>
  simplePost(`${apiBaseUrl}/notifications/${id}/seen`, accessToken);

export const markClicked = (accessToken: string, id: number) =>
  simplePost(`${apiBaseUrl}/notifications/${id}/clicked`, accessToken);

export const closeNotification = (accessToken: string, id: number, request: CloseRequest) =>
  simplePost(`${apiBaseUrl}/notifications/${id}/close`, accessToken, request);

export const postponeNotification = (accessToken: string, id: number, request: PostponeRequest) =>
  simplePost(`${apiBaseUrl}/notifications/${id}/postpone`, accessToken, request);

export const resolveNotification = (accessToken: string, id: number, request: ResolveRequest) =>
  simplePost(`${apiBaseUrl}/notifications/${id}/resolve`, accessToken, request);

export const runGenericAction = (
  accessToken: string,
  id: number,
  request: GenericNotificationActionRequest
) => simplePost(`${apiBaseUrl}/notifications/${id}/action`, accessToken, request);

export const createUserNotification = (
  accessToken: string,
  request: CreateUserNotificationRequest
) => postJson<{ message: string; affectedUsers: number[] }>(
  `${apiBaseUrl}/admin/notifications/dummy/user`,
  accessToken,
  request
);

export const createRoleNotification = (
  accessToken: string,
  request: CreateRoleNotificationRequest
) => postJson<{ message: string; affectedUsers: number[] }>(
  `${apiBaseUrl}/admin/notifications/dummy/role`,
  accessToken,
  request
);

export const createBroadcastNotification = (
  accessToken: string,
  request: CreateBroadcastNotificationRequest
) => postJson<{ message: string; affectedUsers: number[] }>(
  `${apiBaseUrl}/admin/notifications/dummy/broadcast`,
  accessToken,
  request
);
