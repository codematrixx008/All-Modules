import { useCallback, useEffect, useMemo, useState } from 'react';
import { LoginResponse } from '../types/notificationTypes';

const storageKey = 'notification-center-auth-session';

function loadStoredSession(): LoginResponse | null {
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return null;
    return JSON.parse(raw) as LoginResponse;
  } catch {
    return null;
  }
}

export function useAuthSession() {
  const [session, setSession] = useState<LoginResponse | null>(() => loadStoredSession());

  const persist = useCallback((nextSession: LoginResponse | null) => {
    if (nextSession) {
      window.localStorage.setItem(storageKey, JSON.stringify(nextSession));
    } else {
      window.localStorage.removeItem(storageKey);
    }
    setSession(nextSession);
  }, []);

  const login = useCallback((response: LoginResponse) => {
    const token = response.accessToken;

    const payload = JSON.parse(atob(token.split('.')[1]));

    const roleClaim = payload['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'];

    const roleNames = Array.isArray(roleClaim)
      ? roleClaim
      : roleClaim
        ? [roleClaim]
        : [];

    const user = {
      userId: Number(
        payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier'] ??
        payload.sub
      ),
      userName: payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name'] ?? '',
      displayName: payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name'] ?? '',
      roleNames
    };

    localStorage.setItem('notification_access_token', response.accessToken);
    localStorage.setItem('notification_expires_at', response.expiresAtUtc);
    localStorage.setItem('notification_user', JSON.stringify(user));

    setAccessToken(response.accessToken);
    setUser(user);
    setIsAuthenticated(true);
  }, []);

  const logout = useCallback(() => {
    persist(null);
  }, [persist]);

  const isExpired = useMemo(() => {
    if (!session) return true;
    return new Date(session.expiresAtUtc).getTime() <= Date.now();
  }, [session]);

  useEffect(() => {
    if (session && isExpired) {
      persist(null);
    }
  }, [isExpired, persist, session]);

  return {
    session,
    user: session?.user ?? null,
    accessToken: session?.accessToken ?? '',
    isAuthenticated: Boolean(session) && !isExpired,
    login,
    logout,
  };
}
