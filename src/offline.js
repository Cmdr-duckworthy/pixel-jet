// Phones keep the whole game, so it opens without a connection and stays the same version until the Update button is pressed. Computers always get the newest. See public/sw.js
const PAGES = ['./', 'privacy.html', 'terms.html', 'log.html'], button = document.getElementById('m-update'), say = t => { document.getElementById('note').textContent = t }
export const kept = () => !button.hidden

const version = document.querySelector('[name=version]')?.content, at = new Date(version); if (+at) document.getElementById('m-version').textContent = 'Version ' + at.toLocaleString('en-AU', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })

async function fetchAll(c) { // nothing is kept until all of it is here. The site's own servers can hand out the old page for ten minutes after a release, but not at an address they have not seen
  const all = await Promise.all(PAGES.map(async p => { const r = await fetch(`${p}?new=${Date.now()}`, { cache: 'reload', signal: AbortSignal.timeout?.(90e3) }); if (!r.ok) throw r.status; return r.text() }))
  await Promise.all(all.map((t, i) => c.put(PAGES[i], new Response(t, { headers: { 'Content-Type': 'text/html; charset=utf-8' } }))))
  return all[0]
}

async function keep() {
  await navigator.serviceWorker.register('sw.js')
  const c = await caches.open('pixel-jet'); if (!await c.match('./')) await fetchAll(c)
  if (navigator.standalone || matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches) navigator.storage?.persist?.().catch(() => {}) // Safari may clear a site it has not seen for a week, but not an app on the Home Screen
  button.hidden = false
}
async function update() {
  button.disabled = true; say('Looking for a new version...')
  try {
    if (!(await fetchAll(await caches.open('pixel-jet'))).includes(version)) return location.reload() // against the game that is running, not the kept one: they differ if a reload once went wrong
    say('You have the newest version.')
  } catch (e) { window.note?.(`update failed: ${e?.message ?? e}`); say(navigator.onLine ? 'The site could not be reached. The game stays as it is.' : 'No connection just now. The game stays as it is.') }
  button.disabled = false
}
if (matchMedia('(pointer: coarse)').matches && navigator.serviceWorker && window.caches) { button.onclick = update; keep().catch(() => {}) } // not everywhere it is shown lets it: then it is an ordinary page
