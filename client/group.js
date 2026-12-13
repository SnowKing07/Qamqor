import {localize} from './locale.js'
import { lessons, scale, speak, pain, faces, classroom } from './learning.js'
const feedback = {
  review: 'Мысалды тағы бір рет оқып көр.',
  example: 'Алдымен бірінші тапсырманы бірге талдайық.',
  great: 'Жарайсың! Келесі сабаққа өте аласың.',
}
export async function staff(node, api, esc, children) {
  let events = [],
    from = '',
    place = ''
  const offset = (date, n) => new Date(Date.parse(date) + n * 86400000).toISOString().slice(0, 10)
  function schedule() {
    const slot = node.querySelector('#eventList')
    if (!slot) return
    const visible = events
      .filter(
        (x) =>
          (!from || (x.time.slice(0, 10) >= from && x.time.slice(0, 10) <= offset(from, 6))) &&
          (!place || x.place === place),
      )
      .sort((a, b) => a.time.localeCompare(b.time))
    slot.innerHTML =
      `<p role="status">${from ? from + ' — ' + offset(from, 6) : 'Барлық күндер'} · ${visible.length} іс-шара</p>` +
      visible
        .map(
          (n) =>
            `<article class="eventItem"><time>${esc(n.time.slice(0, 10).split('-').reverse().join('.'))}<b>${esc(n.time.slice(11, 16))}</b></time><div><b>${esc(n.title)}</b><p>${esc(n.place)} · ${esc(n.host)} · ${n.capacity} орын · ${n.minutes || 45} мин</p></div><div><button data-room="reschedule" data-id="${n.id}">Өзгерту</button> <button data-room="cancel" data-id="${n.id}">Болдырмау</button></div></article>`,
        )
        .join('')
  }
  function checkTime(form) {
    const v = Object.fromEntries(new FormData(form))
    const start = Date.parse(v.time + '+05:00')
    const norm = (s) => s.trim().replace(/\s+/g, ' ').toLowerCase()
    const conflict = events.find((n) => {
      const a = Date.parse(n.time + '+05:00')
      return (
        n.id !== v.id &&
        a < start + Number(v.minutes) * 60000 &&
        start < a + (n.minutes || 45) * 60000 &&
        (norm(n.place) === norm(v.place) || norm(n.host) === norm(v.host))
      )
    })
    form.querySelector('output').textContent = conflict
      ? 'Уақыт сәйкес келмейді · ' +
        conflict.title +
        ' · ' +
        conflict.time.slice(11, 16) +
        ' · ' +
        conflict.place +
        ' · ' +
        conflict.host
      : ''
    form.querySelector('button').disabled = !!conflict
    return !conflict
  }
  node.oninput = (e) => {
    if (e.target.form?.dataset.roomForm === 'event') checkTime(e.target.form)
  }
  node.onchange = (e) => {
    if (e.target.id === 'weekFrom') from = e.target.value
    if (e.target.id === 'roomPlace') place = e.target.value
    schedule()
  }
  const send = async (body = {}) => {
    try {
      const r = await api('group', 'POST', body)
      if (!node.isConnected) return
      events = r.events || []
      node.innerHTML = `<h1>Топ пен планшеттер</h1><p>Оқу сеансы · Құрылғы жабылғанда «Шығу» түймесін басыңыз. Сервер қайта іске қосылса, топ сеансы аяқталады.</p>
 <section class="panel"><h2>${r.code && r.expires > Date.now() ? 'Код · ' + r.code : 'Balazhan-ға кіру'}</h2><button class="primary" data-room="issue">Жаңа код · 60 минут</button>
 ${r.code ? '<button data-room="revoke">Кодты тоқтату</button>' : ''} <a href="/group" target="_blank">Кіру беті</a> · Басқа құрылғыда немесе жеке терезеде ашыңыз.</section>`
      if (!r.seats) return
      if (!events.some((x) => x.place === place)) place = ''
      node.innerHTML += `<section class="panel"><h2>Оқу барысы</h2><button data-room="refresh">Жаңарту</button>
 <form data-room-form="lesson"><label>Топқа сабақ<select name="lesson">${Object.entries(lessons)
   .map(([k, l]) => `<option value="${k}" ${r.lesson === k ? 'selected' : ''}>${l[1]}</option>`)
   .join('')}</select></label><button>Тапсырма беру</button></form>
 ${r.seats
   .map(
     (
       s,
     ) => `<form class="row" data-room-form="assign"><input type="hidden" name="symbol" value="${s.symbol}"><b>${s.symbol}</b> ${lessons[s.lesson]?.[1] || ''} · ${{ started: 'Бастады', done: 'Аяқтады', question: 'Сұрағы бар' }[s.result] || 'Сабақ ашылмады'}
 <label>Орын<select name="child" required><option value="">Таңдаңыз</option>${children.map((c) => `<option value="${c.key}" ${s.child === c.key ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label><button>Растау</button><button type="button" data-room="remove" data-symbol="${s.symbol}">Сеансты жабу</button></form>${
   s.lesson
     ? `<form data-room-form="feedback" class="row"><input name="symbol" type="hidden" value="${s.symbol}"><label>Мұғалімнің жауабы · ${s.symbol}<select name="feedback">${Object.entries(
         feedback,
       )
         .map(
           ([k, label]) => `<option value="${k}" ${s.feedback === k ? 'selected' : ''}>${label}</option>`,
         )
         .join('')}</select></label><button>Жауап беру</button></form>`
     : ''
 }`,
   )
   .join('')}</section>
 <section class="panel"><h2>Топқа қажет заттар</h2><form data-room-form="need"><label>Атауы, саны, басымдығы және жауапты адам<input name="title" maxlength="120" required placeholder="Қарындаш · 12 дана · бүгін · Сара"></label><button>Қосу</button></form>${r.needs.map((n) => `<p>${esc(n.title)} <button data-room="done" data-id="${n.id}">${n.done ? '✓ Қайтару' : 'Орындалды'}</button></p>`).join('')}</section>
 <section class="panel"><h2>Іс-шаралар мен еріктілер</h2>
 <div class="scheduleFilters"><label>Аптаның бірінші күні<input id="weekFrom" type="date" min="2000-01-01" max="2099-12-24" value="${from}"></label><label>Бөлме<select id="roomPlace"><option value="">Барлығы</option>${[...new Set(events.map((e) => e.place))].map((x) => `<option ${x === place ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label></div>
 <div class="choices"><button data-week="-7">← Апта</button><button data-week="0">Бүгіннен</button><button data-week="7">Апта →</button><button data-week="all">Барлығы</button></div>
 <div id="eventList"></div><h3>Іс-шараны жоспарлау</h3><form data-room-form="event"><input type="hidden" name="id"><label>Орын саны<input name="capacity" type="number" min="1" max="99" required value="6"></label><label>Іс-шара<input required name="title"></label><label>Уақыт<input type="datetime-local" required name="time"></label><label>Ұзақтығы (минут)<input name="minutes" type="number" required min="1" max="480" value="45"></label><label>Бөлме<input required name="place"></label><label>Жүргізуші<input required name="host"></label><output role="alert"></output><button>Жоспарлау</button></form></section>`
      schedule()
    } catch (e) {
      alert(localize(e.message))
    }
  }
  node.onclick = (e) => {
    const step = e.target.dataset.week
    if (step) {
      const today = new Date(Date.now() + 18000000).toISOString().slice(0, 10)
      from = step === 'all' ? '' : step === '0' ? today : offset(from || today, Number(step))
      node.querySelector('#weekFrom').value = from
      schedule()
      return
    }
    const b = e.target.closest('[data-room]')
    if (b?.dataset.room === 'reschedule') {
      const event = events.find((x) => x.id === b.dataset.id),
        form = node.querySelector('[data-room-form=event]')
      for (const [k, v] of Object.entries(event)) form.elements.namedItem(k).value = v
      form.elements.namedItem('minutes').value = event.minutes || 45
      checkTime(form)
      form.elements.namedItem('time').focus()
      return
    }
    if (b) send({ action: b.dataset.room, id: b.dataset.id, symbol: b.dataset.symbol })
  }
  node.onsubmit = (e) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.target.dataset.roomForm === 'event') {
      if (!checkTime(e.target)) return
      from = ''
      place = ''
    }
    send({ action: e.target.dataset.roomForm, ...Object.fromEntries(new FormData(e.target)) })
  }
  await send()
}
export function groupEntry(root, api, esc, user) {
  root.innerHTML = `<main class="bal group"><span class="langSlot"></span><a href="/">← Balazhan</a><div class="qart foal"></div><h1>Топқа кіру</h1>
 ${user ? '<p>Ортақ планшетке өту үшін жеке кабинеттен шығыңыз.</p><button id="leave">Шығу</button>' : '<form id="joinGroup"><label>Отбасы, топ немесе палата коды<input name="code" autocomplete="off" required maxlength="10" minlength="8"></label><button class="primary">Кіру</button></form><div id="symbols"></div>'}<p role="status"></p><a href="/learn.html">Кодсыз сабақ оқу →</a></main>`
  const status = (msg) => (root.querySelector('[role=status]').textContent = msg)
  if (user) {
    root.querySelector('#leave').onclick = async () => {
      await api('logout', 'POST')
      location.reload()
    }
    return
  }
  let idle, timer
  const finish = async () => {
    clearTimeout(idle)
    clearTimeout(timer)
    clearInterval(interval)
    window.speechSynthesis?.cancel()
    root.replaceChildren()
    document.querySelector('#timeout')?.remove()
    try {
      await send('exit')
    } finally {
      location.replace('/group')
    }
  }
  function activity() {
    if (!token) return
    clearTimeout(idle)
    clearTimeout(timer)
    document.querySelector('#timeout')?.remove()
    idle = setTimeout(() => {
      const d = document.createElement('dialog')
      d.id = 'timeout'
      d.innerHTML = '<h2>Сеанс 30 секундтан кейін жабылады</h2><button>Жалғастыру</button>'
      document.body.append(d)
      d.showModal()
      d.querySelector('button').onclick = activity
      timer = setTimeout(finish, 30000)
    }, 270000)
  }
  root.addEventListener('pointerdown', activity)
  root.addEventListener('keydown', activity)
  let code = '',
    token = '',
    symbol = '',
    level = -1,
    interval,
    request
  const send = (action, b = {}) => api('group', 'POST', { action, code, token, ...b })
  const form = root.querySelector('form')
  form.onsubmit = async (e) => {
    e.preventDefault()
    e.stopPropagation()
    try {
      code = form.elements.code.value.trim().toUpperCase()
      if (code.startsWith('K')) {
        const { familyEntry } = await import('./family-seat.js')
        await familyEntry(root, api, esc, code)
        return
      }
      const data = await send('list')
      status('Бос белгіні таңда')
      root.querySelector('#symbols').innerHTML =
        data.symbols.map((s) => `<button data-seat="${s}">${s}</button>`).join('') || 'Бос орын жоқ'
    } catch (err) {
      status(err.message)
    }
  }
  const refresh = async () => {
    try {
      const r = await send('refresh')
      root.querySelector('#assignment').textContent = r.lesson
        ? 'Топтың сабағы · ' + lessons[r.lesson][1]
        : ''
      root.querySelector('#feedback').textContent = r.feedback
        ? 'Мұғалім · ' + lessons[r.feedbackLesson][1] + ' · ' + feedback[r.feedback]
        : ''
      root.querySelector('#meetings').textContent = r.events
        .map((e) => e.time.replace('T', ' ') + ' · ' + e.title + ' · ' + e.place)
        .join(' / ')
      root.querySelector('#helpGroup').hidden = !r.assigned
      status(
        !r.assigned
          ? 'Орынды ересек адам растайды.'
          : ['Жіберілді', 'Қабылданды', 'Аяқталды'][r.state] || 'Орын расталды',
      )
    } catch (e) {
      if (!navigator.onLine || e instanceof TypeError) status('Байланыс жоқ. Жаныңдағы ересекке айт.')
      else location.replace('/group')
    }
  }
  root.onclick = async (e) => {
    const b = e.target.closest('button')
    if (!b) return
    try {
      if (b.dataset.seat) {
        symbol = b.dataset.seat
        token = (await send('join', { symbol })).token
        root.innerHTML = `<main class="bal group"><span class="langSlot"></span><div class="sectionhead"><h1>${esc(symbol)}</h1><button id="full">Толық экран</button><button id="groupExit">Шығу</button></div><p role="status"></p><small>Ортақ планшет · Браузердегі үлгі. Толық құлыптау үшін құрылғыны бекіту керек.</small><p id="assignment"></p><p id="feedback"></p><p id="meetings"></p>
 <details class="panel"><summary>Ересекке көрсету</summary><div id="scale">${scale(level)}</div><div id="bigFace"></div><button id="helpGroup" hidden>Өтініш жіберу · оқу үлгісі</button><p>Нақты көмек қажет болса, қасыңдағы ересекке айт.</p></details>
 <div id="school"></div></main>`
        classroom(root.querySelector('#school'), '', (lesson, result) =>
          send('progress', { lesson, result }).catch(() => status('Байланыс жоқ')),
        )
        activity()
        await refresh()
        interval = setInterval(refresh, 6000)
      }
      if ('pain' in b.dataset) {
        level = +b.dataset.pain
        request = crypto.randomUUID()
        root.querySelector('#scale').innerHTML = scale(level)
        root.querySelector('#bigFace').textContent = faces[level] + ' ' + pain[level]
        speak(pain[level])
      }
      if (b.id === 'helpGroup') {
        request = request || crypto.randomUUID()
        await send('help', { reason: level > 0 ? 'pain' : 'visit', pain: level, request })
        await refresh()
      }
      if (b.id === 'full') {
        if (document.fullscreenElement) await document.exitFullscreen()
        else await document.documentElement.requestFullscreen()
      }
      if (b.id === 'groupExit' && confirm(localize('Сеансты аяқтап, экранды тазарту керек пе?'))) await finish()
    } catch (err) {
      status(err instanceof TypeError ? 'Жіберілмеді. Экранды қасыңдағы ересекке көрсет.' : err.message)
    }
  }
  window.addEventListener('pagehide', () => {
    clearInterval(interval)
    if (token)
      navigator.sendBeacon(
        '/api/v1/group',
        new Blob([JSON.stringify({ action: 'exit', code, token })], { type: 'application/json' }),
      )
  })
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) location.reload()
  })
}
