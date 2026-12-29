// Service worker لأثر: يخلّي الموقع قابل للتثبيت، ويستقبل الإشعارات لاحقاً.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));
