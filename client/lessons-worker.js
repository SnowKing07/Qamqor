const files = [
  '/learn.html',
  '/greeting-0.webm',
  '/greeting-1.webm',
  '/greeting-2.webm',
  '/learn.js',
  '/locale.js',
  '/locale-ru.js',
  '/learning.js',
  '/learning-theatre.js',
  '/style.css',
  '/care.css',
  '/care.png',
  '/scenes.png',
  '/learning.svg',
  '/learn.webmanifest',
  ...['latin', 'cyrillic', 'cyrillic-ext'].map((s) => '/noto-sans-' + s + '-wght-normal.woff2'),
]
const key = 'balazhan-lessons-4'
self.addEventListener('install', (e) =>
  e.waitUntil(
    (async () => {
      try {
        await (await caches.open(key)).addAll(files)
        await self.skipWaiting()
      } catch (err) {
        await caches.delete(key)
        throw err
      }
    })(),
  ),
)
self.addEventListener('activate', (e) =>
  e.waitUntil(
    Promise.all([
      self.clients.claim(),
      caches.delete('balazhan-lessons-1'),
      caches.delete('balazhan-lessons-2'),
      caches.delete('balazhan-lessons-3'),
    ]),
  ),
)
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url)
  if (
    url.origin === location.origin &&
    files.includes(url.pathname) &&
    !url.search &&
    e.request.method === 'GET'
  )
    e.respondWith(
      (async () => {
        const cache = await caches.open(key)
        const local = await cache.match(url.pathname)
        if (!local) return fetch(e.request)
        if (!url.pathname.endsWith('.webm'))
          return fetch(e.request)
            .then((r) => (r.ok ? r : local))
            .catch(() => local)
        const range = /^bytes=(\d+)-(\d*)$/.exec(e.request.headers.get('Range') || '')
        if (!range) return local
        const blob = await local.blob(),
          start = Number(range[1]),
          end = Math.min(Number(range[2] || blob.size - 1), blob.size - 1)
        if (start > end)
          return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + blob.size } })
        return new Response(blob.slice(start, end + 1), {
          status: 206,
          headers: {
            'Accept-Ranges': 'bytes',
            'Content-Type': 'video/webm',
            'Content-Length': String(end - start + 1),
            'Content-Range': 'bytes ' + start + '-' + end + '/' + blob.size,
          },
        })
      })(),
    )
})
