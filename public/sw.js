/* Radar Ilmu Saham — service worker (luar talian + muat pantas).
 * - Fail statik berhash (assets/, _next/static/, fon, ikon): cache dahulu.
 * - Halaman (navigasi): rangkaian dahulu, cache jika luar talian.
 * - Data langsung (/api, Yahoo, TradingView): rangkaian sahaja — tidak dicache.
 * Laluan relatif supaya berfungsi di akar domain atau sub-laluan. */
const VERSION = "ris-v1";
const SHELL = ["./", "./index.html", "./manifest.webmanifest", "./icons/icon-192.png", "./icons/apple-touch-icon.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL).catch(() => {})).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

const isStatic = (url) => /\/(assets|_next\/static|icons)\//.test(url.pathname) || /\.(woff2?|png|svg|css|js)$/.test(url.pathname);

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // data luar: terus ke rangkaian
  if (url.pathname.includes("/api/")) return; // data langsung tidak dicache

  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(VERSION).then((c) => c.put("./index.html", copy));
          return res;
        })
        .catch(() => caches.match("./index.html").then((r) => r || caches.match("./"))),
    );
    return;
  }

  if (isStatic(url)) {
    e.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(VERSION).then((c) => c.put(req, copy));
            }
            return res;
          }),
      ),
    );
  }
});
