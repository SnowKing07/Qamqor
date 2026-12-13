import {localize} from './locale.js'
import { printOnly } from './guide.js'
export function doses(records, month) {
  const all = [],
    marked = new Set(records.filter((x) => x.kind === 'dose').map((x) => x.id))
  const days = new Date(Date.UTC(+month.slice(0, 4), +month.slice(5), 0)).getUTCDate()
  for (const { id, kind, data: d } of records) {
    if (kind !== 'drug' || !d.times) continue
    for (let i = 1; i <= days; i++) {
      const date = month + '-' + String(i).padStart(2, '0')
      if (date < d.date || (d.end && date > d.end)) continue
      for (const clock of d.times.split(',').map((s) => s.trim())) {
        const key = id + '-' + date + '-' + clock
        all.push({ title: d.title, clock, date, key, drug: id, marked: marked.has(key) })
      }
    }
  }
  return all
}
export function careCard(person, records, esc) {
  const passport = records.find((r) => r.kind === 'passport')
  const meds = records.filter((r) => r.kind === 'drug')
  const info = [
    ['Аллергия', passport?.data.allergy],
    ['Жақын адамның байланысы', passport?.data.contact],
    ['Дәрілер', meds.map((r) => r.data.title).join(', ')],
  ]
  const dialog = document.createElement('dialog')
  dialog.className = 'patient'
  dialog.innerHTML = `<h2>${esc(person.name)}</h2><p>Пациент картасы · ${esc(
    [passport, ...meds]
      .filter(Boolean)
      .map((r) => r.changed)
      .sort()
      .at(-1)
      ?.slice(0, 10) || 'Жаңарту күні белгісіз',
  )}</p>
 ${info.map(([label, value]) => `<label><input type="checkbox" checked><span>${label}<strong>${esc(value || 'Белгісіз')}</strong></span></label>`).join('')}
 <div class="buttonrow screen-only"><button class="primary">Көрсету</button><button>Басып шығару</button><button>Жабу</button></div>`
  document.body.append(dialog)
  const [view, print, close] = dialog.querySelectorAll('button')
  view.onclick = () => (view.textContent = dialog.classList.toggle('viewing') ? 'Өзгерту' : 'Көрсету')
  print.onclick = () => printOnly(dialog)
  close.onclick = () => dialog.close()
  const hide = () => {
    if (document.hidden) dialog.close()
  }
  document.addEventListener('visibilitychange', hide)
  dialog.onclose = () => {
    dialog.remove()
    document.removeEventListener('visibilitychange', hide)
  }
  dialog.showModal()
}
function notices(data) {
  const items = [
    ...doses(data.records, data.today.slice(0, 7)).filter((x) => !x.marked && x.date === data.today),
    ...data.records
      .filter((r) => r.kind === 'visit' && !r.data.done && r.data.date >= data.today)
      .map((r) => ({ ...r.data, key: r.id + '-' + r.data.date + '-' + r.data.clock })),
  ]
  return items.sort((a, b) => (a.date + a.clock).localeCompare(b.date + b.clock))
}
function noticeTime(x, prefix) {
  const id = prefix + x.key,
    advance = localStorage.getItem(id) || '0'
  return advance === 'off'
    ? Infinity
    : Number(localStorage.getItem(id + 'next')) ||
        Date.parse(x.date + 'T' + x.clock + ':00+05:00') - Number(advance) * 60000
}
let noticeTimer,
  noticeSession = 0
export function startNotices(api, user, person, initial) {
  clearInterval(noticeTimer)
  const serial = ++noticeSession
  if (person.id !== user.id) return
  const prefix = 'notice-' + person.id + '-'
  let lastRead = 0,
    busy = false
  const tick = async () => {
    if (busy || serial !== noticeSession || !document.querySelector('.qtop')) return
    busy = true
    try {
      const today = new Date(Date.now() + 18000000).toISOString().slice(0, 10)
      if (!initial || Date.now() - lastRead > 45000 || initial.today !== today) {
        const daily = await api('services?view=day&owner=' + encodeURIComponent(person.id))
        if (serial !== noticeSession) return
        initial = { ...daily, today }
        lastRead = Date.now()
      }
      const list = notices(initial).filter((x) => noticeTime(x, prefix) <= Date.now())
      const bell = document.querySelector('.qtop [aria-label="Хабарламалар"]')
      if (bell) {
        bell.classList.toggle('hasReminder', list.length > 0)
        bell.title = list.length ? 'Еске салу · ' + list.length : 'Хабарламалар'
      }
      for (const x of list) {
        const id = prefix + x.key
        if (Date.now() - noticeTime(x, prefix) > 60000 || localStorage.getItem(id + 'sent')) continue
        const fresh = await api('services?view=day&owner=' + encodeURIComponent(person.id))
        if (
          serial !== noticeSession ||
          !notices({ ...fresh, today }).some((y) => y.key === x.key) ||
          localStorage.getItem(id + 'sent')
        )
          continue
        const main = document.querySelector('.qwork')
        if (!main) return
        const card = document.createElement('a')
        card.role = 'status'
        card.className = 'reminderToast'
        card.href = '/space?page=news&owner=' + encodeURIComponent(person.id)
        card.textContent = 'Еске салу · ' + x.clock + ' · Жоспарыңызды тексеріңіз →'
        main.querySelector('.reminderToast')?.remove()
        main.append(card)
        setTimeout(() => card.remove(), 15000)
        localStorage.setItem(id + 'sent', '1')
        if (window.Notification && Notification.permission === 'granted') {
          try {
            new Notification('Qamqor', { body: localize('Жоспарыңызды тексеріңіз'), tag: 'qamqor' })
          } catch {}
        }
      }
    } catch {
    } finally {
      busy = false
    }
  }
  if (initial) lastRead = Date.now()
  noticeTimer = setInterval(tick, 15000)
  queueMicrotask(tick)
}
export function reminders(data, person, esc) {
  const prefix = 'notice-' + person.id + '-'
  const list = notices(data)
  const wrapper = document.createElement('section')
  wrapper.className = 'panel reminders'
  const draw = () => {
    wrapper.innerHTML =
      `<h2>Еске салу</h2><p>Жеке кабинет ашық тұрғанда жұмыс істейді. Кейінге қалдыру дәрі қабылдағаныңызды білдірмейді.</p>
 ${window.Notification && Notification.permission === 'default' ? '<button id="allow">Құрылғыда хабарлау</button>' : NotificationSafe() ? 'Құрылғы хабарламалары қосулы' : 'Тек сайт ішінде'}
 <div role="status" aria-live="polite"></div>` +
      list
        .map(({ title, date, clock, key }, i) => {
          const val = localStorage.getItem(prefix + key) || '0'
          return `<div class="row"><div class="grow"><b>${esc(title)}</b><br>${date} · ${clock}</div><select aria-label="Еске салу уақыты" data-index="${i}">${[
            ['0', 'Дәл уақытында'],
            ['15', '15 минут бұрын'],
            ['60', '1 сағат бұрын'],
            ['off', 'Өшіру'],
          ]
            .map(([k, t]) => `<option value="${k}" ${val === k ? 'selected' : ''}>${t}</option>`)
            .join('')}</select><button hidden data-later="${i}">10 минутқа шегеру</button></div>`
        })
        .join('')
    const allow = wrapper.querySelector('#allow')
    if (allow)
      allow.onclick = async () => {
        await Notification.requestPermission()
        draw()
      }
  }
  function NotificationSafe() {
    return !!window.Notification && Notification.permission === 'granted'
  }
  draw()
  const tick = () => {
    if (!wrapper.isConnected) {
      clearInterval(timer)
      return
    }
    const due = []
    for (const [index,x] of list.entries()) {
      const id = prefix + x.key,
        v = localStorage.getItem(id) || '0'
      const at = noticeTime(x, prefix)
      const later=wrapper.querySelector('[data-later="'+index+'"]')
      later.hidden=at>Date.now()||v==='off'
      if (later.hidden) continue
      due.push(x.clock + ' · ' + x.title)
    }
    wrapper.querySelector('[role=status]').textContent = due.length
      ? 'Уақыты келді · ' + due.join(' / ')
      : 'Белсенді ескерту жоқ'
  }
  wrapper.onchange = (e) => {
    const id = prefix + list[e.target.dataset.index].key
    localStorage.setItem(id, e.target.value)
    localStorage.removeItem(id + 'next')
    localStorage.removeItem(id + 'sent')
    tick()
  }
  wrapper.onclick = (e) => {
    const x = list[e.target.dataset.later]
    if (!x) return
    const id = prefix + x.key
    localStorage.setItem(id + 'next', String(Date.now() + 600000))
    localStorage.removeItem(id + 'sent')
    localStorage.setItem(id, '0')
    draw()
    tick()
    document.querySelector('.reminderToast')?.remove()
    e.target.blur()
    wrapper.querySelector('[role=status]').textContent = '10 минуттан кейін еске саламыз'
  }
  const timer = setInterval(tick, 15000)
  queueMicrotask(tick)
  return wrapper
}
export function questions(r, esc, save, records, owner) {
  const dialog = document.createElement('dialog')
  const d = r.data
  dialog.classList.add('visitSheet')
  let note = d.note || ''
  const options = records.filter(
    (x) =>
      ['well', 'symptom', 'metric', 'file'].includes(x.kind) && x.data.private !== 'yes' && !d.dependent,
  )
  const linked = new Set((d.links || '').split(',').filter((id) => options.some((x) => x.id === id)))
  const describe = ({ kind, data: v }) =>
    [
      v.date,
      v.clock,
      kind === 'file' ? 'Құжат' : v.title || 'Күнделік',
      kind === 'file' ? v.title : null,
      v.value,
      v.unit,
      v.pressure,
      v.symptoms,
      v.pain ? 'Ауырсыну ' + v.pain + '/10' : null,
      v.mood,
      v.feeling,
      v.note,
    ]
      .filter(Boolean)
      .join(' · ')
  const attachments = () =>
    options
      .filter((x) => linked.has(x.id))
      .map(
        (x) =>
          `<p>${esc(describe(x))} <a class="screen-only" href="/space?page=${x.kind === 'file' ? 'archive' : 'health'}&owner=${encodeURIComponent(owner)}&record=${encodeURIComponent(x.id)}" target="_blank" rel="noopener">Ашу ↗</a></p>`,
      )
      .join('')
  let lines = (d.questions || '').split('\n').filter(Boolean)
  const draw = () => {
    dialog.innerHTML =
      `<h2>${esc(d.title)} · ${esc(d.date)} ${esc(d.clock)}</h2><p>${esc(d.address)} · ${esc(d.docs)}</p><h3>Дәрігерге сұрақтар</h3>` +
      lines
        .map(
          (s, i) =>
            `<div class="question"><label><input type="checkbox" ${s.startsWith('✓ ') ? 'checked' : ''} data-tick="${i}"> ${esc(s.replace(/^✓ /, ''))}</label><div class="screen-only"><button data-up="${i}" aria-label="Жоғары" ${i ? '' : 'disabled'}>↑</button><button data-del="${i}" aria-label="Жою">×</button></div></div>`,
        )
        .join('') +
      `<div class="screen-only"><form><label>Жаңа сұрақ<input name="q" maxlength="250" required></label><button>Қосу</button></form></div>
 <section class="visitLinks">${options.length ? `<details class="screen-only"><summary>Күнделік пен құжаттан таңдау</summary><p>Тек ортақ жазбалар. Таңдалған мәліметтер баспаға шығады.</p><input type="search" placeholder="Күні немесе атауы" aria-label="Жазбаны іздеу"><div class="visitList">${options.map((x) => `<label><input type="checkbox" data-link="${esc(x.id)}" ${linked.has(x.id) ? 'checked' : ''}>${esc(describe(x))}</label>`).join('')}</div></details>` : ''}
 <div class="attached">${attachments()}</div></section>
 <label class="screen-only">Қабылдау қорытындысы<textarea name="outcome" maxlength="1200">${esc(note)}</textarea></label>
 <div class="visitPrint"><b>Қабылдау қорытындысы</b><p translate="no">${esc(note)}</p></div>
 <div class="screen-only"><p role="alert"></p><button class="primary" data-save>Сақтау</button> <button data-print>Басып шығару</button> <button data-close>Жабу</button></div>`
  }
  dialog.onsubmit = (e) => {
    e.preventDefault()
    const q = e.target.q.value.trim()
    if (q) lines.push(q)
    draw()
    dialog.querySelector('[name=q]').focus()
  }
  dialog.oninput = (e) => {
    if (e.target.name === 'outcome') {
      note = e.target.value
      dialog.querySelector('.visitPrint p').textContent = note
    }
    if (e.target.type === 'search') {
      const q = e.target.value.trim().toLowerCase()
      for (const label of dialog.querySelectorAll('.visitList label'))
        label.hidden = !label.textContent.toLowerCase().includes(q)
    }
  }
  dialog.onchange = (e) => {
    const key = e.target.dataset.link
    if (key) {
      if (e.target.checked && linked.size >= 20) {
        e.target.checked = false
        dialog.querySelector('[role=alert]').textContent = '20 жазбаға дейін таңдаңыз'
        return
      }
      if (e.target.checked) linked.add(key)
      else linked.delete(key)
      dialog.querySelector('.attached').innerHTML = attachments()
    }
    const i = e.target.dataset.tick
    if (i !== undefined) lines[i] = (e.target.checked ? '✓ ' : '') + lines[i].replace(/^✓ /, '')
  }
  dialog.onclick = async (e) => {
    const a = e.target.dataset
    if ('up' in a) {
      const i = +a.up
      ;[lines[i], lines[i - 1]] = [lines[i - 1], lines[i]]
      draw()
    }
    if ('del' in a) {
      lines.splice(+a.del, 1)
      draw()
    }
    if ('print' in a) printOnly(dialog)
    if ('close' in a) dialog.close()
    if ('save' in a && lines.join('\n').length > 1200) {
      dialog.querySelector('[role=alert]').textContent = 'Сұрақтарды 1200 таңбаға дейін қысқартыңыз'
      return
    }
    if ('save' in a)
      try {
        await save({
          ...Object.fromEntries(Object.entries(d).filter(([, value]) => typeof value === 'string')),
          links: [...linked].join(','),
          note,
          questions: lines.join('\n'),
        })
        dialog.close()
      } catch (err) {
        dialog.querySelector('[role=alert]').textContent = err.message
      }
  }
  draw()
  document.body.append(dialog)
  dialog.onclose = () => dialog.remove()
  dialog.showModal()
}
