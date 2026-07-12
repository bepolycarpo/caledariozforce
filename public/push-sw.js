// ZForce push notifications service worker
// Handles incoming Web Push messages only. Not an app-shell cache.

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

// Fallback: se o navegador acorda o SW mas não entregou payload (raro em Android),
// ainda mostramos algo pra manter a permissão viva e alertar o usuário.
self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { title: "ZForce", body: event.data ? event.data.text() : "" };
  }
  const title = data.title || "ZForce";
  const options = {
    body: data.body || "",
    icon: data.icon || "/icon-512.png",
    badge: data.badge || "/icon-512.png",
    tag: data.tag || "zforce",
    renotify: true,
    data: { url: data.url || "/" },
    vibrate: [80, 40, 80],
    requireInteraction: false,
  };
  // Precisa retornar a promise pra não morrer em background no Android
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || "/";
  event.waitUntil(
    (async () => {
      const allClients = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });
      // Se já existe aba do app aberta, foca ela e navega se preciso
      for (const c of allClients) {
        try {
          const u = new URL(c.url);
          if (u.origin === self.location.origin) {
            await c.focus();
            if (u.pathname + u.search !== targetUrl && targetUrl !== "/") {
              try { await c.navigate(targetUrl); } catch { /* noop */ }
            }
            return;
          }
        } catch { /* noop */ }
      }
      await self.clients.openWindow(targetUrl);
    })(),
  );
});
