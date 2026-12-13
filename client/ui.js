import { russian } from './locale.js'
import {waitForPage} from './motion.js'
import {doses,startNotices} from './care-tools.js'
import {frame,icon} from './frame.js'
import { planOptions, describe, previewPlan } from './schedule-options.js'
import { metrics, options as metricOptions, measurementForm, fields } from './measurements.js'
const esc = (v) =>
  String(v ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  )
// Sample plans are localized, personal plan names and notes are shown verbatim.
const samplePlan = new Set(['Қан қысымын өлшеу','Күн жоспарын тексеру','Кешкі күтім','Жеке күтім жоспары бойынша.','Өлшеп болған соң, нәтижені күнделікке жаза аласыз.','Жоспарды қарап шыққан соң белгі қойыңыз.'])
const planText = (s) => samplePlan.has(s) ? esc(s) : '<span translate="no">'+esc(s)+'</span>'
const kinds = {
  medicine: 'Дәрі қабылдау',
  measure: 'Өлшеу',
  exercise: 'Жаттығу',
  procedure: 'Емшара',
  visit: 'Дәрігерге бару',
  other: 'Басқа',
}
const label = {
  done: 'Уақытында орындалды',
  late: 'Кеш белгіленді',
  miss: 'Белгі қойылмаған',
  wait: 'Уақыты әлі келген жоқ',
  due: 'Белгі күтілуде',
}
import { eventStatus as stat, saveMark, totals } from './event-state.js'
const time = (v) =>
  new Intl.DateTimeFormat('kk-KZ', {
    timeZone: 'Asia/Almaty',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(new Date(v))
const days = ['Жс', 'Дс', 'Сс', 'Ср', 'Бс', 'Жм', 'Сб']
const months = [
  'қаңтар',
  'ақпан',
  'наурыз',
  'сәуір',
  'мамыр',
  'маусым',
  'шілде',
  'тамыз',
  'қыркүйек',
  'қазан',
  'қараша',
  'желтоқсан',
]
const weekdays = ['жексенбі', 'дүйсенбі', 'сейсенбі', 'сәрсенбі', 'бейсенбі', 'жұма', 'сенбі']
const datestr = (d) => {
  const date = new Date(d + 'T12:00Z')
  return date.getUTCDate() + ' ' + months[date.getUTCMonth()] + ', ' + weekdays[date.getUTCDay()]
}
const btn = (action, title, cls = '', id = '') =>
  '<button type="button" class="' +
  cls +
  '" data-action="' +
  action +
  '" data-id="' +
  esc(id) +
  '">' +
  title +
  '</button>'
const navs = [
  ['today', 'Бүгін'],
  ['plans', 'Кесте'],
  ['family', 'Отбасы'],
  ['history', 'Тарих'],
  ['agenda', 'Апта'],
  ['report', 'Есеп'],
]
import { brand, portal, ask, enter, roles } from './portal.js'
async function api(route, method = 'GET', body) {
  const r = await fetch('/api/v1/' + route, {
    method,
    headers: method === 'GET' ? {} : { 'Content-Type': 'application/json' },
    body: method === 'GET' ? undefined : JSON.stringify(body || {}),
  })
  const data = await r.json()
  if (!r.ok) throw Error(data.error || 'Қосылу қатесі')
  return data
}
export function mount(root, options = {}) {
  let lastSync = Date.now(),
    step = '',
    childApp = null,
    muted = false
  let historySearch = '',
    reportKind = '',
    reportMetric = '',
    reportRows = []
  let focusEvent = '',
    offset = 0,
    agendaKind = ''
  let user,
    today,
    demo,
    family = { owners: [], helpers: [], alerts: [] },
    owner = '',
    period = 7,
    selected = '',
    plans = [],
    edit = null,
    formOpen = false,
    invite = '',
    notice = '',
    register = false,
    serial = 0,
    busy = false
  const state = options.store || {
    read: () => ({ owner, period }),
    set: (x) => {
      if (x.owner !== undefined) owner = x.owner
      if (x.period) period = x.period
    },
  }
  const large = () => (options.large ? options.large() : localStorage.getItem('qamqor-text') === 'large')
  const page = () => navs.find(([p]) => location.pathname === '/' + p)?.[0] || 'today'
  const link = (p, t) =>
    '<a href="/' +
    p +
    '" data-nav="' +
    p +
    '" class="' +
    (page() === p ? 'active' : '') +
    '">' +
    t +
    '</a>'
  function go(p) {
    formOpen = false
    edit = null
    const path='/'+p+(user?'?owner='+encodeURIComponent(state.read().owner||user.id):'')
    if (options.navigate) options.navigate(path)
    else history.pushState(null, '',path)
    render()
  }
  const readOnly = () => Boolean(family.owners.find((x) => x.id === owner)?.viewer)
  const profile = () => family.owners.find((x) => x.id === owner)?.name || user?.name
  const picker=()=>''
  const endpoint = (r) =>
    r + (r.includes('?') ? '&' : '?') + 'owner=' + encodeURIComponent(owner || user.id)
  function auth() {
    return (
      '<div class="auth"><section class="loginart"><small>QAMQOR　/　КҮТІМ КҮНДЕЛІГІ</small><h1>Отбасылық күтім күнделігі</h1><p>Күтім жоспарын бір жерде сақтап, жақыныңыздың күн тәртібін бірге қадағалаңыз.</p><div class="sample"><small>КҮН ТӘРТІБІ · МЫСАЛ</small><div class="row">08:00　Таңғы жаттығу</div><div class="row">10:00　Қан қысымын өлшеу</div></div></section><section class="panel"><h2>' +
      (register ? 'Тіркелу' : 'Күнделікке кіру') +
      '</h2><form id="auth">' +
      (register
        ? '<label>Атыңыз<input name="name" maxlength="60" required autocomplete="given-name"></label>'
        : '') +
      '<label>Электрондық пошта<input name="email" type="email" required autocomplete="username"></label><label>Құпиясөз<input name="password" type="password" required ' +
      (register ? 'minlength="8" autocomplete="new-password"' : 'autocomplete="current-password"') +
      '></label><button class="primary">' +
      (register ? 'Аккаунт ашу' : 'Кіру') +
      '</button></form>' +
      btn('toggle-auth', register ? 'Аккаунтым бар' : 'Жаңа аккаунт ашу', 'quiet') +
      (demo ? btn('portal', 'Демо рөлдеріне оралу', 'quiet') : '') +
      '</section></div>'
    )
  }
  function task(e, hero = false) {
    const mine = !owner || owner === user.id,
      s = stat(e)
    return (
      (hero
        ? `<section class="qnext"><div class="qtag">${s==='due'?'Белгі күтілуде':'Келесі іс'}</div>
        <div class="qart ${e.kind==='measure'&&(!e.metric||e.metric==='pressure')?'cuff':'kin'}"></div>
        <time>${time(e.due)}</time><h2>${planText(e.title)}</h2>
        <p>${e.note?planText(e.note):e.kind==='measure'?'Өлшеу нәтижесін күнделікке енгізіңіз.':esc(kinds[e.kind])+' · '+label[s]}</p>`
        : '<article class="row"><strong class="clock">' +
          time(e.due) +
          '</strong>'+icon(({medicine:'pill',exercise:'footprints',visit:'hospital'})[e.kind])+'<div class="grow"><strong>' +
          planText(e.title) +
          '</strong><br><span class="pill ' +
          s +
          '">' +
          label[s] +
          '</span>') +
      (e.kind === 'visit' ? describe(e, esc) : '') +
      (!hero && e.note ? '<p>' + planText(e.note) + '</p>' : '') +
      (e.result
        ? '<p>Нәтиже: ' +
          esc(e.result) +
          (e.measured_at
            ? ' · ' +
              new Date(Date.parse(e.measured_at) + 18000000).toISOString().slice(0, 10) +
              ' ' +
              time(e.measured_at)
            : '') +
          '</p>'
        : '') +
      (e.done ? '<small>Белгіленген уақыт · ' + time(e.done) + '</small>' : '') +
      (e.comment ? '<p><b>Ескертпе</b> · ' + '<span translate="no">' + esc(e.comment) + '</span></p>' : '') +
      (mine && e.done
        ? '<details><summary>Ескертпе ' +
          (e.comment ? 'өзгерту' : 'қосу') +
          '</summary><form class="memo" data-id="' +
          esc(e.id) +
          '"><label>Жақындарыңызға көрінетін жазба<textarea name="comment" maxlength="250" placeholder="Мысалы, өлшеуді кешке қайталадым">' +
          esc(e.comment) +
          '</textarea></label><button>Ескертпені сақтау</button></form></details>'
        : '') +
      (mine && (e.kind !== 'measure' || e.done)
        ? '<div class="buttonrow">' +
          btn(
            e.done ? 'undo' : 'done',
            e.done ? 'Белгіні алып тастау' : '✓　Орындадым',
            hero ? 'primary' : e.done ? 'quiet' : 'primary',
            e.id,
          ) +
          '</div>'
        : '') +
      (mine && e.kind === 'measure' ? measurementForm(e, esc) : '') +
      (hero ? '</section>' : '</div></article>')
    )
  }
  function dashboard(list,model) {
    dailyModel={...model,today}
    dashboardRecords=list
    const {eligible,done,later,percent}=totals(list)
    const next=list.find(e=>stat(e)==='due')||list.find(e=>stat(e)==='wait')
    const entries=doses(model.records,today.slice(0,7)).filter(x=>x.date===today).sort((a,b)=>a.clock.localeCompare(b.clock))
    const medicine=entries.map(x=>{
      const med=model.records.find(r=>r.id===x.drug).data
      const dose=model.records.find(r=>r.id===x.key)
      const undo=dose?.data.amount&&!owner?btn('restore','Қайтару','quiet',x.key):''
      return `<div class="medline">${icon('pill')}<time>${esc(x.clock)}</time><div>${esc(x.title)}<small>${esc(med.amount)} · ${esc(med.form)}</small></div>${x.marked?'✓ Белгіленді '+undo:owner?'Күтілуде':btn('dose','Қабылдадым','',x.drug+'|'+x.clock)}</div>`
    }).join('')
    const familyTasks=model.records.filter(r=>['duty','help','handoff'].includes(r.kind)&&!r.data.done&&(!r.data.date||r.data.date<=today))
    const visit=model.records.filter(r=>r.kind==='visit').map(r=>r.data).filter(v=>!v.done&&v.date>=today).sort((a,b)=>(a.date+a.clock).localeCompare(b.date+b.clock))[0]
    const jump=(p,title)=>`<a href="/space?owner=${owner||user.id}&page=${p}">${title} →</a>`
    return `<div class="qdate"><h1>Бүгін</h1>${icon('calendar-days')} ${datestr(today)}</div>
    <div class="qday"><div>${next?task(next,true):`<section class="qnext"><h2>${list.some(e=>!e.done)?'Белгі қойылмаған тапсырмалар бар':list.length?'Барлығы орындалды':'Бүгінгі кесте бос'}</h2>${link('agenda','Алдағы жоспар →')}</section>`}
    <section class="qtimeline"><h2>Бүгінгі күн тәртібі</h2>${['miss','due','wait','done'].map(k=>{
      const group=list.filter(e=>e!==next&&(k==='done'?e.done:stat(e)===k))
      if(!group.length)return ''
      const rows=group.map(e=>task(e)).join('')
      return k==='done'?`<details><summary>Орындалды · ${group.length}</summary>${rows}</details>`:(k==='miss'?'<h3>Белгі қойылмаған</h3>':'')+rows
    }).join('')}${list.length<2?link('plans','Кестені ашу →'):''}</section>${medicine?`<section class="medtoday"><h2>Дәрі қабылдау</h2>${medicine}${jump('pharmacy','Дәрі қобдишасы')}</section>`:''}</div>
    <aside><section><h2>Қазірге дейін</h2><div class="qcount"><div class="qmeter" style="--pc:${percent}%"><b>${eligible?done+'/'+eligible:'—'}</b><small>${eligible?'іс орындалды':'Әзірге іс жоқ'}</small></div><div>Кейін тағы<strong>${later} іс</strong></div></div>${link('history','Тарихты көру →')} ${jump('health&card=1','Пациент картасы')}</section>
    <section><h2>Келесі қабылдау</h2>${visit?`<h3>${icon('calendar-days')} ${datestr(visit.date)} · ${esc(visit.clock)}</h3><p>${esc(visit.title)} · ${esc(visit.person)}</p>`:'<p>Қабылдау жоспарланбаған</p>'}${jump('calendar'+(visit?'&date='+visit.date:''),'Күнтізбе')}</section>
    <section><h2>Отбасы</h2>${familyTasks.slice(0,3).map(r=>`<p><b>${esc(r.data.title||r.data.person)}</b><br>${esc(r.data.note||r.data.date)}</p>`).join('')}<p>${family.helpers.length} көмекші · ${family.owners.length} жақын адам</p>${jump('family','Жақындарым')} ${readOnly()?'':jump('family&type=help','Көмек сұрау')}</section></aside></div>`
  }
  function planForm() {
    const p = edit || {
      title: '',
      note: '',
      kind: 'procedure',
      clock: '09:00',
      days: 'once',
      start_day: today,
      grace: 30,
    }
    const repeat = p.days === 'once' ? 'once' : p.days === '0,1,2,3,4,5,6' ? 'daily' : 'custom'
    return (
      '<section class="panel"><h2>' +
      (edit ? 'Кестені өзгерту' : 'Жаңа тапсырма') +
      '</h2><form id="plan"><label>Атауы<input required maxlength="100" name="title" placeholder="Мысалы, Қан қысымын өлшеу" value="' +
      esc(p.title) +
      '"></label><label>Тапсырма түрі<select name="kind">' +
      Object.entries(kinds)
        .map(
          ([v, t]) =>
            '<option value="' + v + '" ' + (v === p.kind ? 'selected' : '') + '>' + t + '</option>',
        )
        .join('') +
      '</select></label><label>Нұсқаулық<textarea name="note" placeholder="Қосымша мәлімет (міндетті емес)" maxlength="500">' +
      esc(p.note) +
      '</textarea></label><label>' +
      (edit ? 'Қай күннен бастап өзгертіледі?' : 'Басталу күні') +
      '<input type="date" required name="start_day" min="' +
      today +
      '" value="' +
      (p.start_day < today ? today : p.start_day) +
      '"></label><label>Уақыты<input type="time" required name="clock" value="' +
      p.clock +
      '"></label><label>Қайталануы<select name="repeat">' +
      [
        ['once', 'Бір рет'],
        ['daily', 'Күн сайын'],
        ['custom', 'Таңдалған күндер'],
      ]
        .map(
          ([v, t]) =>
            '<option value="' + v + '" ' + (v === repeat ? 'selected' : '') + '>' + t + '</option>',
        )
        .join('') +
      '</select></label><fieldset id="week" ' +
      (repeat !== 'custom' ? 'hidden' : '') +
      '><legend>Апта күндері</legend><div class="week">' +
      [1, 2, 3, 4, 5, 6, 0]
        .map(
          (i) =>
            '<label><input type="checkbox" name="weekday" value="' +
            i +
            '" ' +
            (p.days.includes(i) ? 'checked' : '') +
            '>' +
            days[i] +
            '</label>',
        )
        .join('') +
      '</div></fieldset>' +
      planOptions(p, !!edit, esc, today) +
      '<label>Белгі қойылмаса, қанша минуттан кейін хабарлау керек?<input name="grace" type="number" min="0" max="1440" required value="' +
      p.grace +
      '"></label><div class="buttonrow"><button class="primary">Сақтау</button>' +
      btn('cancel', 'Болдырмау') +
      '</div></form></section>'
    )
  }
  function schedule() {
    return (
      '<div class="sectionhead"><h1>Күтім кестесі</h1>' +
      picker() +
      '</div><div class="columns"><section class="panel"><div class="sectionhead"><h2>' +
      esc(profile()) +
      '</h2>' +
      (readOnly() ? '<small>Тек көру</small>' : btn('new', '＋ Тапсырма', 'primary')) +
      '</div>' +
      (plans
        .map(
          (p) =>
            '<div class="row"><strong>' +
            p.clock +
            '</strong><div class="grow"><strong>' +
            esc(p.title) +
            '</strong><p>' +
            esc(kinds[p.kind]) +
            ' · ' +
            (p.days === 'once'
              ? p.start_day
              : p.days
                  .split(',')
                  .map((d) => days[d])
                  .join(', ')) +
            '</p>' +
            describe(p, esc) +
            (readOnly()
              ? ''
              : '<div class="buttonrow">' +
                btn('edit', 'Өзгерту', '', p.id) +
                btn('stop', 'Тоқтату', 'quiet', p.id) +
                '</div>') +
            '</div></div>',
        )
        .join('') || '<p>Алғашқы тапсырманы қосыңыз.</p>') +
      '</section><aside>' +
      (formOpen
        ? planForm()
        : '<section class="panel"><h2>Қайталанатын күтім</h2><p>Күнделікті тапсырмалар үшін уақытты және апта күндерін таңдаңыз. Кестені тоқтатқанда бұрынғы белгілер тарихта сақталады.</p></section>') +
      '</aside></div>'
    )
  }
  function mailPanel() {
    const m = family.mail
    if (!m) return ''
    return (
      '<details class="panel"><summary>Хабарлама баптаулары</summary>' +
      btn('mute', muted ? 'Мәзірде санын көрсету' : 'Мәзірде санын жасыру') +
      '<p>' +
      esc(user.email) +
      ' · ' +
      (m.preview ? 'Демо пошта' : 'Электрондық пошта') +
      '</p>' +
      btn('mail', m.enabled ? 'Жазылымды өшіру' : 'Хабарламаларға жазылу') +
      (m.preview && m.last
        ? '<details><summary>Соңғы демо хат · ' +
          time(m.last) +
          '</summary><p>' +
          esc(m.text) +
          '</p></details>'
        : '') +
      '</details>'
    )
  }
  function alertGroups(resolved) {
    const groups = new Map()
    for (const alert of family.alerts.filter((a) => Boolean(a.done) === resolved)) {
      if (!groups.has(alert.owner)) groups.set(alert.owner, [])
      groups.get(alert.owner).push(alert)
    }
    return (
      [...groups.values()]
        .map(
          (list) =>
            '<h3>' +
            esc(list[0].name) +
            '</h3>' +
            list
              .map(
                (a) =>
                  '<div class="row"><div class="grow"><strong>' +
                  esc(a.title) +
                  '</strong><p>' +
                  datestr(a.day) +
                  ' · ' +
                  time(a.due) +
                  '</p><small>' +
                  (a.done ? 'Белгіленді · ' + time(a.done) : 'Белгі қойылмаған') +
                  '</small>' +
                  (a.done || family.owners.find((o) => o.id === a.owner)?.viewer
                    ? ''
                    : a.contacted
                      ? '<p>' + esc(a.contacted) + ' · ' + time(a.contacted_at) + ' · хабарласады</p>'
                      : '<p>' +
                        Math.max(0, Math.floor((Date.now() - Date.parse(a.due)) / 60000)) +
                        ' минут өтті</p>' +
                        btn('followup', 'Мен хабарласамын', 'primary', a.id)) +
                  '</div>' +
                  btn('open-event', 'Жазбаны ашу', '', a.id) +
                  '</div>',
              )
              .join(''),
        )
        .join('') || '<p>Хабарлама жоқ.</p>'
    )
  }
  function relatives() {
    return (
      '<div class="sectionhead"><h1>Отбасы</h1></div><nav class="tabs"><a href="/space?page=family&owner='+(owner||user.id)+'">Істер</a><a class="active" href="/family">Қолжетімділік</a><a href="/space?page=news&owner='+(owner||user.id)+'">Хабарламалар</a></nav><div class="columns"><div><section class="panel"><h2>Назар аудару қажет</h2>' +
      alertGroups(false) +
      '<details><summary>Кейін белгіленгендер</summary>' +
      alertGroups(true) +
      '</details>' +
      '</section></div><aside>' +
      mailPanel() +
      '<section class="panel"><h2>Жақындарым</h2>' +
      (family.owners
        .map(
          (o) =>
            '<div class="row"><span>' +
            esc(o.name) +
            '</span>' +
            btn('open-owner', 'Күнделік', '', o.id) + btn('leave','Шығу','quiet',o.id)+
            '</div>',
        )
        .join('') || '<p>Күнделікті ашу үшін жақыныңыз берген кодты енгізіңіз.</p>') +
      '<form id="join"><label>Шақыру коды<input name="code" required maxlength="32"></label><button>Қосылу</button></form></section><section class="panel"><h2>Менің көмекшілерім</h2>' +
      family.helpers
        .map(
          (h) =>
            '<div class="row"><span>' +
            esc(h.name) +
            '</span>' +
            '<small>' +
            (h.viewer ? 'Тек көру' : 'Өзгерте алады') +
            '</small>' +
            btn('access', h.viewer ? 'Өзгертуге рұқсат беру' : 'Тек көруге ауыстыру', '', h.id) +
            btn('revoke', 'Рұқсатты қайтару', 'quiet', h.id) +
            '</div>',
        )
        .join('') +
      btn('invite', 'Көмекшіні шақыру') +
      (invite ? '<p>Бір реттік код · 24 сағат<br><strong>' + esc(invite) + '</strong></p>' : '') +
      '</section></aside></div>'
    )
  }
  const dayOf = (s) => new Date(Date.parse(s) + 18000000).toISOString().slice(0, 10)
  let dailyModel=null,dashboardRecords = []
  function show(body) {
    lastSync = Date.now()
    options.beforeShow?.()
    document.documentElement.classList.toggle('large', large())
    const info=notice?`<div class="notice" role="status">${esc(notice)}</div>`:''
    if(user&&location.pathname!=='/present'){
      const person=family.owners.find(o=>o.id===owner)||user
      root.innerHTML=frame({user,person,esc,family,tab:page()==='family'?'access':page(),body:info+body})
      startNotices(api,user,person,page()==='today'?dailyModel:null)
      return
    }
    root.innerHTML=`<header><div class="header">${brand}<div class="tools"><span class="langSlot"></span>${demo?'<a href="/present">Таныстыру</a>':''}${btn('large',large()?'А−':'А＋','quiet')}${user?btn('logout','Шығу','quiet'):btn('regular','Кіру','primary')}</div></div></header><main id="main">${info}${body}</main>`
  }
  async function render(silent = false) {
    const n = ++serial
    const stop=!silent?waitForPage():null
    try {
      const me = await api('me')
      if (n !== serial) return
      if (user && user.id !== me.user?.id) {
        location.reload()
        return
      }
      user = me.user
      demo = me.demo
      muted = localStorage.getItem('mute-' + user?.id) === '1'
      today = me.today
      selected = selected || today
      if(demo&&location.pathname==='/group'){
        if(!childApp){childApp=()=>{};const {groupEntry}=await import('./group.js');groupEntry(root,api,esc,user)}
        return
      }
      if (demo && location.pathname === '/showcase') {
        if (!childApp) {
          const { showcase } = await import('./showcase.js')
          childApp = showcase(root, api, esc, time)
        }
        return
      }
      if(['ali','nur','mira','asan','aruzhan'].includes(user?.role)&&location.pathname==='/present'){location.replace('/balazhan');return}
      if (demo && location.pathname==='/present' && step!=='regular') {
        show('<h1>Таныстыру</h1><p>Оқу деректері · Нақты мекемелерге сұрау жіберілмейді.</p><div class="buttonrow"><a href="/showcase">Үш рөлді бір экранда көру →</a>'+(['aisha','erasyl','dana','madina','sara','zhan','director','ainur'].includes(user?.role)?btn('reset','Демоны жаңарту','quiet'):'')+'</div>'+portal(step||'adult')+portal('kids'))
        return
      }
      if (!user) {
        show(demo && location.pathname!=='/login' && step !== 'regular' ? portal(step) : auth())
        return
      }
      if (
        user.role &&
        !['aisha', 'erasyl'].includes(user.role) &&
        !(user.role === 'dana' && !location.pathname.startsWith('/balazhan') && location.pathname !== '/')
      ) {
        if (!childApp) {
          const { mountChild } = await import('./balazhan.js')
          childApp = mountChild(root, api, esc, time)
        }
        return
      }
      const f = await api('family')
      if (n !== serial) return
      family = f
      if (location.pathname === '/space') {
        if (!childApp) {
          childApp = () => {}
          const { hub } = await import('./services.js')
          try{await hub(root,api,esc,user,family)}catch(e){childApp=null;throw e}
        }
        return
      }
      if (!root.querySelector('main') && location.search) {
        const initial = new URLSearchParams(location.search).get('owner')
        const query=new URLSearchParams(location.search)
        if(page()==='history'&&/^\d{4}-\d{2}-\d{2}$/.test(query.get('day'))){selected=query.get('day');focusEvent=query.get('event')||'day'}
        if (initial === user.id) sessionStorage.setItem('own-' + user.id, '1')
        else if (initial && family.owners.some((o) => o.id === initial)) state.set({ owner: initial })
      }
      owner = state.read().owner || ''
      if (
        user.role === 'erasyl' &&
        !sessionStorage.getItem('own-' + user.id) &&
        !owner &&
        family.owners.length
      ) {
        owner = family.owners[0].id
        state.set({ owner })
      }
      period = state.read().period || 7
      if (owner && !family.owners.some((x) => x.id === owner)) {
        owner = ''
        state.set({ owner: '' })
        formOpen = false
        edit = null
        notice = 'Күнделікке рұқсат тоқтатылды'
        silent = false
      }
      let body
      if (page() === 'today') body = dashboard(...await Promise.all([api(endpoint('today')),api(endpoint('services?view=day'))]))
      if (page() === 'family') body = relatives()
      if (page() === 'plans') {
        plans = await api(endpoint('plans'))
        body = schedule()
      }
      if (page() === 'agenda') {
        const { renderAgenda } = await import('./review.js')
        const week = await api(endpoint('agenda?offset=' + offset))
        body =
          '<div class="sectionhead"><h1>Апталық жоспар</h1>' +
          picker() +
          '</div><div class="sectionhead"><h2>' +
          esc(profile()) +
          '</h2><div class="buttonrow">' +
          btn('week', 'Алдағы 7 күн', offset === 0 ? 'primary' : '', '0') +
          btn('week', 'Келесі 7 күн', offset === 7 ? 'primary' : '', '7') +
          '</div></div>' +
          renderAgenda(week, agendaKind, { esc, kinds, datestr, label, stat })
      }
      if (page() === 'report') {
        const { report } = await import('./review.js')
        const records = await api(endpoint('history?period=' + period))
        reportRows = records.filter(
          (e) => (!reportKind || e.kind === reportKind) && (!reportMetric || e.metric === reportMetric),
        )
        body =
          '<div class="sectionhead screen-only"><h1>Күтім есебі</h1>' +
          picker() +
          '</div><div class="report-tools screen-only">' +
          btn('period', '7 күн', period === 7 ? 'primary' : '', '7') +
          btn('period', '30 күн', period === 30 ? 'primary' : '', '30') +
          btn('print', 'Басып шығару / PDF') +
          btn('csv', 'Excel үшін CSV') +
          '</div><label class="kind-filter screen-only">Тапсырма түрі<select id="report-kind"><option value="">Барлығы</option>' +
          Object.entries(kinds)
            .map(
              ([k, t]) =>
                '<option value="' +
                k +
                '" ' +
                (reportKind === k ? 'selected' : '') +
                '>' +
                t +
                '</option>',
            )
            .join('') +
          '</select></label>' +
          (!reportKind || reportKind === 'measure'
            ? '<label class="kind-filter screen-only">Көрсеткіш<select id="report-metric"><option value="">Барлығы</option>' +
              metricOptions(reportMetric) +
              '</select></label>'
            : '') +
          (reportMetric ? '<p>Көрсеткіш · ' + metrics[reportMetric][0] + '</p>' : '') +
          (reportKind ? '<p>Тапсырма түрі · ' + esc(kinds[reportKind]) + '</p>' : '') +
          report(reportRows, profile(), today, period, { esc, time, label, stat })
      }
      if (page() === 'report' && !reportRows.length) body = btn('clear-report', 'Сүзгіні тазарту') + body
      if (page() === 'history') {
        const records = await api(
            endpoint(
              'history?period=' + period + (focusEvent||selected!==today ? '&day=' + encodeURIComponent(selected) : ''),
            ),
          ),
          { chart } = await import('./history.js')
        body =
          '<div class="sectionhead"><h1>Күтім тарихы</h1>' +
          picker() +
          '</div><div class="buttonrow">' +
          btn('period', '7 күн', period === 7 ? 'primary' : '', '7') +
          btn('period', '30 күн', period === 30 ? 'primary' : '', '30') +
          '</div>' +
          '<label class="kind-filter">Күнді таңдау<input id="history-date" max="'+today+'" type="date" value="'+esc(selected)+'"></label>'+
          '<form id="history-search" class="panel"><label>Тарихтан іздеу<input type="search" name="query" value="' +
          esc(historySearch) +
          '" placeholder="Атауы, түрі немесе күн (ЖЖЖЖ-АА-КК)"></label><div><button>Іздеу</button>' +
          btn('clear-search', 'Тазарту', 'quiet') +
          '</div></form>' +
          chart(
            records.filter((e) =>
              [e.title, kinds[e.kind], e.day, russian(e.title), russian(kinds[e.kind])]
                .join(' ')
                .toLocaleLowerCase()
                .includes(historySearch.toLocaleLowerCase()),
            ),
            period,
            today,
            selected,
            { esc, stat, time, label },
          )
      }
      if (['plans', 'agenda'].includes(page()))
        body = '<nav class="tabs">' + link('plans', 'Кесте') + link('agenda', 'Апта') + '</nav>' + body
      if (['history', 'report'].includes(page()))
        body = '<nav class="tabs">' + link('history', 'Тарих') + link('report', 'Есеп') + '</nav>' + body
      if (silent && root.querySelector('input:focus,textarea:focus,select:focus,details[open]')) return
      if (
        n === serial &&
        (!silent || !root.contains(document.activeElement) || document.activeElement === document.body)
      ) {
        show(body)
        if (focusEvent && page() === 'history') {
          document.getElementById('event-' + focusEvent)?.focus()
          focusEvent = ''
        }
      }
    } catch (e) {
      if (silent && n === serial) {
        const old = root.querySelector('.offline') || document.createElement('p')
        old.className = 'notice offline'
        old.textContent = 'Байланыс үзілді. Соңғы жаңарту · ' + time(lastSync)
        root.querySelector('main')?.prepend(old)
      } else if (!silent && n === serial) {
        notice = e.message
        show('<p>Деректерді жүктеу мүмкін болмады.</p>' + btn('retry', 'Қайталау'))
      }
    } finally {stop?.()}
  }
  async function persistMark(id, change) {
    const date = dashboardRecords.find((record) => record.id === id)?.day || today
    await saveMark(
      () => api(endpoint('events/' + id), 'PATCH', change),
      async () =>
        (await api(endpoint('history?period=7&day=' + date))).find((record) => record.id === id),
      change,
    )
  }
  async function confirmEarly(id) {
    const task = dashboardRecords.find((e) => e.id === id)
    return (
      !task ||
      task.done ||
      stat(task) !== 'wait' ||
      ask(
        datestr(task.day) + ' · ' + time(task.due) + '\nЖоспарланған уақыт әлі келген жоқ.',
        'Ерте белгілеу',
      )
    )
  }
  async function handle(e) {
    const a = e.target.closest('[data-action],[data-nav],[data-date]'),
      form = e.type === 'submit' ? e.target : null
    if (childApp || (!form && !a)) return
    e.preventDefault()
    if (busy) return
    if (a?.dataset.nav) {
      if (
        (formOpen || root.querySelector('.reading[open]')) &&
        !(await ask('Сақталмаған өзгерістер жоғалады.', 'Жалғастыру'))
      )
        return
      notice = ''
      go(a.dataset.nav)
      return
    }
    if (a?.dataset.date) {
      selected = a.dataset.date
      await render()
      return
    }
    const action = a?.dataset.action,
      id = a?.dataset.id
    busy = true
    notice = ''
    try {
      if (['adult', 'kids', 'portal', 'regular'].includes(action)) {
        if(location.pathname==='/login'&&action==='portal'){location.assign('/');return}
        if(location.pathname==='/present'){ location.assign(action==='regular'?'/login':'/');return }
        step = action === 'portal' ? '' : action
        await render()
        return
      }
      if (action === 'enter') {
        const stop=waitForPage()
        try{await enter(api,id)}catch(err){stop();throw err}
        return
      }
      if(action==='dose'||action==='restore'){
        const [drug,clock]=id.split('|')
        if(!await ask(action==='restore'?'Қорды қалпына келтіресіз бе?':clock+' · Қабылдауды белгілеу керек пе?',action==='restore'?'Қайтару':'Белгілеу'))return
        await api(endpoint('services'),'POST',action==='dose'?{kind:'dose',data:{drug,clock}}:{id,undoDose:true})
        notice='Дәрі қобдишасы жаңартылды'
      }
      if (action === 'reset') {
        if (await ask('Демо жазбаларын бастапқы күйге қайтару керек пе?', 'Қалпына келтіру')) {
          await api('reset-demo', 'POST')
          location.reload()
        }
        return
      }
      if (action === 'followup') {
        await api('followup', 'POST', { id })
        notice = 'Жауапты адам белгіленді'
      }
      if (form && !form.matches('#auth,#plan,#join,#history-search,.measure,.memo')) return
      if (form) {
        const fd = new FormData(form),
          b = Object.fromEntries(fd)
        if (form.classList.contains('memo')) {
          await api(endpoint('events/' + form.dataset.id), 'PATCH', { comment: b.comment })
          notice = 'Ескертпе сақталды'
        }
        if (form.id === 'history-search') {
          historySearch = String(b.query || '').trim()
        }
        if (form.id === 'auth') {
          await api(register ? 'register' : 'login', 'POST', b)
          if(demo&&!register){location.assign('/space');return}
          go('today')
          return
        }
        if (form.id === 'plan') {
          b.days =
            b.repeat === 'once'
              ? 'once'
              : b.repeat === 'daily'
                ? '0,1,2,3,4,5,6'
                : fd.getAll('weekday').join(',')
          if (!b.days) throw Error('Апта күндерін таңдаңыз')
          if (b.days) {
            const preview = previewPlan(b, datestr)
            if (!(await ask(profile() + ' · ' + b.title + '\n' + preview.join('\n'), 'Кестені сақтау')))
              return
          }
          await api(endpoint(edit ? 'plans/' + edit.id : 'plans'), edit ? 'PUT' : 'POST', b)
          formOpen = false
          edit = null
          notice = 'Кесте сақталды'
        }
        if (form.id === 'join') {
          await api('join', 'POST', b)
          notice = 'Күнделік қосылды'
        }
        if (form.classList.contains('measure')) {
          if (!(await confirmEarly(form.dataset.id))) return
          await persistMark(
            form.dataset.id,
            b.metric === 'text'
              ? { done: true, result: b.result }
              : {
                  done: true,
                  measurement: {
                    metric: b.metric,
                    reading: Number(b.reading),
                    second_value: b.metric === 'pressure' ? Number(b.second_value) : null,
                    measured_at: new Date(b.measured_at + ':00+05:00').toISOString(),
                  },
                },
          )
          notice = 'Нәтиже сақталды'
        }
      } else if (action === 'toggle-auth') {
        register = !register
      } else if (action === 'large') {
        const big = !large()
        if (options.toggleLarge) options.toggleLarge()
        else localStorage.setItem('qamqor-text', big ? 'large' : 'normal')
        document.documentElement.classList.toggle('large', big)
        a.textContent = big ? 'А−' : 'А＋'
        return
      } else if (action === 'logout') {
        if (
          (formOpen || root.querySelector('details[open] form')) &&
          !(await ask('Сақталмаған өзгерістер жоғалады.', 'Шығу'))
        )
          return
        sessionStorage.removeItem('own-' + user.id)
        await api('logout', 'POST')
        location.assign('/')
        return
      } else if (action === 'done' || action === 'undo') {
        if (action === 'done' && !(await confirmEarly(id))) return
        await persistMark(id, { done: action === 'done' })
        notice = action === 'done' ? 'Орындалды. Белгі сақталды.' : 'Белгі алынды'
      } else if (action === 'new' || action === 'edit') {
        formOpen = true
        edit = action === 'edit' ? plans.find((p) => p.id === id) : null
      } else if (action === 'cancel') {
        formOpen = false
        edit = null
      } else if (action === 'stop') {
        if (!(await ask('Бұрынғы белгілер тарихта қалады.', 'Кестені тоқтату'))) return
        await api(endpoint('plans/' + id), 'DELETE')
      } else if (action === 'mute') {
        localStorage.setItem('mute-' + user.id, muted ? '0' : '1')
        notice = 'Хабарлама баптаулары сақталды'
      } else if (action === 'mail') {
        await api('mail', 'PUT', { enabled: !family.mail.enabled })
      } else if (action === 'invite') {
        invite = (await api('invite', 'POST')).code
      } else if (action === 'access') {
        await api('access', 'POST', {
          helper: id,
          view: !family.helpers.find((h) => h.id === id)?.viewer,
        })
        notice = 'Рұқсат өзгертілді'
      } else if(action==='leave'){
        if(!await ask('Ортақ күнделіктен шығасыз ба?','Шығу'))return
        await api('leave','POST',{owner:id})
        location.replace('/family')
        return
      } else if (action === 'revoke') {
        if (!(await ask('Көмекші күнделікті көре алмайды.', 'Рұқсатты қайтару'))) return
        await api('revoke', 'POST', { helper: id })
      } else if (action === 'open-event') {
        const record = family.alerts.find((a) => a.id === id)
        if (record) {
          state.set({ owner: record.owner })
          historySearch = ''
          selected = record.day
          focusEvent = record.id
          go('history')
          return
        }
      } else if (action === 'open-owner') {
        state.set({ owner: id })
        go('today')
        return
      } else if (action === 'week') {
        offset = Number(id)
      } else if (action === 'csv') {
        const { csv } = await import('./exports.js')
        const blob = new Blob(['\uFEFF', csv(reportRows, { label, stat, time })], {
          type: 'text/csv;charset=utf-8',
        })
        const href = URL.createObjectURL(blob),
          anchor = document.createElement('a')
        anchor.href = href
        anchor.download = 'Qamqor-' + today + '-' + period + '.csv'
        anchor.click()
        setTimeout(() => URL.revokeObjectURL(href), 1000)
        return
      } else if (action === 'clear-report') {
        reportKind = reportMetric = ''
      } else if (action === 'clear-search') {
        historySearch = ''
      } else if (action === 'print') {
        window.print()
        return
      } else if (action === 'period') {
        state.set({ period: Number(id) })
        selected = today
      }
      await render()
      if (action === 'edit' || action === 'new') root.querySelector('[name=title]')?.focus()
      if (action === 'cancel' || form?.id === 'plan') root.querySelector('[data-action=new]')?.focus()
      if (form?.matches('.measure,.memo') || action === 'done' || action === 'undo') {
        const target = root.querySelector('[data-id="' + (id || form?.dataset.id) + '"]')
        const group = target?.closest('details')
        if (group) group.open = true
        target?.focus?.({ preventScroll: true })
      }
    } catch (err) {
      const main = root.querySelector('main')
      main.querySelector('.notice')?.remove()
      const msg = document.createElement('div')
      msg.className = 'notice error'
      msg.role = 'alert'
      msg.textContent = err.message
      main.prepend(msg)
      msg.scrollIntoView({ block: 'nearest' })
    } finally {
      busy = false
    }
  }
  const change = (e) => {
    if (e.target.name === 'kind') root.querySelector('#visit-fields').hidden = e.target.value !== 'visit'
    if (e.target.name === 'metric') {
      const form = e.target.form,
        at =
          form.elements.measured_at?.value || new Date(Date.now() + 18000000).toISOString().slice(0, 16)
      form.querySelector('.reading-fields').outerHTML = fields(e.target.value, {}, at, esc)
    }
    if(e.target.id==='history-date'&&e.target.value){selected=e.target.value;render()}
    if (e.target.id === 'report-metric') {
      reportMetric = e.target.value
      render()
    }
    if (e.target.id === 'report-kind') {
      reportKind = e.target.value
      if (reportKind && reportKind !== 'measure') reportMetric = ''
      render()
    }
    if (e.target.id === 'agenda-kind') {
      agendaKind = e.target.value
      render()
    }
    if (e.target.id === 'owner') {
      sessionStorage.setItem('own-' + user.id, '1')
      state.set({ owner: e.target.value })
      edit = null
      formOpen = false
      render()
    }
    if (e.target.name === 'repeat') root.querySelector('#week').hidden = e.target.value !== 'custom'
  }
  root.addEventListener('submit', handle)
  root.addEventListener('click', handle)
  root.addEventListener('change', change)
  const pop = () => {
    if (childApp) return
    formOpen = false
    edit = null
    const previousOwner=new URLSearchParams(location.search).get('owner')
    state.set({owner:previousOwner&&previousOwner!==user?.id?previousOwner:''})
    render()
  }
  window.addEventListener('popstate', pop)
  const onVisible = () => {
    if (
      !childApp &&
      !document.hidden &&
      !busy &&
      user &&
      !formOpen &&
      !root.querySelector('details[open],input:focus')
    )
      render(true)
  }
  document.addEventListener('visibilitychange', onVisible)
  const timer = setInterval(() => {
    if (!childApp && !document.hidden && !busy && user) {
      if (['today', 'family'].includes(page()) && !root.querySelector('details[open]')) render(true)
      else if (owner)
        api('family')
          .then((f) => {
            if (owner && !f.owners.some((o) => o.id === owner)) render()
          })
          .catch(() => {})
    }
  }, 10000)
  render()
  return () => {
    document.removeEventListener('visibilitychange', onVisible)
    childApp?.()
    serial++
    clearInterval(timer)
    root.removeEventListener('submit', handle)
    root.removeEventListener('click', handle)
    root.removeEventListener('change', change)
    window.removeEventListener('popstate', pop)
  }
}
