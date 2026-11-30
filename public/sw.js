const CACHE_NAME = 'fitday-v1'
const OFFLINE_URLS = ['/today', '/plan', '/history', '/settings', '/manifest.json']

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(OFFLINE_URLS)).catch(() => {})
  )
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim())
})

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET') return

  const url = new URL(req.url)
  if (url.pathname.startsWith('/api/today')) {
    // Network first, fallback to cache for today's workout
    event.respondWith(
      fetch(req)
        .then((res) => {
          const clone = res.clone()
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone))
          return res
        })
        .catch(() => caches.match(req))
    )
    return
  }

  if (url.origin === self.location.origin) {
    event.respondWith(
      fetch(req).catch(() => caches.match(req))
    )
  }
})

