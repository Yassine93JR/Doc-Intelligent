// Réseau d'abord, cache en secours hors connexion
self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return
  event.respondWith(
    caches.open('doc-v1').then(async (cache) => {
      try {
        const response = await fetch(request)
        if (response.status === 200) cache.put(request, response.clone())
        return response
      } catch {
        return (await cache.match(request)) || Response.error()
      }
    }),
  )
})
