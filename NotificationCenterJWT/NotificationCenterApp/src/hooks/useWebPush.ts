import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  getWebPushConfiguration,
  subscribeWebPush,
  unsubscribeWebPush,
} from '../api/notificationApi';

const serviceWorkerUrl = '/push-sw.js';

function isWebPushSupported(): boolean {
  return typeof window !== 'undefined'
    && 'serviceWorker' in navigator
    && 'PushManager' in window
    && 'Notification' in window;
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const normalized = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(normalized);
  const output = new Uint8Array(rawData.length);

  for (let index = 0; index < rawData.length; index += 1) {
    output[index] = rawData.charCodeAt(index);
  }

  return output;
}

function detectBrowserName(userAgent: string): string {
  if (userAgent.includes('Edg/')) return 'Edge';
  if (userAgent.includes('Chrome/')) return 'Chrome';
  if (userAgent.includes('Firefox/')) return 'Firefox';
  if (userAgent.includes('Safari/')) return 'Safari';
  return 'Browser';
}

async function getServiceWorkerRegistration(): Promise<ServiceWorkerRegistration> {
  return navigator.serviceWorker.register(serviceWorkerUrl);
}

export function useWebPush(accessToken: string) {
  const supported = useMemo(() => isWebPushSupported(), []);
  const [permission, setPermission] = useState<NotificationPermission>(
    supported ? Notification.permission : 'denied'
  );
  const [isConfigured, setIsConfigured] = useState(false);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const syncSubscription = useCallback(async () => {
    if (!supported || !accessToken || Notification.permission !== 'granted') {
      return false;
    }

    setIsBusy(true);
    setErrorMessage('');

    try {
      const config = await getWebPushConfiguration(accessToken);
      setIsConfigured(config.enabled);

      if (!config.enabled || !config.publicKey) {
        setIsSubscribed(false);
        setErrorMessage('Web push is not enabled in the API configuration.');
        return false;
      }

      const registration = await getServiceWorkerRegistration();
      let subscription = await registration.pushManager.getSubscription();

      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(config.publicKey) as BufferSource,
        });
      }

      const json = subscription.toJSON();
      await subscribeWebPush(accessToken, {
        endpoint: subscription.endpoint,
        p256dh: json.keys?.p256dh || '',
        auth: json.keys?.auth || '',
        browserName: detectBrowserName(navigator.userAgent),
        deviceName: window.navigator.platform || 'Desktop',
        userAgent: navigator.userAgent,
      });

      setIsSubscribed(true);
      return true;
    } catch (error) {
      setIsSubscribed(false);
      setErrorMessage(error instanceof Error ? error.message : 'Failed to enable web push.');
      return false;
    } finally {
      setIsBusy(false);
    }
  }, [accessToken, supported]);

  const enableNotifications = useCallback(async () => {
    if (!supported) {
      setErrorMessage('This browser does not support push notifications.');
      return false;
    }

    setErrorMessage('');
    const result = await Notification.requestPermission();
    setPermission(result);

    if (result !== 'granted') {
      setIsSubscribed(false);
      setErrorMessage('Notification permission was not granted.');
      return false;
    }

    return syncSubscription();
  }, [supported, syncSubscription]);

  const detachSubscription = useCallback(async () => {
    if (!supported || !accessToken) return;

    try {
      const registration = await getServiceWorkerRegistration();
      const subscription = await registration.pushManager.getSubscription();
      if (!subscription) {
        return;
      }

      await unsubscribeWebPush(accessToken, { endpoint: subscription.endpoint });
      setIsSubscribed(false);
    } catch (error) {
      console.error('Failed to detach push subscription', error);
    }
  }, [accessToken, supported]);

  const disableNotifications = useCallback(async () => {
    if (!supported || !accessToken) return false;

    setIsBusy(true);
    setErrorMessage('');

    try {
      const registration = await getServiceWorkerRegistration();
      const subscription = await registration.pushManager.getSubscription();

      if (subscription) {
        await unsubscribeWebPush(accessToken, { endpoint: subscription.endpoint });
        await subscription.unsubscribe();
      }

      setIsSubscribed(false);
      return true;
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Failed to disable notifications.');
      return false;
    } finally {
      setIsBusy(false);
    }
  }, [accessToken, supported]);

  useEffect(() => {
    setPermission(supported ? Notification.permission : 'denied');
  }, [supported]);

  useEffect(() => {
    if (!supported || !accessToken || Notification.permission !== 'granted') {
      if (!accessToken) {
        setIsSubscribed(false);
      }
      return;
    }

    syncSubscription().catch(console.error);
  }, [accessToken, supported, syncSubscription]);

  const statusText = useMemo(() => {
    if (!supported) return 'This browser does not support service-worker push notifications.';
    if (permission === 'denied') return 'Browser notifications are blocked for this site.';
    if (permission === 'default') return 'Grant permission once, then Windows notifications can arrive outside the tab.';
    if (isSubscribed) return 'System notifications are active for this browser profile.';
    if (isConfigured) return 'Permission granted, but subscription has not been completed yet.';
    return 'Push support is available.';
  }, [isConfigured, isSubscribed, permission, supported]);

  return {
    isSupported: supported,
    permission,
    isConfigured,
    isSubscribed,
    isBusy,
    errorMessage,
    statusText,
    enableNotifications,
    disableNotifications,
    detachSubscription,
    syncSubscription,
  };
}
