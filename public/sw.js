// On phones the pages come from the copy kept by src/offline.js, with or without a connection. Only its Update button changes that copy.
// Browsers look for a new version of this file by themselves, so if a kept game ever fails to start, a change here is the way to reach it.
addEventListener('fetch', e => {
  if (e.request.mode !== 'navigate') return // the update itself has to reach the site
  const page = e.request.url.replace(/index\.html(?=$|[?#])/, '')
  e.respondWith(caches.open('pixel-jet').then(c => c.match(page, { ignoreSearch: true, ignoreVary: true })).catch(() => {}).then(r => r ?? fetch(e.request)))
})
