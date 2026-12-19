// Web Push handlers. Loaded into the Workbox service worker via importScripts.

// Show a notification for a push. The payload carries generic copy only.
self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch (e) {
    data = {};
  }
  const title = data.title || 'Duove';
  const body = data.body || 'Something new from your partner';
  const url = data.url || '/';
  const tag = data.tag;

  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: '/pwa-192.png',
      badge: '/pwa-192.png',
      tag,
      renotify: false,
      data: { url },
    })
  );
});

// Open the right page: reuse an open Duove window when possible.
self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const rawUrl = (event.notification.data && event.notification.data.url) || '/';
  // Resolve against our origin and only allow same-origin targets.
  const target = new URL(rawUrl, self.location.origin);
  const url = target.origin === self.location.origin ? target.href : self.location.origin + '/';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      const client = clients.find((c) => 'focus' in c);
      if (client) {
        return client.focus().then((focused) => {
          if (new URL(focused.url).pathname !== target.pathname) {
            return focused.navigate(url).catch(() => focused);
          }
          return focused;
        });
      }
      return self.clients.openWindow(url);
    })
  );
});

// The app re-subscribes on next open, so nothing is done here.
self.addEventListener('pushsubscriptionchange', () => {
  // Best effort: the app re-subscribes the next time it opens.
});
