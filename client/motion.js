// Only foreground routes show the veil. Background synchronisation never starts it.
const veil = document.getElementById('routeWait')
const root = document.getElementById('root')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
let retry,
  loading = 0,
  lastPage = '',
  ended = false
function label() {
  veil.querySelector('strong').textContent = /^\/(balazhan|group)/.test(location.pathname)
    ? 'Balazhan'
    : 'Qamqor'
}
function hide() {
  if (!veil) return
  clearTimeout(retry)
  veil.classList.remove('isWaiting', 'delayed')
  root.removeAttribute('aria-busy')
  ended = true
}
export function waitForPage() {
  if (!veil) return () => {}
  const sequence = ++loading
  label()
  clearTimeout(retry)
  retry = setTimeout(() => veil.classList.add('delayed'), 7000)
  veil.classList.add('isWaiting')
  root.setAttribute('aria-busy', 'true')
  return () => {
    if (sequence === loading) hide()
  }
}
export function reveal(panel) {
  if (!panel || reduced.matches || !panel.animate) return
  panel.animate(
    [
      { opacity: 0.45, translate: '0 6px' },
      { opacity: 1, translate: '0 0' },
    ],
    { duration: 215, easing: 'cubic-bezier(.18,.7,.22,1)' },
  )
}
if (veil && root) {
  label()
  const observe = () => {
    const main = root.querySelector('main')
    if (!main && !root.matches('.error') && !root.querySelector('[role=alert]')) return
    if (!ended) hide()
    if (!main) return
    const key =
      location.pathname +
      '|' +
      (new URLSearchParams(location.search).get('page') || '') +
      '|' +
      (main.querySelector('h1')?.textContent || '')
    if (lastPage !== key) {
      lastPage = key
      reveal(main)
    }
  }
  new MutationObserver(observe).observe(root, { childList: true, subtree: true })
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) {
      loading++
      hide()
    }
  })
  window.addEventListener('pagehide', () => {
    loading++
    hide()
  })
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href]')
    if (
      !link ||
      e.defaultPrevented ||
      e.ctrlKey ||
      e.metaKey ||
      e.shiftKey ||
      e.altKey ||
      e.button !== 0 ||
      link.target ||
      link.hasAttribute('download')
    )
      return
    const next = new URL(link.href, location.href)
    if (next.origin !== location.origin || next.hash || link.hasAttribute('data-nav')) return
    const stop = waitForPage()
    setTimeout(stop, 9000)
  })
}
