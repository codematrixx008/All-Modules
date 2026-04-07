self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('push', (event) => {
  if (!event.data) {
    return;
  }

  let payload = {};
  try {
    payload = event.data.json();
  } catch (error) {
    payload = { title: 'Notification Center', message: event.data.text() };
  }

  const title = payload.title || 'Notification Center';
  const actionUrl = payload.actionUrl || '/';
  const notificationType = payload.notificationType || 'Normal';
  const isBlocking = Boolean(payload.isBlocking);

  const options = {
    body: payload.message || '',
    tag: payload.tag || `${notificationType}:${title}`,
    requireInteraction: isBlocking || /^Critical/i.test(notificationType),
    data: {
      url: actionUrl,
      notificationType,
      entityType: payload.entityType || null,
      entityId: payload.entityId || null,
    },
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const targetUrl = event.notification?.data?.url || '/';

  event.waitUntil((async () => {
    const allClients = await clients.matchAll({
      type: 'window',
      includeUncontrolled: true,
    });

    for (const client of allClients) {
      if ('focus' in client) {
        await client.focus();
        if ('navigate' in client) {
          await client.navigate(targetUrl);
        }
        return;
      }
    }

    if (clients.openWindow) {
      await clients.openWindow(targetUrl);
    }
  })());
});
