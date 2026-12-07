// Imported by the generated service worker. Safari and Firefox show declarative
// pushes themselves; Chrome hands them here.

const readNotification = (event) => {
  try {
    const message = event.data ? event.data.json() : null;
    const notification =
      message && message.web_push === 8030 && message.notification;
    return notification && notification.title ? notification : null;
  } catch {
    return null;
  }
};

self.addEventListener("push", (event) => {
  const notification = readNotification(event);
  if (!notification) return;
  event.waitUntil(
    self.registration.showNotification(notification.title, {
      body: notification.body,
      tag: notification.tag,
      lang: notification.lang,
      icon: "https://assets.ministry-mapper.com/brand/304622786f/pwa-192x192.png",
      badge:
        "https://assets.ministry-mapper.com/brand/304622786f/badge-96x96.png",
      data: { navigate: notification.navigate }
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const navigate = event.notification.data && event.notification.data.navigate;
  if (!navigate) return;
  const target = new URL(navigate, self.location.origin);
  if (target.origin !== self.location.origin) return;
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true
      });
      const open = windows.find(
        (client) => new URL(client.url).origin === target.origin
      );
      if (open) {
        try {
          await open.focus();
          return await open.navigate(target.href);
        } catch {
          // A window that cannot be moved to the map gives way to a new one.
        }
      }
      return self.clients.openWindow(target.href);
    })()
  );
});
