/* =====================================================
   はちごみナビ – Service Worker
   シンプルなCache First戦略（インストール対応）
===================================================== */

const CACHE_NAME = 'hachigomi-v1';

// キャッシュするファイル一覧
const PRECACHE_URLS = [
  './',
  './index.html',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
];

/* ---------- インストール時：事前キャッシュ ---------- */
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(PRECACHE_URLS);
    })
  );
  // 新しいSWをすぐに有効化
  self.skipWaiting();
});

/* ---------- 有効化時：古いキャッシュを削除 ---------- */
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  // すべてのクライアントをすぐにこのSWで制御
  self.clients.claim();
});

/* ---------- フェッチ：Cache First（なければネット） ---------- */
self.addEventListener('fetch', (event) => {
  // chrome-extension など http/https 以外は無視
  if (!event.request.url.startsWith('http')) return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;

      // キャッシュになければネットワークから取得してキャッシュに追加
      return fetch(event.request).then((response) => {
        // 正常なレスポンスのみキャッシュ
        if (!response || response.status !== 200 || response.type !== 'basic') {
          return response;
        }
        const responseToCache = response.clone();
        caches.open(CACHE_NAME).then((cache) => {
          cache.put(event.request, responseToCache);
        });
        return response;
      }).catch(() => {
        // オフライン時はindex.htmlを返す（フォールバック）
        return caches.match('./index.html');
      });
    })
  );
});
