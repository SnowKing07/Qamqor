import { waitForPage } from './motion.js'
import { board } from './community.js'
import { lessons, scale, pain, faces, speak, classroom } from './learning.js'
import { staff } from './group.js'
import { icon } from './frame.js'
import { playPage, playAction, styleFor, garden } from './play.js'
import { planning, ward, upcoming, director } from './institution.js'
import { ask, brand } from './portal.js'
const groups = {
  hospital: 'Күншуақ · 2-палата',
  school: 'Интернат · Бәйтерек тобы',
  house: 'Балалар үйі · Самал тобы',
  home: 'Үйде',
}
const reasons = { pain: 'Бір жерім ауырады', fear: 'Қорқып тұрмын', visit: 'Маған келіңізші' }
const areas = { head: 'Бас', belly: 'Іш', arm: 'Қол', leg: 'Аяқ', other: 'Басқа' }
const cards = ['Сені жақсы көремін!', 'Сенің қолыңнан келеді!', 'Күнің сәтті өтсін!']
const moods = ['Жақсы', 'Орташа', 'Нашар', 'Қуаныш', 'Мұң', 'Мазасыздық', 'Жалғыздық', 'Шаршау', 'Ашу']
const states = ['Жаңа', 'Қабылданды', 'Аяқталды']
const tasks = ['Таңғы ас', 'Кітап оқу', 'Серуендеу']
const periods = ['Таңертең', 'Күндіз', 'Кешке']
const navChild = {
  day: 'Менің күнім',
  mood: 'Көңіл күйім',
  play: 'Менің әлемім',
  school: 'Сабақ пен саяхат',
  help: 'Көмек керек',
}
const navParent = { day: 'Балам', plan: 'Күн тәртібі', messages: 'Хабарламалар' }
const navStaff = {
  queue: 'Өтініштер',
  children: 'Балалар',
  overview: 'Шолу',
  ward: 'Бөлім',
  room: 'Топ пен планшеттер',
}
const button = (cmd, title, arg = '', cls = '') =>
  `<button type="button" data-cmd="${cmd}" data-val="${arg}" class="${cls}">${title}</button>`
const panel = (title, html) => `<section class="panel"><h2>${title}</h2>${html}</section>`
const localDay = (t) => new Date(Date.parse(t) + 18000000).toISOString().slice(0, 10)
export function mountChild(root, api, esc, time) {
  let model,
    tab = '',
    selected = new URLSearchParams(location.search).get('child') || '',
    filter = '',
    reason = '',
    area = '',
    token = '',
    message = '',
    busy = false,
    closed = false,
    nav,
    child,
    parent
  let focused = '',
    directorPeriod = 7
  let level = -1,
    age = localStorage.getItem('bal-age') || '7–11'
  let pending = 0,
    teen = age === '12–17'
  const current = () => model.children.find((c) => c.key === selected) || model.children[0]
  const today = (r) => localDay(r.created) === model.today
  const records = (k, kind) => model.records.filter((r) => r.child === k && r.kind === kind)
  const help = () => model.records.filter((r) => r.kind === 'help')
  const choices = (items, cmd, val) =>
    Object.entries(items)
      .map(([k, t]) => button(cmd, t, k, k === val ? 'selected' : ''))
      .join('')
  function schedule(k) {
    const done = [
      ...new Set(
        records(k, 'task')
          .filter(today)
          .map((x) => x.body.value),
      ),
    ]
    const extra = records(k, 'group')
      .filter(today)
      .map(
        (r) =>
          '<div class="row"><strong class="grow">' +
          esc(r.body.title) +
          '</strong>' +
          (records(k, 'finish').some((f) => f.body.task === r.id)
            ? '✓ Орындалды'
            : child
              ? button('finish', 'Орындадым', r.id)
              : 'Жоспарда') +
          '</div>',
      )
      .join('')
    return (
      (child && done.length ? '<p class="finished">★ Жарайсың! ' + done.length + ' / 3</p>' : '') +
      extra +
      tasks
        .map(
          (t, i) =>
            `<div class="row"><div class="grow"><small>${(child ? icon(['sun', 'book-open', 'moon'][i]) + ' ' : '') + periods[i]}</small><br><strong>${t}</strong></div>${done.includes(i) ? '<b class="finished">✓ Орындалды</b>' : child ? button('task', 'Орындадым', i, i === tasks.findIndex((_, j) => !done.includes(j)) ? 'primary' : '') : 'Жоспарда'}</div>`,
        )
        .join('')
    )
  }
  function mood(k) {
    const m = records(k, 'mood').find(today)
    return m ? moods[m.body.value] + ' · ' + time(m.created) : 'Бүгін белгіленбеді'
  }
  function ticket(r) {
    const c = model.children.find((x) => x.key === r.child),
      d = r.body
    const act = !child && (!parent || c.group === 'home')
    const own = d.actor === model.key
    return `<article class="ticket"><div class="tickethead"><strong>${child ? 'Менің өтінішім' : c.name + ' · ' + groups[c.group]}</strong><span class="state s${d.state}">${states[d.state]}</span></div>
 ${d.reason ? '<h3>' + reasons[d.reason] + (d.area ? ' · ' + areas[d.area] : '') + (Number.isInteger(d.pain) ? ' · ' + faces[d.pain] + ' ' + pain[d.pain] : '') + '</h3>' : ''}
 <p>${!child && !parent && d.state === 0 ? '<strong>' + Math.max(0, Math.floor((Date.now() - Date.parse(r.created)) / 60000)) + ' мин күтіп отыр</strong> · ' : ''}${today(r) ? 'Бүгін' : localDay(r.created)} · ${time(r.created)} жіберілді${d.accepted ? '　→　' + time(d.accepted) + ' · ' + esc(d.by) + ' қабылдады' : ''}${d.closed ? '　→　' + time(d.closed) + ' аяқталды' : ''}</p>
 ${d.note ? '<p translate="no">' + esc(d.note) + '</p>' : ''}
 ${act && d.state === 0 ? button('accept', 'Қабылдау', r.id, 'primary') : ''}
 ${act && d.state === 1 && d.transfer ? (d.transfer === model.key ? button('take', 'Кезекшілікті қабылдау', r.id, 'primary') : '<p>Ауысымға берілді · растау күтілуде</p>') : ''}
 ${act && own && d.state === 1 ? `<form data-close="${r.id}"><label>Қорытынды<input name="note" placeholder="Мысалы, баламен сөйлестім" maxlength="180" required></label><button class="primary">Аяқтау</button></form>` : ''}</article>`
  }
  const tickets = (list) => list.map(ticket).join('') || '<p class="muted">Өтініш жоқ.</p>'
  function helpForm() {
    const target = { home: 'Ата-ана', hospital: 'Мейіргер', house: 'Тәрбиеші', school: 'Тәрбиеші' }[
      current().group
    ]
    return panel(
      'Саған қалай көмектесейік?',
      `<p>Бұл жаттығу. Хабарлама тек демо кабинетте көрінеді.</p><div class="choices">${choices(reasons, 'reason', reason)}</div>
 ${
   reason === 'pain'
     ? `<h3>Қаншалықты ауырады?</h3>${scale(level)}<h3>Қай жерің ауырады?</h3><div class="bodymap"><svg viewBox="0 0 160 238" aria-hidden="true" fill="#8ebdb6">
 <circle data-cmd="area" data-val="head" cx="80" cy="31" r="27"/><rect data-cmd="area" data-val="belly" x="49" y="62" width="62" height="80" rx="22"/>
 <path data-cmd="area" data-val="arm" d="M47 67Q23 70 17 133Q23 146 34 136L45 95ZM113 67Q137 70 143 133Q137 146 126 136L115 95Z"/>
 <path data-cmd="area" data-val="leg" d="M50 142H78L73 222Q63 237 52 222ZM82 142H110L108 222Q97 237 87 222Z"/></svg><div class="choices">${choices(areas, 'area', area)}${button('area', 'Өткізу')}</div></div>`
     : ''
 }
 ${reason ? `<p>Кімге · <b>${target}</b><br>${reasons[reason]}${area ? ' · ' + areas[area] : ''}</p>${button('send', 'Жіберу', '', 'primary')} ${button('back', 'Артқа қайту')}` : ''}`,
    )
  }
  function extras(k) {
    const card = records(k, 'card')[0]
    return (
      (card ? panel('Жақыныңнан хат', '<p class="postcard">♡ ' + cards[card.body.value] + '</p>') : '') +
      '<details class="panel"><summary>Кітап сөресі</summary><h3>Күнделік не үшін керек?</h3><p>Күн тәртібін қарап, орындаған ісіңді белгіле. Көңіл күйің өзгерсе, жаңа белгі қоя аласың.</p><h3>Көмекті қалай сұраймын?</h3><p>«Көмек керек» түймесін басып, себебін таңда. Бұл тек жаттығу. Көмек қажет болса, жаныңдағы ересек адамға айт.</p></details>'
    )
  }
  function littleDay(k, next, latest) {
    const index = tasks.indexOf(next)
    const extra = records(k, 'group').find(
      (r) => today(r) && !records(k, 'finish').some((x) => x.body.task === r.id),
    )
    const task = index >= 0 ? tasks[index] : extra?.body.title
    const picture = index >= 0 ? ['🍎', '📖', '🌳'][index] : extra ? '⭐' : '🏅'
    return `<section class="firstDay">
      <div class="qart foal"></div><h1>Сәлем, ${esc(model.name)}!</h1>
      <span aria-hidden="true">${picture}</span>
      <h2>${task ? esc(task) : 'Жарайсың! Күнің аяқталды.'}</h2>
      ${button('listenTask', '🔊 Тыңдау')}
      ${index >= 0 ? button('task', '✓ Орындадым', index, 'primary') : extra ? button('finish', '✓ Орындадым', extra.id, 'primary') : button('tab', '🎨 Ойнайық', 'play', 'primary')}
      <div class="stepDots" aria-label="Күн барысы">${tasks.map((_, i) => (records(k, 'task').some((r) => today(r) && r.body.value === i) ? '🟢' : '⚪')).join(' ')}</div>
    </section>
    <div class="choices littleNext">${button('tab', '😊 Көңіл күйім', 'mood')}${button('tab', '✋ Көмек', 'help')}</div>
    ${latest.length ? panel('Өтініш күйі', tickets(latest)) : ''}${upcoming(model, k, esc)}${extras(k)}`
  }
  function childView() {
    const k = model.key,
      latest = records(k, 'help').slice(0, 1)
    if (tab === 'school')
      return '<h1>Сабақ пен саяхат</h1><div id="school"></div><a href="/learn.html">Интернетсіз оқу →</a>'
    if (tab === 'play') return playPage(model, esc)
    if (tab === 'help') return helpForm()
    const buddy = styleFor(k)
    const next = tasks.find((_, i) => !records(k, 'task').some((r) => today(r) && r.body.value === i))
    if (tab === 'day' && age === '3–6') return littleDay(k, next, latest)
    if (tab === 'mood')
      return panel(
        'Көңіл күйің қалай?',
        `<div class="choices moodGrid">${moods.map((m, i) => button('mood', ['😊', '😐', '😟', '😄', '😢', '😰', '🥺', '😴', '😠'][i] + ' ' + m, i, mood(k).startsWith(m) ? 'selected' : '')).join('')}</div><p>Бүгін · ${mood(k)}</p><h2>Ауырып тұр ма?</h2>${scale(level)}
        <div class="choices">${button('showFace', 'Ересекке көрсету')}${button('painHelp', 'Көмек сұрау', '', 'primary')}</div>${
          moods
            .slice(2)
            .filter((m) => m !== 'Қуаныш')
            .some((m) => mood(k).startsWith(m))
            ? button('tab', 'Көмек керек', 'help', 'primary')
            : ''
        }`,
      )
    return `<section class="welcome"><div class="qart foal"></div><h1>Сәлем, ${model.name}!</h1><p>${teen ? '' : esc(buddy.name) + ' · '}${next ? 'Келесі ісің — ' + next : 'Жарайсың! Күнің сәтті өтті.'}</p>${button('tab', 'Көмек керек', 'help', 'primary')}${next ? '' : button('tab', 'Ойын таңдау', 'play')}</section>
 <div class="columns"><div>${panel('Менің күнім', '<div class="journey">' + schedule(k) + '</div>') + upcoming(model, k, esc) + garden(model)}${extras(k)}</div><aside>${latest.length ? panel('Өтініш күйі', tickets(latest)) : ''}${panel('Көңіл күйім', '<p>' + mood(k) + '</p>' + button('tab', 'Көңіл күйімді белгілеу', 'mood'))}</aside></div>`
  }
  function growth(k) {
    return (
      '<details class="panel"><summary>Бой мен салмақ</summary><form data-extra="growth"><label>Бойы (см)<input required name="cm" type="number" step="0.1" min="0.1" max="300"></label><label>Салмағы (кг)<input required name="kg" type="number" step="0.1" min="0.1" max="500"></label><button class="primary">Сақтау</button></form>' +
      records(k, 'growth')
        .map(
          (r) =>
            '<p>' +
            localDay(r.created) +
            ' · ' +
            time(r.created) +
            ' — ' +
            r.body.cm +
            ' см · ' +
            r.body.kg +
            ' кг</p>',
        )
        .join('') +
      '</details>'
    )
  }
  function groupForm() {
    return (
      '<details class="panel"><summary>Топқа тапсырма қосу</summary><form data-extra="group"><label>Бүгінгі тапсырма<input name="title" placeholder="Мысалы, сурет салу" required maxlength="60"></label>' +
      model.children
        .map(
          (c) =>
            '<label class="check"><input type="checkbox" name="keys" value="' +
            c.key +
            '">' +
            c.name +
            '</label>',
        )
        .join('') +
      '<button class="primary">Алдын ала көру</button></form></details>'
    )
  }
  function queue(list) {
    if (!list.length) return '<p>Өтініш жоқ</p>'
    const active = list.find((r) => r.id === focused) || list[0]
    return `<div class="requests"><div class="requestList">${list
      .map((r) => {
        const name = model.children.find((c) => c.key === r.child)?.name
        return `<button data-cmd="inspect" data-val="${esc(r.id)}" aria-pressed="${active === r}"><span><strong>${esc(name)}</strong> · ${reasons[r.body.reason]} ${Number.isInteger(r.body.pain) ? pain[r.body.pain] : ''}</span><small>${today(r) ? '' : localDay(r.created) + ' · '}${time(r.created)} · ${r.body.state === 0 ? Math.max(0, Math.floor((Date.now() - Date.parse(r.created)) / 60000)) + ' мин' : states[r.body.state] + ' · ' + esc(r.body.by)}</small></button>`
      })
      .join(
        '',
      )}</div><div class="requestInfo">${ticket(active)}${button('person', 'Бала картасы →', active.child, 'quiet')}</div></div>`
  }
  function adults() {
    const c = current(),
      k = c.key
    if (tab === 'room') return '<div id="room"></div>'
    if (tab === 'ward') return ward(model, groups, moods, esc, button)
    if (tab === 'overview') {
      return (
        '<h1>Бүгінгі шолу</h1><div class="choices stats">' +
        states
          .map((s, i) =>
            button(
              'stat',
              '<strong>' + help().filter((r) => today(r) && r.body.state === i).length + '</strong>' + s,
              i,
            ),
          )
          .join('') +
        '</div>'
      )
    }
    if (tab === 'queue') {
      const list = help()
        .filter((r) => filter === '' || (today(r) && r.body.state === +filter))
        .sort((a, b) => a.body.state - b.body.state || a.created.localeCompare(b.created))
      return (
        '<h1>Өтініштер</h1><div class="choices">' +
        button('all', 'Барлығы', '', filter === '' ? 'selected' : '') +
        states
          .map((s, i) => button('stat', 'Бүгін · ' + s, i, filter === String(i) ? 'selected' : ''))
          .join('') +
        '</div>' +
        (['madina', 'ainur'].includes(model.key)
          ? '<details class="panel"><summary>Кезекшілікті тапсыру</summary>' +
            model.children
              .map(
                (x) =>
                  '<p>' +
                  x.name +
                  ' · ' +
                  (tasks.find(
                    (t, i) => !records(x.key, 'task').some((r) => today(r) && r.body.value === i),
                  ) || 'Орындалды') +
                  '</p>',
              )
              .join('') +
            button('handover', model.key === 'madina' ? 'Айнұрға беру' : 'Мадинаға беру') +
            model.records
              .filter((r) => r.kind === 'shift')
              .map(
                (r) =>
                  '<p>' +
                  time(r.created) +
                  ' · ' +
                  esc(r.body.by) +
                  (r.body.to ? ' → ' + esc(r.body.to) : ' · қабылдады') +
                  '</p>',
              )
              .join('') +
            '</details>'
          : '') +
        panel(
          groups[c.group],
          (list.some((r) => !today(r) && r.body.state !== 2)
            ? '<h3>Өткен күндерден ашық · ' +
              list.filter((r) => !today(r) && r.body.state !== 2).length +
              '</h3>'
            : '') + queue(list),
        )
      )
    }
    const pick =
      '<div class="choices">' +
      model.children.map((x) => button('pick', x.name, x.key, k === x.key ? 'selected' : '')).join('') +
      '</div>'
    const list = records(k, 'help')
    if (tab === 'messages')
      return (
        '<h1>Хабарламалар</h1>' +
        pick +
        panel(c.name, tickets(list)) +
        panel(
          'Өзгерістер',
          records(k, 'status')
            .map(
              (r) =>
                '<p>' +
                localDay(r.created) +
                ' · ' +
                time(r.created) +
                ' · ' +
                states[r.body.state] +
                ' · ' +
                esc(r.body.by) +
                '</p>',
            )
            .join('') || 'Хабарлама жоқ',
        )
      )
    return (
      '<h1>' +
      c.name +
      '</h1>' +
      pick +
      '<p>' +
      groups[c.group] +
      '</p>' +
      (parent ? panel('Қазір', mood(k) + tickets(list.filter((x) => x.body.state !== 2))) : '') +
      '<div class="columns"><div>' +
      panel('Күн тәртібі', schedule(k)) +
      upcoming(model, k, esc) +
      (parent
        ? panel(
            'Баладан хат',
            records(k, 'hug')
              .slice(0, 1)
              .map((r) => '<p>♡ Сағындым · ' + time(r.created) + '</p>')
              .join('') +
              '<div class="gallery">' +
              records(k, 'drawing')
                .map((r) => '<img alt="Сурет" src="' + r.body.image + '">')
                .join('') +
              '</div>' +
              (records(k, 'drawing').length || records(k, 'hug').length ? '' : 'Хат жоқ'),
          )
        : planning(model, c, esc)) +
      growth(k) +
      (parent
        ? '<details class="panel"><summary>Ашықхат жіберу</summary><div class="choices">' +
          cards.map((t, i) => button('card', t, i)).join('') +
          '</div></details>'
        : groupForm()) +
      '</div><aside>' +
      panel('Көңіл күйі', mood(k)) +
      (tab !== 'plan' ? panel('Соңғы өтініштер', tickets(list.slice(0, 4))) : '') +
      '</aside></div>'
    )
  }

  function draw() {
    if (model.key === 'director') {
      root.innerHTML =
        '<header><div class="header">' +
        brand.replace('Qamqor', 'Balazhan') +
        '<span class="langSlot"></span>' + button('exit', 'Айгүл · Шығу') +
        '</div></header><main class="bal"><div role="status"></div>' +
        '<div class="choices">' +
        [1, 7, 30]
          .map((d) => button('range', d + ' күн', d, d === directorPeriod ? 'selected' : ''))
          .join('') +
        '</div>' +
        director({
          ...model,
          stats: model.stats.filter(
            (r) => Date.parse(model.today) - Date.parse(r.day) < directorPeriod * 86400000,
          ),
          period: directorPeriod,
        }) +
        '</main>'
      return
    }
    root.innerHTML = `<header><div class="header">${brand.replace('Qamqor', 'Balazhan')}<nav>${Object.entries(
      nav,
    )
      .map(([k, t]) =>
        button(
          'tab',
          child && age === '3–6'
            ? {
                day: '☀️ Күн',
                mood: '😊 Сезім',
                play: '🎨 Ойын',
                school: '📖 Сабақ',
                help: '✋ Көмек',
                board: '💌 Бірге',
              }[k] || t
            : t,
          k,
          k === tab ? 'selected' : '',
        ),
      )
      .join(
        '',
      )}</nav><div class="tools"><span class="langSlot"></span>${parent ? '<a href="/space">Qamqor →</a>' : ''}<span class="demo">Демо нұсқа</span>${button('size', 'А±')}${button('exit', '<span class="exitName">' + esc(model.name) + ' · </span>Шығу', '', 'quiet')}</div></div></header>
 <main class="bal ${child ? (teen ? 'teen' : age === '3–6' ? 'junior little' : 'junior') : parent ? 'parent' : 'staff'}"><p class="muted">${child && age === '3–6' ? button('voice', '🔊 Тыңдау') : ''}<span>${model.role} · ${model.name} · ${groups[current().group]} · Демо нұсқа</span></p><div role="status" class="${message ? 'notice' : ''}">${esc(message)}</div>${tab === 'board' ? '<div id="board"></div>' : child ? childView() : adults()}</main><footer>Balazhan · Qamqor　${child ? ['3–6', '7–11', '12–17'].map((v) => button('age', v, v, v === age ? 'selected' : '')).join('') : ''}${child ? '' : '<a href="/present">Таныстыру</a>'}</footer>`
    if (tab === 'board') board(root.querySelector('#board'), model.key, api, esc)
    if (tab === 'school' && child) classroom(root.querySelector('#school'), model.key, null, teen)
    if (tab === 'room' && !child && !parent) staff(root.querySelector('#room'), api, esc, model.children)
    if (area) root.querySelector('svg [data-val="' + area + '"]')?.setAttribute('fill', '#ec8142')
  }
  function error(e) {
    const box = root.querySelector('[role=status]') || root
    box.className = 'notice'
    box.textContent =
      e instanceof TypeError
        ? child
          ? 'Байланыс жоқ. Жіберілгені расталмады. Экранды қасыңдағы ересекке көрсет.'
          : 'Байланыс үзілді. Қайталап көріңіз.'
        : e.message
    box.scrollIntoView({ block: 'nearest' })
  }
  async function refresh(force = false) {
    const stop = force ? waitForPage() : null
    const n = ++pending
    try {
      const next = await api('balazhan')
      if (closed || n !== pending) return
      if (!force && ['play', 'school', 'room', 'board'].includes(tab) && model?.key === next.key) return
      if (model && model.key !== next.key) {
        location.reload()
        return
      }
      if (
        !force &&
        model &&
        (JSON.stringify(model) === JSON.stringify(next) ||
          root.querySelector('input:focus,details[open]') ||
          [...root.querySelectorAll('input[name=note]')].some((i) => i.value))
      )
        return
      model = next
      child = model.role === 'Бала'
      parent = model.key === 'dana'
      nav = { ...(child ? navChild : parent ? navParent : navStaff) }
      if (['ali', 'nur', 'dana', 'madina'].includes(model.key))
        nav.board = model.key === 'madina' ? 'Модерация' : parent ? 'Рұқсаттар' : 'Бірге'
      tab = Object.hasOwn(nav, location.pathname.split('/')[2])
        ? location.pathname.split('/')[2]
        : Object.keys(nav)[0]
      draw()
    } catch (e) {
      if (/Қолжетімсіз|Кіру қажет/.test(e.message)) location.assign('/')
      else error(e)
    } finally {
      stop?.()
    }
  }
  function go(next) {
    tab = next
    history.pushState(null, '', '/balazhan/' + tab)
    reason = area = token = filter = ''
    window.scrollTo(0, 0)
  }
  async function action(e) {
    if (e.target.closest('#room,#school,#board')) return
    const face = e.target.closest('[data-pain]')
    if (face) {
      level = +face.dataset.pain
      speak(pain[level])
      draw()
      return
    }
    const game = e.target.closest('[data-play]')
    if (game) {
      if (busy) return
      busy = true
      try {
        await playAction(game.dataset.play, model, game, (body) => api('balazhan', 'POST', body), esc)
      } catch (err) {
        error(err)
      } finally {
        busy = false
      }
      return
    }
    const el = e.target.closest('[data-cmd]'),
      form = e.type === 'submit' ? e.target : null
    if (!el && !form) return
    e.preventDefault()
    if (busy) return
    busy = true
    pending++
    message = ''
    const cmd = form ? form.dataset.extra || 'close' : el.dataset.cmd,
      v = el?.dataset.val
    const post = (body) => api('balazhan', 'POST', body)
    try {
      if (cmd === 'inspect') {
        if (
          root.querySelector('form[data-close] input')?.value &&
          !(await ask('Сақталмаған жазба жоғалады.', 'Ауыстыру'))
        )
          return
        const pos = root.querySelector('.requestList').scrollTop
        focused = v
        draw()
        root.querySelector('.requestList').scrollTop = pos
        if (matchMedia('(max-width:700px)').matches)
          root.querySelector('.requestInfo').scrollIntoView({ block: 'nearest' })
        return
      }
      if (cmd === 'range') {
        directorPeriod = Number(v)
        draw()
        return
      }
      if (cmd === 'showFace') {
        const d = document.createElement('dialog')
        d.innerHTML = `<form method="dialog"><h2>${mood(model.key)}</h2>${level >= 0 ? '<div class="shownFace">' + faces[level] + '</div><h2>' + pain[level] + '</h2>' : ''}<button>Жабу</button></form>`
        document.body.append(d)
        d.onclose = () => d.remove()
        d.showModal()
        return
      }
      if (cmd === 'painHelp') {
        go('help')
        reason = level > 0 ? 'pain' : 'visit'
        token = crypto.randomUUID()
        draw()
        return
      }
      if (cmd === 'age') {
        window.speechSynthesis?.cancel()
        age = v
        teen = v === '12–17'
        localStorage.setItem('bal-age', v)
        draw()
        window.scrollTo(0, 0)
        return
      }
      if (cmd === 'listenTask') {
        speak(root.querySelector('.firstDay h2').textContent)
        return
      }
      if (cmd === 'voice') {
        speak(root.querySelector('.bal').innerText)
        return
      }
      if (cmd === 'exit' || cmd === 'tab' || cmd === 'pick') {
        window.speechSynthesis?.cancel()
        if (
          (reason ||
            root.querySelector('canvas[data-dirty]') ||
            [...root.querySelectorAll('form input,form textarea')].some((i) =>
              i.type === 'checkbox' ? i.checked !== i.defaultChecked : i.value !== i.defaultValue,
            )) &&
          !(await ask('Сақталмаған өзгерістер жоғалады.', 'Жалғастыру'))
        )
          return
        if (cmd === 'exit') {
          sessionStorage.removeItem('study-' + model.key)
          sessionStorage.removeItem('sketch-' + model.key)
          window.speechSynthesis?.cancel()
          await api('logout', 'POST')
          location.assign('/')
          return
        }
        if (cmd === 'pick') selected = v
        else go(v)
      } else if (cmd === 'person') {
        selected = v
        go('children')
      } else if (cmd === 'layout') {
        root.querySelector('.beds').classList.toggle('asList', v === 'list')
        root
          .querySelectorAll('.wardModes button')
          .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.val === v)))
        return
      } else if (cmd === 'dayTemplate') {
        const fd = new FormData(form)
        const slots = fd.getAll('slot'),
          titles = fd.getAll('activity').map((s) => s.trim())
        if (titles.some((s) => !s) || new Set(slots).size !== slots.length)
          throw Error('Іс атауларын және уақыттардың әртүрлі екенін тексеріңіз')
        if (!(await ask(current().name + ' · ' + fd.get('date') + ' · 3 іс', 'Сақтау'))) return
        for (let i = 0; i < slots.length; i++)
          await post({
            kind: 'routine',
            keys: [current().key],
            title: titles[i],
            date: fd.get('date'),
            clock: slots[i],
          })
        message = 'Күн жоспары сақталды'
      } else if (cmd === 'care' || cmd === 'program') {
        const fd = new FormData(form),
          keys = cmd === 'care' ? [current().key] : fd.getAll('keys')
        if (!keys.length) throw Error('Баланы таңдаңыз')
        const kind = cmd === 'care' ? 'care' : fd.get('category')
        if (kind === 'visit' && keys.length !== 1) throw Error('Кездесу үшін бір баланы таңдаңыз')
        if (
          !(await ask(
            fd.get('title') +
              ' · ' +
              model.children
                .filter((x) => keys.includes(x.key))
                .map((x) => x.name)
                .join(', '),
            'Сақтау',
          ))
        )
          return
        await post({ kind, keys, title: fd.get('title'), date: fd.get('date'), clock: fd.get('clock') })
        message = 'Жазба сақталды'
      } else if (cmd === 'reason') {
        reason = v
        area = ''
        token = crypto.randomUUID()
      } else if (cmd === 'area') area = v
      else if (cmd === 'send') {
        await post({ kind: 'help', reason, area, token, pain: level })
        level = -1
        message = 'Өтініш жіберілді'
        go('day')
      } else if (cmd === 'back') go('day')
      else if (cmd === 'task' || cmd === 'mood') {
        await post({ kind: cmd, value: +v })
        message = cmd === 'task' ? 'Тапсырма орындалды' : 'Көңіл күйің сақталды'
      } else if (cmd === 'group') {
        const fd = new FormData(form),
          keys = fd.getAll('keys'),
          title = fd.get('title')
        if (!keys.length) throw Error('Кемінде бір баланы таңдаңыз')
        if (
          !(await ask(
            title +
              ' · ' +
              model.children
                .filter((c) => keys.includes(c.key))
                .map((c) => c.name)
                .join(', '),
            'Топқа қосу',
          ))
        )
          return
        await post({ kind: cmd, keys, title })
        message = 'Тапсырма қосылды'
      } else if (cmd === 'growth') {
        await post({
          kind: cmd,
          child: current().key,
          cm: +form.elements.cm.value,
          kg: +form.elements.kg.value,
        })
        message = 'Өлшем сақталды'
      } else if (cmd === 'card') {
        await post({ kind: cmd, child: current().key, value: +v })
        message = 'Ашықхат жіберілді'
      } else if (['handover', 'take', 'finish'].includes(cmd)) {
        await post({ kind: cmd, id: v })
        message = 'Сақталды'
      } else if (cmd === 'accept') {
        await post({ kind: cmd, id: v })
        focused = v
        message = 'Өтініш қабылданды'
      } else if (cmd === 'close') {
        await post({ kind: cmd, id: form.dataset.close, note: form.elements.note.value })
        message = 'Өтініш аяқталды'
      } else if (cmd === 'stat') {
        if (tab !== 'queue') go('queue')
        filter = v
      } else if (cmd === 'all') filter = ''
      else if (cmd === 'style') {
        teen = !teen
        localStorage.setItem('bal-style', teen ? 'teen' : 'child')
      } else if (cmd === 'size') {
        const big = document.documentElement.classList.toggle('large')
        localStorage.setItem('qamqor-text', big ? 'large' : 'normal')
        return
      }
      await refresh(true)
    } catch (err) {
      error(err)
    } finally {
      busy = false
    }
  }
  const poll = () => {
    if (!busy && !document.hidden) refresh()
  }
  const pop = () => {
    reason = area = token = filter = message = ''
    refresh(true)
  }
  root.onchange = (e) => {
    if (e.target.name === 'template') e.target.form.elements.title.value = e.target.value
  }
  root.addEventListener('click', action)
  root.addEventListener('submit', action)
  window.addEventListener('popstate', pop)
  document.addEventListener('visibilitychange', poll)
  const interval = setInterval(poll, 5000)
  document.documentElement.classList.toggle('large', localStorage.getItem('qamqor-text') === 'large')
  refresh(true)
  return () => {
    closed = true
    clearInterval(interval)
    root.removeEventListener('click', action)
    root.removeEventListener('submit', action)
    window.removeEventListener('popstate', pop)
    document.removeEventListener('visibilitychange', poll)
  }
}
