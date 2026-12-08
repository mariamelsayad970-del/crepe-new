/* كريب نيو – Service Worker
   غيّر رقم النسخة (VER) كل ما ترفع تحديث كبير عشان الكاش يتجدد */
const VER = 'crepenew-v1';
const SHELL = ['./', './index.html', './manifest.webmanifest',
  './icons/icon-192.png', './icons/icon-512.png', './icons/maskable-512.png',
  './icons/apple-touch-icon.png', './icons/favicon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VER).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(ks => Promise.all(ks.filter(k => k !== VER).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // لا تتدخل في طلبات الشكاوى (ntfy / telegram / formsubmit)
  if (/ntfy\.sh|telegram\.org|formsubmit\.co/.test(url.hostname)) return;

  // الصفحة نفسها: الأحدث من النت، ولو مفيش نت من الكاش
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(r => {
        const copy = r.clone();
        caches.open(VER).then(c => c.put('./index.html', copy));
        return r;
      }).catch(() => caches.match('./index.html'))
    );
    return;
  }

  // الباقي (أيقونات + خطوط جوجل): من الكاش أولًا وبعدين النت
  e.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(r => {
      if (r.ok || r.type === 'opaque') {
        const copy = r.clone();
        caches.open(VER).then(c => c.put(req, copy));
      }
      return r;
    }).catch(() => hit))
  );
});
