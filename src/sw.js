/* Service worker de Rolpi: guarda la app para abrirla sin conexión y muestra los avisos push. */
import { cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute } from 'workbox-precaching';
import { NavigationRoute, registerRoute } from 'workbox-routing';

self.skipWaiting();
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

cleanupOutdatedCaches();
precacheAndRoute(self.__WB_MANIFEST);
registerRoute(new NavigationRoute(createHandlerBoundToURL('index.html'), { denylist: [/^\/\.netlify\//] }));

const MOODS = ['alert', 'explaining', 'thinking', 'worried', 'sad', 'pleased'];

self.addEventListener('push', (event) => {
  let d = {};
  try { d = event.data ? event.data.json() : {}; } catch { d = { body: event.data && event.data.text() }; }
  const mood = MOODS.includes(d.mood) ? d.mood : 'explaining';
  event.waitUntil(self.registration.showNotification(d.title || 'Rolpi', {
    body: d.body || 'Tienes algo pendiente.',
    icon: `/rolpi-${mood}.png`,
    badge: '/icon-192.png',
    tag: d.tag || 'rolpi-pendientes',
    renotify: true,
    data: { url: d.url || '/' },
  }));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || '/';
  event.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) {
      if ('focus' in c) { await c.focus(); if ('navigate' in c) { try { await c.navigate(url); } catch { /* ya está abierta */ } } return; }
    }
    await self.clients.openWindow(url);
  })());
});
