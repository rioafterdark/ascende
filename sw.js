// ASCENDE — service worker: funciona offline e mostra as notificações de descanso.
const VERSION = 'ascende-v1.0.4';
const SHELL = [
  './', './index.html', './manifest.webmanifest', './css/app.css',
  './js/app.js', './js/state.js', './js/views.js', './js/logic.js', './js/db.js', './js/body.js',
  './js/timer.js', './js/card.js', './js/exercises.js',
  './icons/icon-180.png', './icons/icon-192.png', './icons/icon-512.png', './icons/favicon.svg'
];

self.addEventListener('install', e => {
  // cache: 'reload' ignora a cache do browser (o GitHub Pages guarda ficheiros 10 min).
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Página: rede primeiro (para receber atualizações), cache se estiver offline.
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }).then(r => { const copy = r.clone(); caches.open(VERSION).then(c => c.put('./index.html', copy)); return r; })
      .catch(() => caches.match('./index.html')));
    return;
  }
  // Ficheiros da app e letras: cache primeiro, atualiza em segundo plano.
  const same = url.origin === self.location.origin;
  const fonts = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (!same && !fonts) return;
  e.respondWith(caches.open(VERSION).then(async cache => {
    const hit = await cache.match(req);
    const net = fetch(same ? new Request(req, { cache: 'no-cache' }) : req).then(r => { if (r && (r.ok || r.type === 'opaque')) cache.put(req, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  }));
});

// ── Notificações ──
function kvGet(key) {
  return new Promise(resolve => {
    const open = indexedDB.open('ascende', 1);
    open.onupgradeneeded = () => {
      const db = open.result;
      if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv', { keyPath: 'key' });
      for (const s of ['routines', 'sessions', 'body', 'exercises']) if (!db.objectStoreNames.contains(s)) db.createObjectStore(s, { keyPath: 'id' });
    };
    open.onerror = () => resolve(null);
    open.onsuccess = () => {
      try {
        const r = open.result.transaction('kv').objectStore('kv').get(key);
        r.onsuccess = () => resolve(r.result ? r.result.value : null);
        r.onerror = () => resolve(null);
      } catch (err) { resolve(null); }
    };
  });
}

self.addEventListener('push', e => {
  e.waitUntil((async () => {
    let title = 'Descanso terminado', body = 'Bora para a próxima série.';
    const n = await kvGet('pendingNotice');
    if (n) { title = n.title || title; body = n.body || body; }
    if (e.data) { try { const j = e.data.json(); title = j.title || title; body = j.body || body; } catch (err) { /* sem dados */ } }
    await self.registration.showNotification(title, { body, tag: 'ascende-rest', renotify: true, icon: './icons/icon-192.png', badge: './icons/icon-192.png' });
  })());
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) if ('focus' in c) return c.focus();
    return self.clients.openWindow('./');
  }));
});
