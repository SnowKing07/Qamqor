import {russian} from './locale.js'
import { board } from './community.js'
import { pressureGraph, journal, previewFile } from './records.js'
import { careCard, reminders, doses, questions, startNotices } from './care-tools.js'
import { frame, icon } from './frame.js'
import { guide, bindGuide } from './guide.js'
import { brand, ask } from './portal.js'
const fields = {
  dependent: [
    'Бала профилі',
    'title|Бүркеншік аты*',
    'age|Жас тобы|3–6,7–11,12–17',
    'note|Күн тәртібі|area',
  ],
  profile: [
    'Жеке профиль',
    'avatar|Аватар|🌿,🌷,☀️,🦋,🏔️,🌱',
    'age|Жас|number',
    'city|Қала',
    'phone|Байланыс|tel',
    'goal|Мақсат|Өзіме күтім жасау,Жақыныма көмектесу,Балаға қамқорлық,Күн тәртібін жоспарлау',
    'first|Алғашқы бөлім|Бүгін,Дәрі қобдишасы,Отбасы істері,Күнтізбе',
    'note|Күтім ерекшеліктері|area',
  ],
  passport: [
    'Денсаулық паспорты',
    'blood|Қан тобы',
    'allergy|Аллергия',
    'chronic|Созылмалы аурулар',
    'care|Күтім ерекшеліктері|area',
    'contact|Жақын адамның байланысы',
  ],
  drug: [
    'Дәрі қосу',
    'title|Атауы*',
    'form|Түрі|Таблетка,Капсула,Дана,мл',
    'stock|Қалдық*|number',
    'amount|Бір қабылдауға арналған саны*|number',
    'times|Қабылдау уақыты*|text|08:00, 20:00',
    'date|Курстың басталуы*|date',
    'end|Соңғы күні|date',
    'expiry|Жарамдылық мерзімі|date',
    'place|Сақтау орны',
    'attachment|Қаптаманың суреті|file',
  ],
  buy: ['Сатып алу', 'title|Не алу керек?*', 'person|Кім алады?|people', 'note|Саны мен ескертпе'],
  well: [
    'Күнделікті жағдай',
    'date|Күні*|date',
    'clock|Уақыт|time',
    'pain|Ауырсыну (0–10)|number',
    'symptoms|Белгілер',
    'pressure|Қан қысымы|text|120/80',
    'feeling|Жалпы жағдай|Жақсы,Орташа,Нашар',
    'sleep|Ұйқы|Жақсы,Орташа,Нашар',
    'appetite|Тәбет|Жақсы,Орташа,Нашар',
    'mood|Көңіл күй|Жақсы,Орташа,Нашар',
    'energy|Қуат|Жоғары,Орташа,Төмен',
    'note|Жайсыздық|area',
  ],
  symptom: [
    'Белгі жазу',
    'title|Не мазалайды?*',
    'date|Басталған күні*|date',
    'duration|Қанша уақыт?',
    'note|Қалай өзгерді?|area',
  ],
  metric: [
    'Көрсеткіш енгізу',
    'title|Көрсеткіш*|text|Қадам саны',
    'value|Мәні*|decimal',
    'unit|Өлшем бірлігі*|text|қадам',
    'frequency|Жиілігі|Күн сайын,Апта сайын,Қажет кезде',
    'date|Күні*|date',
  ],
  duty: [
    'Отбасылық тапсырма',
    'title|Тапсырма*',
    'person|Жауапты адам*|people',
    'date|Мерзімі*|date',
    'note|Толығырақ|area',
  ],
  note: ['Отбасы жазбасы', 'title|Тақырып*', 'note|Мәтін*|area'],
  help: [
    'Көмек сұрау',
    'title|Себеп|Үйде көмек керек,Сөйлескім келеді,Бірге бару керек,Өзімді нашар сезінемін',
    'note|Қосымша ақпарат|area',
  ],
  visit: [
    'Дәрігерге бару',
    'title|Маман*',
    'date|Күні*|date',
    'clock|Уақыты*|time',
    'address|Мекенжай және кабинет',
    'person|Бірге баратын адам|people',
    'docs|Құжаттар мен заттар|area',
    'questions|Сұрақтар|area',
    'note|Қабылдау қорытындысы|area',
  ],
  file: [
    'Құжат қосу',
    'title|Құжат атауы*',
    'category|Санат|Талдау,Қорытынды,Рецепт,Басқа',
    'date|Күні*|date',
    'attachment|PDF немесе сурет|file',
  ],
  handoff: [
    'Күтімді тапсыру',
    'person|Кімге*|people',
    'date|Басталуы*|date',
    'end|Аяқталуы*|date',
    'note|Қосымша ескерту|area',
  ],
  reply: ['Пікір', 'title|Пікір*'],
}
// Keep free-form text in the author's language, including in printed summaries.
const freeText = new Set(['title','note','symptoms','chronic','allergy','care','address','contact','docs','person','place','questions','outcome','city','duration'])
const demoCopy = new Set(['Қадам саны','Жоспарлы қабылдау','Демо орталық · 12-кабинет','Күнделік пен құжаттар','Келесі кездесу қашан болады?', 'Ерасыл · отбасы','Қабылдауға бірге бару. Оқу үлгісі.', 'Демо үлгісі A','Үй қобдишасы','Қобдишаға арналған қорап','Жексенбілік жоспар','Серуеннен кейін бірге шай ішеміз.','Қабылдау уақытын нақтылау'])
function fieldAttribute(key,value) {
  if(key==='energy') return ' data-energy'
  if(key==='form') return ' data-unit'
  return freeText.has(key) && !demoCopy.has(value) ? ' translate="no"' : ''
}
const pages = {
  home: 'Бүгін',
  guide: 'Анықтамалық',
  board: 'Қауымдастық',
  profile: 'Профиль',
  health: 'Денсаулық',
  pharmacy: 'Дәрі қобдишасы',
  family: 'Отбасы істері',
  calendar: 'Күнтізбе',
  stats: 'Талдау',
  archive: 'Құжаттар',
  summary: 'Дәрігерге жинақ',
  news: 'Хабарламалар',
  search: 'Іздеу',
}
const sections = {
  health: ['passport', 'well', 'symptom', 'metric'],
  pharmacy: ['drug', 'buy', 'dose'],
  family: ['dependent', 'help', 'duty', 'handoff', 'note'],
  calendar: ['visit'],
  archive: ['file'],
  profile: ['profile'],
}
const titles = {
  dependent: 'Балаларым',
  profile: 'Жеке профиль',
  passport: 'Денсаулық паспорты',
  well: 'Жағдайым',
  symptom: 'Белгілер',
  metric: 'Көрсеткіштер',
  drug: 'Дәрілер',
  buy: 'Сатып алу тізімі',
  dose: 'Қабылдау тарихы',
  help: 'Көмек',
  duty: 'Міндеттер',
  handoff: 'Кезекшілік',
  note: 'Жазбалар',
  visit: 'Қабылдаулар',
  file: 'Мұрағат',
}
const local = (t) => new Date(Date.parse(t) + 18000000).toISOString().slice(0, 16).replace('T', ' ')
const btn = (action, title, id = '', style = '') =>
  `<button type="button" data-do="${action}" data-id="${id}" class="${style}">${title}</button>`
const box = (title, body) => `<section class="panel"><h2>${title}</h2>${body}</section>`
const empty = '<p class="muted">Әзірге жазба жоқ.</p>'
export async function hub(root, api, esc, user, family) {
  const params = new URLSearchParams(location.search)
  const owners = [user, ...family.owners],
    person = owners.find((p) => p.id === params.get('owner')) || user
  const mine = person.id === user.id,
    write = !person.viewer
  const cache = 'hub-' + user.id
  let household = [],
    shelf = ['dose', 'buy'].includes(params.get('shelf')) ? params.get('shelf') : 'drug',
    excluded = new Set(['note']),
    resultCount = 20,
    lastQuery = '',
    who = params.get('who') ?? sessionStorage.getItem('calendar-' + user.id + '-' + person.id) ?? '',
    dateChoice = params.get('date') || '',
    expanded = params.get('monthView') === '1',
    month = '',
    data,
    tab = params.get('page') || '',
    kind = params.get('type'),
    msg = '',
    pending = false,
    period = params.get('period') === '30' ? 30 : 7
  let selectedKind = params.get('kind') || ''
  function remember(key, value) {
    const uri = new URL(location.href)
    if (value) uri.searchParams.set(key, value)
    else uri.searchParams.delete(key)
    history.replaceState(history.state, '', uri)
  }
  const get = (k) => data.records.filter((r) => r.kind === k)
  const by = (id) => data.records.find((r) => r.id === id)
  const link = (p, t = pages[p], owner = person.id) =>
    `<a class="${p === tab && owner === person.id ? 'current' : ''}" href="/space?owner=${owner}&page=${p}">${esc(t)}</a>`
  const url = () => 'services?compact=1&owner=' + person.id + (month ? '&month=' + month : '')
  const add = (k, title = '＋ ' + fields[k][0]) =>
    write && (!['profile', 'dependent'].includes(k) || mine) ? btn('add', title, k, 'primary') : ''
  const options = (list, value) =>
    list.map((v) => '<option ' + (value === v ? 'selected' : '') + '>' + esc(v) + '</option>').join('')
  const names = () => data.people.map((p) => p.name)
  function form(k, record, defaults = {}) {
    const d =
      record?.data ||
      (k === 'well' ? { clock: local(new Date().toISOString()).slice(-5), ...defaults } : defaults)
    const controls = fields[k]
      .slice(1)
      .map((spec) => {
        const [key, label, type = 'text', hint = ''] = spec.split('|')
        const v = d[key] ?? (type === 'date' && key === 'date' ? data.today : '')
        const attr =
          ' name="' +
          key +
          '" ' +
          (label.includes('*') || (k === 'file' && type === 'file' && !record) ? 'required' : '')
        if (k === 'handoff' && key === 'person') {
          const duties = get('duty').filter((x) => !x.data.done)
          const recipients = data.people.filter((x) => x.id !== user.id && !Number(x.viewer))
          return `<label>Тапсырма*<select required name="task"><option value="">Таңдаңыз</option>${duties.map((x) => `<option value="${esc(x.id)}" ${d.task === x.id ? 'selected' : ''}>${esc(x.data.title)} · ${esc(x.data.person)}</option>`).join('')}</select></label>
          <label>Кімге*<select required name="recipient"><option value="">Таңдаңыз</option>${recipients.map((x) => `<option value="${esc(x.id)}">${esc(x.name)}</option>`).join('')}</select></label>
          <small>${!duties.length ? 'Алдымен отбасылық тапсырма қосыңыз.' : !recipients.length ? 'Тапсырманы орындай алатын жақыныңызды шақырыңыз.' : 'Растағанға дейін жауапты адам өзгермейді. Жаңа рұқсат берілмейді.'}</small>`
        }
        const list = type === 'people' ? names() : type.includes(',') ? type.split(',') : null
        return (
          '<label>' +
          label +
          (list
            ? '<select' +
              attr +
              '>' +
              (k === 'well' ? '<option value="">—</option>' : '') +
              options(list, v) +
              '</select>'
            : type === 'area'
              ? '<textarea maxlength="1200"' + attr + '>' + esc(v) + '</textarea>'
              : type === 'file'
                ? '<input type="file" accept="image/jpeg,image/png,image/webp' +
                  (k === 'file' ? ',application/pdf' : '') +
                  '"' +
                  attr +
                  '><small>2 МБ дейін</small>'
                : '<input type="' +
                  (type === 'decimal' ? 'number' : type) +
                  '" ' +
                  (type === 'decimal' ? 'step="any"' : type === 'number' ? 'min="0"' : '') +
                  attr +
                  ' value="' +
                  esc(v) +
                  '" placeholder="' +
                  hint +
                  '" maxlength="500">') +
          '</label>'
        )
      })
      .join('')
    const dialog = document.createElement('dialog')
    dialog.className = 'entry'
    dialog.innerHTML =
      '<form><h2>' +
      fields[k][0] +
      '</h2><small>' +
      esc(person.name) +
      ' · * міндетті</small>' +
      (['visit', 'duty', 'note'].includes(k) && get('dependent').length
        ? `<label>Кім үшін<select name="dependent"><option value="">${esc(person.name)}</option>${get(
            'dependent',
          )
            .map(
              (x) =>
                `<option value="${esc(x.id)}" ${(d.dependent || params.get('child')) === x.id ? 'selected' : ''}>${esc(x.data.title)}</option>`,
            )
            .join('')}</select></label>`
        : '') +
      controls +
      (mine && ['well', 'file', 'symptom'].includes(k)
        ? '<label class="check"><input type="checkbox" name="private" value="yes" ' +
          (d.private === 'yes' ? 'checked' : '') +
          '>Тек өзіме · Жақындарым мен есепке көрсетпеу</label>'
        : '') +
      '<p role="alert"></p><div class="buttonrow"><button class="primary">Сақтау</button><button type="button">Болдырмау</button></div></form>'
    document.body.append(dialog)
    dialog.showModal()
    if (k === 'well') {
      const f = dialog.querySelector('form')
      const more = document.createElement('details')
      more.innerHTML = '<summary>Ұйқы, тәбет және қуат</summary>'
      for (const key of ['sleep', 'appetite', 'energy'])
        more.append(f.elements.namedItem(key).closest('label'))
      f.querySelector('[role=alert]').before(more)
    }
    dialog.onclose = () => dialog.remove()
    dialog.querySelector('[type=button]').onclick = () => dialog.close()
    dialog.querySelector('form').onsubmit = async (e) => {
      e.preventDefault()
      const f = e.target,
        save = f.querySelector('button')
      save.disabled = true
      try {
        const values = Object.fromEntries(new FormData(f))
        if (
          k === 'well' &&
          !Object.entries(values).some(
            ([key, v]) => !['clock', 'date', 'private'].includes(key) && String(v).trim(),
          )
        )
          throw Error('Кемінде бір көрсеткішті енгізіңіз')
        if (k === 'well' && values.pain && Number(values.pain) > 10)
          throw Error('Ауырсыну деңгейі 0–10 аралығында')
        if (k === 'visit' && d.links) values.links = d.links
        if (k === 'reply') values.note = defaults.note
        if (k === 'drug' && +values.amount < 1) throw Error('Бір реттік санын көрсетіңіз')
        if (values.attachment) {
          const file = values.attachment
          delete values.attachment
          if (file.size > 2000000) throw Error('Файл 2 МБ-тан үлкен')
          if (file.size)
            values.attachment = await new Promise((resolve, reject) => {
              const r = new FileReader()
              r.onload = () => resolve(r.result)
              r.onerror = reject
              r.readAsDataURL(file)
            })
        }
        if (['drug', 'buy'].includes(k)) shelf = k
        await post({ kind: k, data: values, id: record?.id })
        dialog.close()
      } catch (err) {
        dialog.querySelector('[role=alert]').textContent = err.message
      } finally {
        save.disabled = false
      }
    }
  }
  function item(r) {
    const { kind: k, id, data: d } = r
    const controls =
      !(k === 'handoff' && d.task) &&
      write &&
      (k !== 'dependent' || mine) &&
      k !== 'dose' &&
      (k !== 'profile' || mine)
    const current =
      k === 'duty' &&
      !d.done &&
      get('handoff').find(
        (x) =>
          x.data.task === id &&
          x.data.done &&
          x.data.date <= data.today &&
          x.data.end >= data.today &&
          data.people.some((p) => p.id === x.data.recipient && !Number(p.viewer)),
      )
    const labels = (fields[k] || (k === 'dose' ? ['', 'date|Күні', 'clock|Уақыт'] : []))
      .slice(1)
      .map((s) => s.split('|'))
      .filter(([key]) => d[key] && !['title', 'attachment', 'avatar'].includes(key))
      .map(
        ([key, l]) =>
          '<span>' +
          l.replace('*', '') +
          ' · <b' + fieldAttribute(key,d[key]) + '>' +
          esc(key === 'person' && current ? current.data.person : d[key]) +
          '</b></span>',
      )
      .join('')
    const toggles = {
      duty: 'Орындалды',
      help: 'Көмек көрсетілді',
      buy: 'Сатып алдым',
      visit: 'Бардым',
      handoff: 'Қабылдадым',
    }
    let extra =
      d.dependent && by(d.dependent) ? '<p>Бала · ' + esc(by(d.dependent).data.title) + '</p>' : ''
    if (k === 'duty' && !d.done) {
      if (current)
        extra += `<p>Уақытша ауыстыру · ${esc(current.data.end)} дейін. Негізгі жауапты · ${esc(d.person)}</p>`
      if (write && !current) extra += btn('substitute', 'Уақытша тапсыру', id)
    }
    if (k === 'handoff' && d.task) {
      const valid =
        by(d.task) &&
        !by(d.task).data.done &&
        d.end >= data.today &&
        data.people.some((p) => p.id === d.recipient && !Number(p.viewer))
      extra += `<p>${!valid ? 'Аяқталды' : d.done ? 'Расталды' : 'Растауды күтіп тұр'}</p><div class="buttonrow">${valid && write && !d.done && d.recipient === user.id ? btn('accept', 'Қабылдау', id, 'primary') : ''}${write && (mine || [d.sender, d.recipient].includes(user.id)) ? btn('remove', valid ? 'Тоқтату' : 'Өшіру', id, 'quiet') : ''}</div>`
    }
    if (k === 'dependent') {
      const related = data.records
        .filter((x) => x.data.dependent === id && ['visit', 'duty'].includes(x.kind))
        .sort((a, b) => a.data.date.localeCompare(b.data.date))
      extra = `<div class="childPlan"><div class="qart ${d.age === '12–17' ? 'hills' : 'foal'}"></div><div><b>Жоспар · ${related.length}</b>${related.map((x) => `<p>${esc(x.data.date || '')} ${esc(x.data.clock || '')} · ${esc(x.data.title)} ${x.data.done ? '✓' : ''}</p>`).join('')}${write ? btn('childDuty', 'Іс қосу', id) + btn('childVisit', 'Қабылдау', id) : ''}${mine ? `<div class="seatControl">${d.childAt ? `<p>${esc(local(d.childAt))} · ${['😊 Жақсы', '😐 Орташа', '🙁 Нашар'][Number(d.childMood)]} · Ауырсыну ${esc(d.childPain)}/4</p>` : ''}${btn('seatIssue', 'Balazhan коды', id, 'primary')}${btn('seatRefresh', 'Жаңарту', id)}${btn('seatRevoke', 'Кіруді тоқтату', id, 'quiet')}</div>` : ''}<a href="/learn.html">Сабақтар →</a></div></div>`
    }
    if (k === 'help' && !d.done)
      extra += d.responder
        ? `<p>Жауапты · ${esc(d.responder)}</p>`
        : write
          ? btn('respond', 'Мен хабарласамын', id)
          : ''
    if (k === 'note')
      extra +=
        get('reply')
          .filter((x) => x.data.note === id)
          .map((x) => '<p>' + esc(x.author) + ' · ' + esc(x.data.title) + '</p>')
          .join('') + (d.seen ? '<small>Оқыды · ' + esc(d.seen.join(', ')) + '</small>' : '')
    if (k === 'drug') {
      const times = d.times.split(',').map((x) => x.trim()),
        count = times.length
      const left = Math.floor(+d.stock / (count * +d.amount)),
        history = get('dose').filter((x) => x.data.drug === id)
      const days = 1 + Math.floor((Date.parse(d.end || data.today) - Date.parse(d.date)) / 86400000)
      const elapsed = Math.max(
        0,
        Math.min(days, Math.floor((Date.parse(data.today) - Date.parse(d.date)) / 86400000)),
      )
      extra =
        '<p>Қор · ' +
        left +
        ' күнге жетеді' +
        (d.expiry && d.expiry < data.today ? ' · Мерзімі өтті' : '') +
        '</p><p>Қабылданды · ' +
        history.length +
        '　Өткен күндердегі бос белгі · ' +
        Math.max(0, elapsed * count - history.filter((x) => x.data.date < data.today).length) +
        '</p>' +
        (d.end
          ? '<progress max="' +
            Math.max(1, days * count) +
            '" value="' +
            history.length +
            '"></progress><p>Курс аяқталғанға дейін · ' +
            Math.max(0, Math.ceil((Date.parse(d.end) - Date.parse(data.today)) / 86400000)) +
            ' күн</p>'
          : '') +
        (write && left <= 5 && !get('buy').some((x) => x.data.title === d.title && !x.data.done)
          ? btn('buy', 'Тізімге қосу', id)
          : '')
    }
    return `<article class="entryRow" id="record-${esc(id)}" tabindex="-1"><small>${titles[k] || ''} · ${esc(r.author)} · ${local(r.changed)}</small><h3>${d.pin ? '★ ' : ''}${esc(d.avatar || '')} ${d.title && k!=='help' ? '<span'+fieldAttribute("title",d.title)+'>'+esc(d.title)+'</span>' : esc(d.title || d.feeling || d.person || titles[k])}${d.done ? ' · ✓ ' + esc(d.by) : ''}</h3>
 ${d.attachment?.startsWith('data:image/') ? '<img class="pack" src="' + esc(d.attachment) + '" alt="Сурет">' : ''}<div class="facts">${labels}</div>${extra}<div class="buttonrow">${d.private === 'yes' ? '<small>Жеке жазба</small>' : ''}${d.attachment || r.hasFile ? btn('preview', 'Алдын ала көру', id) + btn('download', 'Жүктеу', id) : ''}
 ${controls ? (k === 'visit' ? btn('questions', 'Сұрақтар мен баспа', id) : '') + (toggles[k] ? btn('toggle', d.done ? 'Қайтару' : toggles[k], id, 'primary') : '') + (k === 'note' ? btn('pin', d.pin ? 'Босату' : 'Бекіту', id) + btn('seen', 'Оқыдым', id) + btn('reply', 'Пікір', id) : '') + (k === 'metric' ? btn('repeat', 'Жаңа мән', id) : '') + btn('edit', 'Өзгерту', id, 'quiet') + btn('remove', 'Өшіру', id, 'quiet') : ''}</div></article>`
  }
  function pharmacy() {
    const rows = get('drug')
      .filter((r) => r.data.date <= data.today && (!r.data.end || r.data.end >= data.today))
      .flatMap((r) => [...new Set(r.data.times.split(',').map((x) => x.trim()))].map((t) => ({ r, t })))
      .sort((a, b) => a.t.localeCompare(b.t))
    const completed = rows.filter(({ r, t }) => by(r.id + '-' + data.today + '-' + t)).length
    return (
      `<div class="pharmacyLayout"><section class="dailyDoses"><div class="doseHeader"><div><h2>Бүгінгі қабылдау</h2><p>${rows.length ? completed + ' / ' + rows.length + ' белгіленді' : 'Кесте бос'}</p></div><div class="qart kit"></div></div>` +
      (rows
        .map(({ r, t }) => {
          const done = by(r.id + '-' + data.today + '-' + t)
          return (
            '<div class="row pillSlot"><b>' +
            t +
            '</b><div class="grow"><small>' +
            ['Таңертең', 'Күндіз', 'Кешке', 'Ұйқы алдында'][
              +t.slice(0, 2) < 12 ? 0 : +t.slice(0, 2) < 17 ? 1 : +t.slice(0, 2) < 21 ? 2 : 3
            ] +
            '</small><h3>' +
            esc(r.data.title) +
            ' · ' +
            esc(r.data.amount) +
            ' ' +
            '<span data-unit>' + esc(r.data.form) + '</span>' +
            '</h3></div>' +
            (done
              ? '✓ Белгіленді ' +
                (mine && done.data.amount ? btn('undoDose', 'Қайтару', done.id, 'quiet') : '')
              : mine
                ? btn('dose', 'Қабылдадым', r.id + '|' + t, 'primary')
                : 'Күтілуде') +
            '</div>'
          )
        })
        .join('') || '<p>Дәрі мен қабылдау уақытын қосыңыз.</p>') +
      `</section>
      <section class="inventory"><div class="shelf">${['drug', 'buy', 'dose'].map((k) => btn('shelf', { drug: 'Қор', buy: 'Сатып алу', dose: 'Тарих' }[k], k, shelf === k ? 'selected' : '')).join('')}</div>
      <h2>${titles[shelf]}</h2>${
        get(shelf)
          .map((r) => {
            const d = r.data
            if (shelf === 'drug') {
              const days = Math.floor(d.stock / (d.amount * d.times.split(',').length))
              return `<details class="drugDetail"><summary>${d.attachment ? '<img src="' + esc(d.attachment) + '" alt="">' : icon('pill')}<span>${esc(d.title)}<small>${esc(d.place || d.form)} · ${esc(d.times)}</small></span><span class="${days < 4 ? 'few' : ''}">${esc(d.stock)} ${esc(d.form)}<small>${days} күнге</small></span></summary>
          ${item(r)}</details>`
            }
            return shelf === 'dose'
              ? `<p class="doseHistory" tabindex="-1" id="record-${esc(r.id)}">${esc(d.date)} · ${esc(d.clock)}　${esc(d.title)} <small>✓ ${local(r.changed)}</small></p>`
              : item(r)
          })
          .join('') || empty
      }</section></div>`
    )
  }

  function combined() {
    return household.flatMap(({ model, owner }, index) =>
      who && who !== owner.id
        ? []
        : [
            ...model.calendar,
            ...doses(model.records, month),
            ...model.records
              .filter((r) => ['visit', 'duty', 'handoff'].includes(r.kind))
              .map((r) => ({ ...r.data, recordId: r.id, kind: r.kind })),
          ].map((x) => ({ ...x, owner, index })),
    )
  }
  function calendar() {
    const [y, m] = month.split('-').map(Number),
      n = new Date(Date.UTC(y, m, 0)).getUTCDate()
    if (!owners.some((o) => o.id === who)) who = ''
    const entries = combined()
    const monthNames = [
      'Қаңтар',
      'Ақпан',
      'Наурыз',
      'Сәуір',
      'Мамыр',
      'Маусым',
      'Шілде',
      'Тамыз',
      'Қыркүйек',
      'Қазан',
      'Қараша',
      'Желтоқсан',
    ]
    return box(
      monthNames[m - 1] + ' ' + y,
      '<label>Отбасы күнтізбесі<select id="calendar-owner"><option value="">Барлығы</option>' +
        owners
          .map(
            (o) =>
              '<option value="' +
              o.id +
              '" ' +
              (who === o.id ? 'selected' : '') +
              '>' +
              esc(o.name) +
              '</option>',
          )
          .join('') +
        '</select></label>' +
        '<div class="calendarLayout"><div><div class="monthNav">' +
        btn('prev', '←') +
        ' ' +
        btn('now', 'Бүгін') +
        ' ' +
        btn('next', '→') +
        btn('expand', expanded ? 'Апта' : 'Ай', '', 'expandMonth') +
        '</div>' +
        '<div class="months ' +
        (expanded ? 'expanded' : '') +
        '">' +
        ['Дс', 'Сс', 'Ср', 'Бс', 'Жм', 'Сб', 'Жс'].map((t) => '<b>' + t + '</b>').join('') +
        Array.from({ length: n }, (_, i) => {
          const d = month + '-' + String(i + 1).padStart(2, '0'),
            count = entries.filter((x) => x.date === d).length
          return (
            '<button data-do="date" data-id="' +
            d +
            '" ' +
            (i === 0 ? 'style="grid-column:' + (((new Date(d).getUTCDay() + 6) % 7) + 1) + '"' : '') +
            ' class="' +
            (data.today === d ? 'selected' : '') +
            '">' +
            (i + 1) +
            (count
              ? '<small aria-label="' +
                count +
                ' іс">•</small><span class="dayLabel">' +
                entries
                  .filter((x) => x.date === d)
                  .slice(0, 2)
                  .map((x) => esc((x.clock || '') + ' ' + x.owner.name))
                  .join('<br>') +
                '</span>'
              : '') +
            '</button>'
          )
        }).join('') +
        '</div></div><div id="dayinfo"></div></div>',
    )
  }
  const dated = (r) => r.data.date || local(r.changed).slice(0, 10)
  const start = (days) =>
    new Date(Date.parse(data.today) - (days - 1) * 86400000).toISOString().slice(0, 10)
  function stats() {
    const all = data.events.filter((e) => e.done || e.due <= new Date().toISOString())
    const list = all.filter((e) => e.day >= start(period)),
      old = all.filter((e) => e.day >= start(period * 2) && e.day < start(period))
    const manual = get('well')
      .filter(
        (r) =>
          r.data.date >= start(period) &&
          r.data.date <= data.today &&
          /^\d{1,3}\/\d{1,3}$/.test(r.data.pressure),
      )
      .map((r) => {
        const [reading, second_value] = r.data.pressure.split('/').map(Number)
        return {
          metric: 'pressure',
          manual: true,
          day: r.data.date,
          id: r.id,
          reading,
          second_value,
          due: new Date(
            Date.parse(r.data.date + 'T' + (r.data.clock || '12:00') + ':00+05:00') ||
              Date.parse(r.changed),
          ).toISOString(),
          clock: r.data.clock || '',
        }
      })
    const score = (l, from, to, title) => {
      const days = new Set(l.map((e) => e.day)).size,
        done = l.filter((e) => e.done).length
      const date = (d) => d.split('-').reverse().join('.')
      return `<div><b>${title}</b><small>${date(from)} – ${date(to)}</small>
        <strong>${l.length ? done + ' / ' + l.length : '—'}</strong>
        <span>${l.length ? 'іс орындалды' : 'Жоспарланған іс жоқ'}</span>
        <progress value="${done}" max="${l.length || 1}"></progress>
        <small>Жоспар бар күндер · ${days} / ${period}</small></div>`
    }
    const series = new Map()
    function append(title, date, value) {
      if (!series.has(title)) series.set(title, [])
      series.get(title).push([date, +value])
    }
    for (const e of list)
      if (e.reading != null && e.metric !== 'pressure') {
        append((e.metric === 'pressure' ? 'Жоғарғы қысым' : e.title) + ' · ' + e.unit, e.day, e.reading)
        if (e.second_value != null) append('Төменгі қысым · ' + e.unit, e.day, e.second_value)
      }
    for (const r of get('metric'))
      if (dated(r) >= start(period) && dated(r) <= data.today)
        append(r.data.title + ' · ' + r.data.unit, dated(r), r.data.value)
    return (
      btn('period', '7 күн', '7', period === 7 ? 'primary' : '') +
      ' ' +
      btn('period', '30 күн', '30', period === 30 ? 'primary' : '') +
      box(
        'Орындалған істер',
        '<div class="periodCompare">' +
          score(list, start(period), data.today, 'Соңғы ' + period + ' күн') +
          score(old, start(period * 2), start(period + 1), 'Алдыңғы ' + period + ' күн') +
          '</div>',
      ) +
      pressureGraph([...list, ...manual], esc, person.id) +
      [...series]
        .map(([name, v]) => {
          v.sort((a, b) => a[0].localeCompare(b[0]))
          const min = Math.min(...v.map((x) => x[1])),
            max = Math.max(...v.map((x) => x[1]))
          return box(
            esc(name),
            '<div class="bars" style="--count:' +
              v.length +
              '">' +
              v
                .map(
                  ([d, x]) =>
                    '<button data-do="reading" data-id="' +
                    esc(d + ' · ' + x) +
                    '" style="height:' +
                    (68 + (95 * (x - min)) / (max - min || 1)) +
                    'px"><b>' +
                    x +
                    '</b><small>' +
                    d.slice(5) +
                    '</small></button>',
                )
                .join('') +
              '</div><output aria-live="polite">' +
              (v.length > 7 ? 'Жылжытып, күнді таңдаңыз' : 'Күнді таңдаңыз') +
              '</output>',
          )
        })
        .join('')
    )
  }
  function summary() {
    return (
      '<div class="screen-only buttonrow">' +
      btn('period', '7 күн', '7', period === 7 ? 'primary' : '') +
      btn('period', '30 күн', '30', period === 30 ? 'primary' : '') +
      btn('print', 'Басып шығару / PDF', '', 'primary') +
      '</div><p>' +
      esc(person.name) +
      ' · Дәрігерге · ' +
      start(period) +
      ' — ' +
      data.today +
      '</p>' +
      ['passport', 'drug', 'symptom', 'well', 'metric', 'visit', 'note']
        .map((k) => [
          k,
          get(k).filter(
            (r) =>
              r.data.private !== 'yes' &&
              (['drug', 'passport'].includes(k) || (dated(r) >= start(period) && dated(r) <= data.today)),
          ),
        ])
        .concat([['measure', data.events.filter((e) => e.result && e.day >= start(period))]])
        .filter(([, l]) => l.length)
        .map(
          ([k, l]) =>
            '<section class="panel sheetpart"><label class="check screen-only"><input data-print-section="' +
            k +
            '" type="checkbox" ' +
            (excluded.has(k) ? '' : 'checked') +
            '> ' +
            (titles[k] || 'Өлшеулер') +
            ' · ' +
            l.length +
            ' жазба</label><div><h2>' +
            (titles[k] || 'Өлшеулер') +
            '</h2>' +
            `<table class="printRecords"><thead><tr><th>Күні</th><th>Жазба</th></tr></thead><tbody>${l
              .map((r) => {
                const detail = r.data
                  ? (fields[k] || [])
                      .slice(1)
                      .map((f) => f.split('|'))
                      .filter(
                        ([id]) => r.data[id] && !['date', 'attachment', 'avatar', 'clock'].includes(id),
                      )
                      .map(
                        ([id, title]) =>
                          `<span>${title.replace('*', '')} · <b${fieldAttribute(id,r.data[id])}>${esc(r.data[id])}</b></span>`,
                      )
                      .join('　')
                  : esc(r.title) + ' · <b>' + esc(r.result) + '</b>'
                return `<tr><td>${esc(r.data ? dated(r) : r.day)}<br>${esc(r.data ? r.data.clock || '' : local(r.measured_at || r.done || r.due).slice(-5))}</td><td>${detail}</td></tr>`
              })
              .join('')}</tbody></table></div></section>`,
        )
        .join('')
    )
  }
  function feed() {
    const read = +(localStorage.getItem('read-' + user.id + person.id) || 0)
    const rows = [
      ...data.records.map((r) => ({
        date: r.changed,
        label: (titles[r.kind] || 'Пікір') + ' · ' + (r.data.title || r.data.person || r.author),
        target: Object.keys(sections).find((k) => sections[k].includes(r.kind)) || 'family',
      })),
      ...data.events
        .filter((e) => e.done || e.deadline < new Date().toISOString())
        .map((e) => ({
          date: e.done || e.deadline,
          label: (e.done ? '✓ ' : 'Белгі жоқ · ') + e.title,
          target: 'calendar',
        })),
    ].sort((a, b) => b.date.localeCompare(a.date))
    return (
      btn('read', 'Барлығын оқылды деп белгілеу') +
      '<div class="choices">' +
      ['Барлығы', 'Отбасы', 'Денсаулық', 'Күнтізбе', 'Оқылмаған']
        .map((x, i) => btn('filter', x, ['all', 'family', 'health', 'calendar', 'new'][i]))
        .join('') +
      box(
        'Оқиғалар',
        rows
          .map(
            (r) =>
              '<div class="row" data-feed="' +
              r.target +
              '" data-new="' +
              (Date.parse(r.date) > read) +
              '"><small>' +
              local(r.date) +
              '</small>' +
              link(r.target, (Date.parse(r.date) > read ? '● ' : '') + r.label) +
              '</div>',
          )
          .join('') || empty,
      )
    )
  }
  function draw() {
    const pref = get('profile')[0]?.data
    const more = sections[tab] || []
    let content =
      tab === 'profile'
        ? `<section class="profileSummary"><div class="profileBadge">${esc(pref?.avatar || person.name.slice(0, 1))}</div><div><h2>${esc(person.name)}</h2><p>${esc(pref?.goal || 'Күн тәртібін жоспарлау')}</p><small>Кіргенде ашылады · ${esc(pref?.first || 'Бүгін')}</small></div></section>
      ${
        mine
          ? `<section class="panel profileActions"><h2>Жеке баптаулар</h2>
        <button data-do="easy">Аа · Мәтін өлшемін өзгерту</button>
        ${link('news', 'Еске салулар →')} <a href="/family">Отбасыға рұқсат беру →</a>
        ${link('health', 'Денсаулық паспорты →')}
        <p>${pref ? 'Профильді өзгертіп, кіру кезінде ашылатын бөлімді таңдаңыз.' : 'Қалаңызды, мақсатыңызды және алғашқы бөлімді жеке профильде таңдаңыз.'}</p>
      </section>`
          : ''
      }`
        : tab === 'board'
          ? '<div id="board"></div>'
          : tab === 'health'
            ? journal(data.records, item, esc, add)
            : tab === 'guide'
              ? guide(person.id, esc)
              : tab === 'news'
                ? feed()
                : tab === 'calendar'
                  ? calendar()
                  : tab === 'stats'
                    ? stats()
                    : tab === 'summary'
                      ? summary()
                      : tab === 'search'
                        ? '<label>Барлық бөлімнен іздеу<input id="query" type="search" placeholder="Атау, күн, адам немесе құжат"></label><div id="matches"></div>'
                        : tab === 'pharmacy'
                          ? pharmacy()
                          : ''
    const actionBar = more
      .filter((k) => k !== 'dose' && (!['passport', 'profile'].includes(k) || !get(k).length))
      .map((k) => add(k))
      .join('')
    const cards = (['health', 'pharmacy'].includes(tab) ? [] : more)
      .map((k) => {
        const list = get(k).sort((a, b) => Number(!!b.data.pin) - Number(!!a.data.pin))
        return list.length ? box(titles[k], list.map(item).join('')) : ''
      })
      .join('')
    const familyLinks =
      tab === 'family'
        ? `<nav class="tabs"><a class="active" href="${location.pathname}?page=family&owner=${person.id}">Істер</a><a href="/family?owner=${person.id}">Қолжетімділік</a>${link('news')}</nav>`
        : ''
    const body = `${tab === 'board' ? '' : '<h1>' + pages[tab] + '</h1>'}${familyLinks}${tab === 'family' ? '<div class="care-intro"><div class="qart kin"></div><div><h2>Бірге жоспарлаңыз</h2><p>Істі жақыныңызға тапсырыңыз немесе өзіңізге көмек сұраңыз.</p><a href="/family?owner=' + person.id + '">Жақыныңызды шақыру және рұқсаттар →</a></div></div>' : ''}${tab === 'health' ? '<div class="patientLinks">' + btn('card', 'Пациент картасы') + ' ' + link('summary', 'Есеп / PDF') + '</div>' : ''}${write ? '' : '<p>Тек көруге рұқсат берілген</p>'}<div role="status">${esc(msg)}</div><div class="buttonrow">${actionBar}</div>${content}${cards || (!content ? empty : '')}`
    root.innerHTML = frame({ user, person, family, tab, esc, body, hub: true })
    root.querySelector('.qdesk').dataset.page = tab
    root.querySelectorAll('[data-kind]').forEach(
      (b) =>
        (b.onclick = () => {
          selectedKind = b.dataset.kind
          remember('kind', selectedKind)
          root
            .querySelectorAll('[data-record]')
            .forEach((r) => (r.hidden = !!b.dataset.kind && b.dataset.kind !== r.dataset.record))
          root.querySelectorAll('[data-kind]').forEach((x) => x.classList.toggle('selected', x === b))
        }),
    )
    if (tab === 'health' && ['well', 'symptom'].includes(selectedKind) && !params.has('record'))
      root.querySelector('[data-kind="' + selectedKind + '"]').onclick()
    if (['health', 'calendar', 'archive', 'guide'].includes(tab)) {
      const art = document.createElement('div')
      art.className =
        'qart pageArt ' +
        { health: 'booklet', calendar: 'walk', archive: 'booklet', guide: 'booklet', profile: 'kin' }[tab]
      root.querySelector('.qdesk h1').before(art)
    }
    if (tab === 'board') board(root.querySelector('#board'), user.role, api, esc)
    if (tab === 'news' && mine) root.querySelector('.qdesk h1').after(reminders(data, person, esc))
    startNotices(api, user, person, data)
    if (tab === 'health' && params.has('card') && !msg) root.querySelector('[data-do=card]').click()
    if (tab === 'guide')
      bindGuide(
        root,
        person.id,
        (question) => {
          const visits = get('visit')
            .filter((x) => !x.data.done && x.data.date >= data.today)
            .sort((a, b) => a.data.date.localeCompare(b.data.date))
          const create = () => form('visit', null, { questions: question })
          if (!visits.length) return create()
          const choose = document.createElement('dialog')
          choose.className = 'visitChoose'
          choose.innerHTML = `<h2>Сұрақты қай қабылдауға қосамыз?</h2><p>${esc(question)}</p>${visits.map((x, i) => `<button data-pick="${i}">${esc(x.data.date)} · ${esc(x.data.clock)} · ${esc(x.data.title)}${x.data.dependent ? ' · ' + esc(by(x.data.dependent)?.data.title || '') : ''}</button>`).join('')}<button class="primary" data-new>Жаңа қабылдау</button><button data-dismiss>Жабу</button>`
          choose.onclick = (e) => {
            if (!e.target.matches('button')) return
            choose.close()
            if (e.target.hasAttribute('data-new')) return create()
            const r = visits[e.target.dataset.pick]
            if (!r) return
            const lines = new Set((r.data.questions || '').split('\n').filter(Boolean))
            lines.add(question)
            questions(
              { ...r, data: { ...r.data, questions: [...lines].join('\n') } },
              esc,
              (values) => post({ id: r.id, kind: 'visit', data: values }),
              data.records,
              person.id,
            )
          }
          choose.onclose = () => choose.remove()
          document.body.append(choose)
          choose.showModal()
        },
        write,
      )
    if (tab === 'search') {
      const field = root.querySelector('#query')
      field.value = params.get('q') || ''
      search(field.value)
      field.focus()
    }
    if (params.get('record')) {
      const record = document.getElementById('record-' + params.get('record'))
      if (record) {
        for (let ancestor = record.parentElement; ancestor; ancestor = ancestor.parentElement)
          if (ancestor.tagName === 'DETAILS') ancestor.open = true
        record.focus()
      }
    }
    if (tab === 'calendar')
      showDay(
        dateChoice.startsWith(month) && /^\d{4}-\d{2}-\d{2}$/.test(dateChoice)
          ? dateChoice
          : month === data.today.slice(0, 7)
            ? data.today
            : month + '-01',
      )
    document.documentElement.classList.toggle('large', localStorage.getItem('qamqor-text') === 'large')
  }
  function showDay(date) {
    dateChoice = date
    remember('date', date)
    const monday = Date.parse(date) - ((new Date(date).getUTCDay() + 6) % 7) * 86400000
    root.querySelectorAll('.months button').forEach((b) => {
      const day = Date.parse(b.dataset.id)
      b.classList.toggle('otherWeek', day < monday || day >= monday + 604800000)
      if (!expanded && matchMedia('(max-width:650px)').matches)
        b.style.gridColumn = ((new Date(day).getUTCDay() + 6) % 7) + 1
    })
    const list = combined()
      .filter((r) => r.date === date)
      .sort((a, b) => (a.clock || '').localeCompare(b.clock || ''))
    root
      .querySelectorAll('.months button')
      .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.id === date)))
    document.getElementById('dayinfo').innerHTML =
      '<h3>' +
      date +
      '</h3>' +
      list
        .map(
          (r) =>
            '<p class="personDay tone' +
            (r.index % 4) +
            '">' +
            esc(r.owner.name) +
            ' · ' +
            esc(r.clock || '') +
            ' ' +
            esc(r.title || r.person) +
            (r.kind === 'visit' && r.recordId
              ? (r.address ? '<br>' + esc(r.address) : '') +
                (r.owner.id === person.id && write
                  ? btn('questions', 'Сұрақтар', r.recordId, 'quiet') +
                    btn('edit', 'Өзгерту', r.recordId, 'quiet')
                  : '')
              : '') +
            (r.drug
              ? r.marked
                ? ' · ✓'
                : mine && r.owner.id === user.id && date === data.today
                  ? btn('dose', 'Қабылдадым', r.drug + '|' + r.clock)
                  : ' · Дәрі'
              : '') +
            '</p>',
        )
        .join('') +
      (write ? btn('appointment', '＋ Қабылдау', date) : '')
  }
  function search(q) {
    const field = root.querySelector('#matches')
    const term = q.trim().toLowerCase()
    if (term !== lastQuery) {
      resultCount = 20
      lastQuery = term
    }
    const query = new URL(location.href)
    if (term) query.searchParams.set('q', q)
    else query.searchParams.delete('q')
    history.replaceState(null, '', query)
    const grouped = new Map(),
      matches = (s) => String(s).toLowerCase().includes(term) || russian(s).toLowerCase().includes(term)
    const addHit = (name, url, label, date) => {
      if (!grouped.has(name)) grouped.set(name, [])
      grouped
        .get(name)
        .push(
          `<a class="resultLine" href="${url}"><span>${esc(label)}</span><small>${esc(date)}</small></a>`,
        )
    }
    for (const { owner: o, model: m } of household) {
      if (matches(o.name)) addHit('Күнделіктер', '/today?owner=' + o.id, o.name, 'Бүгін')
      for (const r of m.records) {
        const p = Object.keys(sections).find((k) => sections[k].includes(r.kind))
        if (
          !p ||
          !matches(
            [
              o.name,
              titles[r.kind],
              ...Object.entries(r.data)
                .filter(([k]) => k !== 'attachment')
                .map(([, v]) => v),
            ].join(' '),
          )
        )
          continue
        addHit(
          pages[p],
          '/space?owner=' + o.id + '&page=' + p + '&record=' + encodeURIComponent(r.id),
          o.name + ' · ' + (r.data.title || r.data.feeling || titles[r.kind]),
          dated(r),
        )
      }
      for (const e of m.events)
        if (matches([o.name, e.title, e.day, e.result].join(' ')))
          addHit(
            'Күтім тарихы',
            '/history?owner=' + o.id + '&day=' + e.day + '&event=' + encodeURIComponent(e.id),
            o.name + ' · ' + e.title + ' ' + (e.result || ''),
            e.day,
          )
    }
    field.innerHTML =
      [...grouped]
        .map(
          ([name, rows]) =>
            `<h2>${name} · ${rows.length}</h2>${rows.slice(0, resultCount).join('')}${rows.length > resultCount ? btn('more', 'Тағы көрсету') : ''}`,
        )
        .join('') || '<p>Сәйкес жазба табылмады.</p>'
    field.innerHTML += `<a href="/history?owner=${person.id}">60 күннен бұрынғы жазбаны күнімен іздеу →</a>`
  }
  async function load() {
    if (!month && /^\d{4}-\d{2}-\d{2}$/.test(dateChoice)) month = dateChoice.slice(0, 7)
    data = await api(url())
    month = month || data.today.slice(0, 7)
    if (['calendar', 'search'].includes(tab))
      household = await Promise.all(
        owners.map(async (o) => ({
          owner: o,
          model:
            o.id === person.id ? data : await api('services?compact=1&owner=' + o.id + '&month=' + month),
        })),
      )
    if (!Object.hasOwn(pages, tab))
      tab = Object.keys(pages).find((k) => pages[k] === get('profile')[0]?.data.first) || 'home'
    if (params.has('record') && tab === 'pharmacy') shelf = by(params.get('record'))?.kind || 'drug'
    if (!params.has('page') && tab !== 'home') history.replaceState(null, '', '/space?page=' + tab)
    if (tab === 'home') {
      location.replace('/today?owner=' + person.id)
      return
    }
    draw()
  }
  async function post(b) {
    await api(url(), 'POST', b)
    msg = 'Сақталды'
    await load()
  }
  root.oninput = (e) => {
    if (e.target.id === 'query') search(e.target.value)
  }
  root.onchange = (e) => {
    if (e.target.dataset.printSection) {
      const k = e.target.dataset.printSection
      if (e.target.checked) excluded.delete(k)
      else excluded.add(k)
    }
    if (e.target.id === 'calendar-owner') {
      who = e.target.value
      sessionStorage.setItem('calendar-' + user.id + '-' + person.id, who)
      remember('who', who)
      draw()
    }
    if (e.target.id === 'switch') location.assign('/space?page=' + tab + '&owner=' + e.target.value)
  }
  root.onclick = async (e) => {
    const el = e.target.closest('[data-do]')
    if (!el || pending) return
    const { do: a, id } = el.dataset,
      r = by(id)
    pending = true
    try {
      if (a === 'seatRefresh') {
        await load()
        return
      }
      if (mine && r?.kind === 'dependent' && ['seatIssue', 'seatRevoke'].includes(a)) {
        const issue = a === 'seatIssue'
        if (
          !(await ask(
            issue
              ? 'Бала бүгінгі тапсырмаларының атауын көреді. Жаңа код бұрынғы кіруді тоқтатады.'
              : 'Бала сеансын аяқтау керек пе?',
            issue ? 'Код алу' : 'Тоқтату',
          ))
        )
          return
        const result = await api('family-seat', 'POST', { action: issue ? 'issue' : 'revoke', child: id })
        const d = document.createElement('dialog')
        d.className = 'seatDialog'
        d.innerHTML = `<h2>${esc(r.data.title)} · Balazhan</h2>${issue ? `<p>Бір рет қолданылатын код · 10 минут</p><strong>${esc(result.code)}</strong><p>Осы құрылғыда жеке браузер терезесін ашып, төмендегі мекенжайға кіріңіз.</p><code>${location.origin}/group</code><p>Кодты енгізіңіз. Сеанс бір сағатқа дейін немесе 5 минут әрекетсіздіктен соң аяқталады.</p>` : '<p>Кіру тоқтатылды.</p>'}<button class="primary">Жабу</button>`
        document.body.append(d)
        d.querySelector('button').onclick = () => d.close()
        d.onclose = () => d.remove()
        d.showModal()
        return
      }
      if (a === 'more') {
        resultCount += 20
        search(root.querySelector('#query').value)
        return
      }
      if (a === 'shelf') {
        shelf = id
        remember('shelf', id)
        draw()
        return
      }
      if (a === 'card')
        careCard(
          person,
          data.records.filter(
            (r) =>
              r.kind !== 'drug' || (r.data.date <= data.today && (!r.data.end || r.data.end >= data.today)),
          ),
          esc,
        )
      if (a === 'questions' && write)
        questions(r, esc, (values) => post({ id, kind: 'visit', data: values }), data.records, person.id)
      if (a === 'undoDose' && mine && (await ask('Белгіні алып, қорды қалпына келтіресіз бе?', 'Қайтару')))
        await post({ id, undoDose: true })
      if (a === 'logout') {
        await api('logout', 'POST')
        location.assign('/')
        return
      }
      if (a === 'childDuty' || a === 'childVisit')
        form(a === 'childDuty' ? 'duty' : 'visit', null, { dependent: id })
      if (a === 'respond') await post({ id, toggle: 'respond' })
      if (a === 'substitute')
        form('handoff', null, {
          task: id,
          date: data.today,
          end: r.data.date >= data.today ? r.data.date : data.today,
        })
      if (a === 'accept') await post({ id, toggle: 'accept' })
      if (a === 'add') form(id)
      if (a === 'appointment') form('visit', null, { date: id })
      if (a === 'edit') form(r.kind, r)
      if (a === 'reply') form('reply', null, { note: id })
      if (a === 'repeat') form('metric', null, { ...r.data, value: '', date: data.today })
      if (a === 'buy') form('buy', null, { title: r.data.title })
      if (a === 'remove' && (await ask('Жазба өшіріледі', 'Өшіру'))) await post({ id, remove: true })
      if (['pin', 'toggle', 'seen'].includes(a)) await post({ id, toggle: a })
      if (
        a === 'dose' &&
        (await ask(
          id.split('|')[1] + ' · Қабылдағаныңызды растаңыз. Қалдық автоматты түрде азаяды.',
          'Белгілеу',
        ))
      ) {
        const [drug, clock] = id.split('|')
        await post({ kind: 'dose', data: { drug, clock } })
      }
      if (['preview', 'download'].includes(a) && !r.data.attachment) {
        const file = await api(url() + '&file=' + encodeURIComponent(id))
        r.data.attachment = file.attachment
      }
      if (a === 'preview') previewFile(r, esc)
      if (a === 'download') {
        const x = document.createElement('a')
        x.download = r.data.title + '.' + r.data.attachment.split('/')[1].split(';')[0]
        x.href = r.data.attachment
        x.click()
      }
      if (a === 'easy') {
        localStorage.setItem(
          'qamqor-text',
          document.documentElement.classList.toggle('large') ? 'large' : 'normal',
        )
      }
      if (a === 'date') {
        showDay(id)
        if (matchMedia('(max-width:650px)').matches)
          document.getElementById('dayinfo').scrollIntoView({ block: 'nearest' })
      }
      if (a === 'reading') {
        el.parentElement.nextElementSibling.textContent = id
        for (const button of el.parentElement.children)
          button.setAttribute('aria-pressed', String(button === el))
      }
      if (a === 'print') {
        if (tab === 'summary' && !root.querySelector('[data-print-section]:checked')) {
          root.querySelector('[role=status]').textContent = 'Кемінде бір бөлім таңдаңыз'
          return
        }
        window.print()
      }
      if (a === 'period') {
        period = +id
        remember('period', id)
        draw()
      }
      if (a === 'read') {
        localStorage.setItem('read-' + user.id + person.id, Date.now())
        draw()
      }
      if (a === 'filter')
        root
          .querySelectorAll('[data-feed]')
          .forEach(
            (x) =>
              (x.hidden = !(
                id === 'all' ||
                x.dataset.feed === id ||
                (id === 'new' && x.dataset.new === 'true')
              )),
          )
      if (a === 'expand') {
        expanded = !expanded
        remember('monthView', expanded ? '1' : '')
        draw()
      }
      if (['prev', 'now', 'next'].includes(a)) {
        if (!expanded && matchMedia('(max-width:650px)').matches && a !== 'now') {
          const shift = a === 'next' ? 1 : -1
          let next = new Date(Date.parse(dateChoice) + shift * 7 * 86400000).toISOString().slice(0, 10)
          if (next.slice(0, 7) !== month) {
            const first = new Date(month + '-01')
            first.setUTCMonth(first.getUTCMonth() + (shift > 0 ? 1 : 0))
            next = new Date(+first - (shift > 0 ? 0 : 86400000)).toISOString().slice(0, 10)
          }
          dateChoice = next
          month = next.slice(0, 7)
          await load()
          return
        }
        dateChoice = ''
        const d = new Date(month + '-01')
        d.setUTCMonth(d.getUTCMonth() + (a === 'next' ? 1 : -1))
        month = a === 'now' ? data.today.slice(0, 7) : d.toISOString().slice(0, 7)
        await load()
      }
      if (a === 'quick') {
        e.preventDefault()
        if (!write) {
          root.querySelector('[role=status]').textContent = 'Тек көруге рұқсат берілген'
          return
        }
        const d = document.createElement('dialog')
        d.innerHTML =
          '<h2>Жылдам қосу</h2><div class="choices">' +
          ['well', 'metric', 'drug', 'visit', 'duty', 'note', 'help'].map((k) => add(k)).join('') +
          '</div><button>Жабу</button>'
        d.onclick = (e) => {
          if (e.target.closest('button')) {
            d.close()
            const k = e.target.dataset.id
            if (k) form(k)
          }
        }
        d.onclose = () => d.remove()
        document.body.append(d)
        d.showModal()
      }
    } catch (err) {
      root.querySelector('[role=status]').textContent = err.message
      window.scrollTo(0, 0)
    } finally {
      pending = false
    }
  }
  if (tab === 'home') {
    location.replace('/today?owner=' + person.id)
    return
  }
  if (params.get('owner') && person.id !== params.get('owner')) {
    location.replace('/today?owner=' + user.id)
    return
  }
  await load()
  let checking = false
  async function checkAccess() {
    if (document.hidden || checking || !root.isConnected) return
    checking = true
    try {
      const me = await api('me')
      if (me.user?.id !== user.id) {
        root.replaceChildren()
        location.replace('/')
        return
      }
      if (!mine || family.owners.length) {
        const f = await api('family')
        const changed = family.owners.some(
          (o) => !f.owners.some((v) => v.id === o.id && !!v.viewer === !!o.viewer),
        )
        if (changed) {
          document.querySelectorAll('dialog').forEach((d) => d.close())
          root.replaceChildren()
          location.replace('/today')
        }
      }
    } catch {
    } finally {
      checking = false
    }
  }
  document.addEventListener('visibilitychange', checkAccess)
  const timer = setInterval(checkAccess, 15000)
  window.addEventListener('pagehide', () => clearInterval(timer))
  if (params.get('quick')) root.querySelector('[data-do=quick]').click()
  if (kind && write && Object.hasOwn(fields, kind)) form(kind)
}
