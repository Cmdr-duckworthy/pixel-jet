// Phones keep the whole game, so it opens without a connection and stays the same version until the Update button is pressed. Computers always get the newest. See public/sw.js
const PAGES = ['./', 'privacy.html', 'terms.html', 'log.html'], button = document.getElementById('m-update'), say = t => { document.getElementById('note').textContent = t }
export const kept = () => !button.hidden

const fetchAll = c => c.addAll(PAGES.map(p => new Request(p, { cache: 'reload', signal: AbortSignal.timeout?.(90e3) }))) // all of them or none
const text = async c => (await c.match('./'))?.text()

async function keep() {
  await navigator.serviceWorker.register('sw.js')
  const c = await caches.open('pixel-jet'); if (!await c.match('./')) await fetchAll(c)
  if (navigator.standalone || matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches) navigator.storage?.persist?.().catch(() => {}) // Safari may clear a site it has not seen for a week, but not an app on the Home Screen
  button.hidden = false
}
async function update() {
  button.disabled = true; say('Looking for a new version...')
  try {
    const c = await caches.open('pixel-jet'), was = await text(c); await fetchAll(c)
    if (await text(c) !== was) return location.reload()
    say('You have the newest version.')
  } catch { say('No connection just now. The game stays as it is.') }
  button.disabled = false
}
if (matchMedia('(pointer: coarse)').matches && navigator.serviceWorker && window.caches) { button.onclick = update; keep().catch(() => {}) } // not everywhere it is shown lets it: then it is an ordinary page
