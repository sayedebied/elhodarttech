"use strict";

const CACHE_VERSION = "7.0";
const CACHE_NAME = `elhodarttech-v${CACHE_VERSION}`;

const PRECACHE_URLS = [
  "./",
  "./index.html",
  "./contact.html",
  "./payment.html",
  "./manifest.json",
  "./contact.vcf",
  `./style.css?v=${CACHE_VERSION}`,
  `./settings.js?v=${CACHE_VERSION}`,
  `./analytics.js?v=${CACHE_VERSION}`,
  `./site-common.js?v=${CACHE_VERSION}`,
  `./index.js?v=${CACHE_VERSION}`,
  `./contact.js?v=${CACHE_VERSION}`,
  `./payment.js?v=${CACHE_VERSION}`,
  "./client_assets/logo/ultimate-avatar-hero.webp",
  "./client_assets/logo/favicon-64x64.png",
  "./client_assets/logo/favicon-32x32.png",
  "./client_assets/logo/apple-touch-icon.png",
  "./instapay_logo.webp",
  "./vodafone_cash_logo.webp",
  "./cib_bank_logo.webp"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  const isCodeOrDoc =
    request.mode === "navigate" ||
    /\.(?:html|js|css|json|vcf)$/i.test(url.pathname) ||
    url.pathname.endsWith("/");

  if (isCodeOrDoc) {
    // Network-First لملفات HTML و JS و CSS
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => caches.match(request).then((cached) => cached || caches.match("./index.html")))
    );
    return;
  }

  // Stale-While-Revalidate للصور والأيقونات
  event.respondWith(
    caches.match(request).then((cached) => {
      const fetchPromise = fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => cached);

      return cached || fetchPromise;
    })
  );
});
