/* ============================================================
 * 秋日之交 · Service Worker（离线 PWA）
 *
 * 目标：资源预下载完成后，游戏【完全离线】——哪怕断网刷新浏览器，
 *       页面本身 + 所有图片都能从缓存加载，照常打开游戏。
 *
 * 缓存策略：
 *   - 导航请求（打开页面）  → 网络优先，断网回退缓存的 index.html
 *   - 同源静态资源          → 缓存优先 + 后台更新
 *     （/assets/* 打包产物、/fonts/* 字体、图标）
 *   - 跨域图片（图床）      → 缓存优先，没缓存就联网下载并存缓存
 *     （配合 AssetLoader 的 blob 本地地址，双保险，离线一定可显示）
 * ============================================================ */

const SHELL_CACHE = 'omg-bingo-shell-v1';
const IMG_CACHE = 'omg-bingo-images-v1';

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) => cache.addAll(['/', '/index.html']))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => k !== SHELL_CACHE && k !== IMG_CACHE).map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // ── 导航请求（打开/刷新页面）：网络优先，断网回退缓存 ──
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          // 顺手把最新 index.html 写进缓存，下次离线也能用最新的
          const copy = res.clone();
          caches.open(SHELL_CACHE).then((c) => c.put('/index.html', copy));
          return res;
        })
        .catch(() =>
          caches.match('/index.html').then((r) => r || caches.match('/'))
        )
    );
    return;
  }

  // ── 同源静态资源（打包产物/字体/图标）：缓存优先 + 后台更新 ──
  const isStatic =
    url.origin === self.location.origin &&
    (url.pathname.startsWith('/assets/') ||
      url.pathname.startsWith('/fonts/') ||
      url.pathname.endsWith('.svg') ||
      url.pathname.endsWith('.ico'));

  if (isStatic) {
    event.respondWith(
      caches.match(req).then((cached) => {
        const network = fetch(req)
          .then((res) => {
            if (res && res.status === 200) {
              const copy = res.clone();
              caches.open(SHELL_CACHE).then((c) => c.put(req, copy));
            }
            return res;
          })
          .catch(() => cached);
        return cached || network;
      })
    );
    return;
  }

  // ── 跨域图片（图床 img.fastmirror.net）：缓存优先，没缓存则联网下载并存缓存 ──
  //    先试 CORS（支持时 AssetLoader 可读成 blob 用本地地址）；
  //    若图床不支持 CORS 则降级 no-cors（opaque 响应也能缓存，<img> 离线照常显示）
  if (url.origin !== self.location.origin) {
    event.respondWith(
      caches.match(req).then((cached) => {
        if (cached) return cached;
        return fetch(req, { mode: 'cors' })
          .catch(() => fetch(req, { mode: 'no-cors' }))
          .then((res) => {
            if (res && (res.status === 200 || res.type === 'opaque')) {
              const copy = res.clone();
              caches.open(IMG_CACHE).then((c) => c.put(req, copy));
            }
            return res;
          });
      })
    );
  }
});
