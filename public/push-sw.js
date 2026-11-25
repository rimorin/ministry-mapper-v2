// Imported by the generated service worker. Safari and Firefox show declarative
// pushes themselves; Chrome hands them here.

const readNotification = (event) => {
  try {
    const message = event.data ? event.data.json() : null;
    const notification =
      message && message.web_push === 8030 ? message.notification : message;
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
      icon: "https://assets.ministry-mapper.com/android-chrome-192x192.png",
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
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then(async (windows) => {
        const open = windows.find(
          (client) => new URL(client.url).origin === target.origin
        );
        if (open) {
          await open.focus();
          try {
            return await open.navigate(target.href);
          } catch {
            return self.clients.openWindow(target.href);
          }
        }
        return self.clients.openWindow(target.href);
      })
  );
});
