/* ============================================================
   KILL SWITCH — يُلغي تسجيل نفسه وينظف كل الكاش
   السبب: كان يخدّم نسخة HTML قديمة من /login قبل إصلاح method="post"
   ============================================================ */
self.addEventListener('install', (e) => { self.skipWaiting(); });

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    // 1) حذف كل الكاش
    const keys = await caches.keys();
    await Promise.all(keys.map((k) => caches.delete(k)));
    // 2) إلغاء تسجيل هذا الـ SW
    await self.registration.unregister();
    // 3) إعادة تحميل كل الصفحات المفتوحة
    const clients = await self.clients.matchAll({ type: 'window' });
    clients.forEach((c) => { try { c.navigate(c.url); } catch {} });
  })());
});

// لا نعترض أي fetch — نمرر كل شيء للشبكة
self.addEventListener('fetch', () => {});