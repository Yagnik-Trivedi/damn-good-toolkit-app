// Lets the app open without internet. src/ui/offline.ts decides what is saved; this file only hands it out.
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))

self.addEventListener('fetch', (e) => {
  const { origin, pathname } = new URL(e.request.url)
  // AI models have a store of their own, in src/engine/ai.ts.
  if (e.request.method !== 'GET' || origin !== location.origin || /^\/(api|models)\//.test(pathname) || pathname === '/files.json') return
  e.respondWith(answer(e.request, pathname))
})

async function answer(request, pathname) {
  const cache = await caches.open('app'), key = pathname
  const saved = () => cache.match(key, { ignoreVary: true })
  // Names in assets carry a fingerprint, so a saved copy is never out of date. Everything else is asked for first.
  if (pathname.startsWith('/assets/')) {
    const have = await saved()
    if (have) return have
  }
  try {
    const response = await fetch(request)
    if (response.ok && response.type === 'basic' && response.status === 200) cache.put(key, response.clone()).catch(() => {})
    return response
  } catch (error) {
    const have = await saved()
    if (have) return have
    throw error
  }
}
