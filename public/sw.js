const CACHE_NAME = 'midnight-wishes-v1'

self.addEventListener('install', event => {
  const appShell = new URL('./', self.registration.scope)
  const coreFiles = [
    appShell.href,
    new URL('index.html', appShell).href,
    new URL('manifest.webmanifest', appShell).href,
    new URL('icons/icon-192.png', appShell).href,
    new URL('icons/icon-512.png', appShell).href,
  ]
  event.waitUntil(
    caches.open(CACHE_NAME).then(async cache => {
      await cache.addAll(coreFiles)
      const shellResponse = await fetch(new URL('index.html', appShell))
      const shellHtml = await shellResponse.text()
      const startupAssets = [...shellHtml.matchAll(/(?:src|href)="([^"]+\.(?:js|css))"/g)]
        .map(match => new URL(match[1], appShell).href)
      await cache.addAll(startupAssets)
    })
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key.startsWith('midnight-wishes-') && key !== CACHE_NAME).map(key => caches.delete(key))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', event => {
  const request = event.request
  const requestUrl = new URL(request.url)
  if (request.method !== 'GET' || requestUrl.origin !== self.location.origin) return
  if (requestUrl.pathname.endsWith('/sw.js')) return

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).then(response => {
        if (response.ok) return response
        return caches.match(new URL('index.html', self.registration.scope)).then(cached => cached || response)
      }).catch(async () => {
        const cached = await caches.match(request)
        return cached || caches.match(new URL('index.html', self.registration.scope))
      }),
    )
    return
  }

  if (requestUrl.pathname.includes('/assets/')) {
    event.respondWith(
      caches.match(request).then(cached => {
        if (cached) return cached
        return fetch(request).then(response => {
          if (response.ok) {
            const copy = response.clone()
            void caches.open(CACHE_NAME).then(cache => cache.put(request, copy))
          }
          return response
        })
      }),
    )
  }
})
