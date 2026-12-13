import {language} from './locale.js'
import { classroom } from './learning.js'
const status = document.querySelector('#status'),
  download = document.querySelector('#download'),
  remove = document.querySelector('#remove')
classroom(document.querySelector('#school'), '')
async function state() {
  const ready = await caches.has('balazhan-lessons-4')
  remove.hidden = !ready
  download.hidden = ready
  let bytes = 0,
    saved = ''
  if (ready) {
    const cache = await caches.open('balazhan-lessons-4')
    const downloaded = (await cache.match('/learn.html'))?.headers.get('date')
    if (downloaded) {
      const date = new Date(downloaded)
      saved =
        ' · ' +
        date.toLocaleDateString(language()==='ru'?'ru-RU':'kk-KZ') +
        (Date.now() - date.getTime() > 30 * 86400000 ? ' · Көшірмені жаңартыңыз' : '')
    }
    for (const key of await cache.keys()) bytes += (await (await cache.match(key)).blob()).size
  }
  status.textContent =
    (navigator.onLine ? 'Желі бар' : 'Желі жоқ') +
    (ready
      ? ' · Сабақтар, саяхат және бейнесәлемдер сақталды · ' + (bytes / 1048576).toFixed(1) + ' МБ' + saved
      : ' · Сабақтар, саяхат және үш бейнесәлем сақталады. Жеке деректер сақталмайды.')
}
if ('serviceWorker' in navigator && window.caches) {
  state()
  window.onoffline = window.ononline = state
  download.onclick = async () => {
    download.disabled = true
    try {
      const reg = await navigator.serviceWorker.register('/lessons-worker.js', { scope: '/learn.html' })
      const worker = reg.installing || reg.waiting || reg.active
      if (!worker) throw Error()
      if (worker.state !== 'activated')
        await new Promise((resolve, reject) => {
          const tick = () => {
            if (worker.state === 'activated') resolve()
            if (worker.state === 'redundant') reject(Error())
          }
          worker.addEventListener('statechange', tick)
          tick()
        })
      const res = await fetch('/learning.js')
      if (!res.ok) throw Error()
      await state()
    } catch {
      status.textContent = 'Сақталмады. Желіні тексеріңіз.'
    } finally {
      download.disabled = false
    }
  }
  remove.onclick = async () => {
    const reg = await navigator.serviceWorker.getRegistration('/learn.html')
    if (reg) await reg.unregister()
    await caches.delete('balazhan-lessons-4')
    await caches.delete('balazhan-lessons-1')
    await caches.delete('balazhan-lessons-2')
    await caches.delete('balazhan-lessons-3')
    location.reload()
  }
} else {
  download.hidden = true
  status.textContent = 'Бұл браузерде тек желі арқылы қолжетімді.'
}
