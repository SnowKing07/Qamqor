import {localize} from './locale.js'
import { ask } from './portal.js'
const kinds = {
  wish: 'Арман тақтасы',
  story: 'Шығармалар көрмесі',
  letter: 'Достық хаттары',
  post: 'Өзара қолдау',
}
const state = {
  draft: 'Жеке нұсқа · тек өзің көресің',
  parent: 'Ата-ананың рұқсаты қажет',
  review: 'Модератор тексеруде',
  live: 'Жарияланды',
  offered: 'Көмек ұсынылды',
  accepted: 'Үйлестіруші қабылдады',
  fulfilled: 'Арман орындалды',
  returned: 'Түзету қажет',
  withdrawn: 'Алынды',
  flagged: 'Шағым тексерілуде',
}
const theme = {
  books: 'Кітап',
  art: 'Шығармашылық',
  sport: 'Спорт',
  heart: 'Жүрек саулығы',
  diabetes: 'Диабет',
  care: 'Күтім',
  spring: 'Байқау · Менің көктемім',
  letter: 'Досыма хат',
}
const choices = {
  wish: ['books', 'art', 'sport'],
  story: ['art', 'spring'],
  letter: ['letter'],
  post: ['heart', 'diabetes', 'care'],
}
export async function board(node, role, api, esc) {
  const child = ['ali', 'nur'].includes(role),
    parent = role === 'dana',
    mod = role === 'madina'
  const tabs = child
    ? ['wish', 'story', 'letter']
    : mod || parent
      ? ['wish', 'story', 'letter', 'post']
      : ['wish', 'post']
  let tab = tabs[0],
    data,
    editing = null,
    topic = '',
    busy = false
  const button = (action, title, id = '') =>
    `<button type="button" data-board="${action}" data-key="${esc(id)}">${title}</button>`
  const load = async () => {
    data = await api('community')
    draw()
  }
  function draw() {
    const own = child || (!mod && tab === 'post')
    const rows = data.entries
      .filter((x) => x.kind === tab && (!topic || x.theme === topic))
      .sort((a, b) => Number(b.state === 'draft') - Number(a.state === 'draft'))
    const letter = tab === 'letter'
    node.innerHTML = `<h1>${mod ? 'Модерация' : parent ? 'Рұқсаттар мен қауымдастық' : 'Бірге'}</h1>
 <div class="choices">${tabs.map((k) => button('tab', kinds[k], k)).join('')}${button('refresh', 'Жаңарту')}</div>
 <div class="board"><section><h2>${kinds[tab]}</h2>
 <p>${{ wish: 'Оқу үлгісі. Көмек тек үйлестіруші арқылы ұсынылады. Ақша немесе сыйлық жіберілмейді.', story: 'Өз әңгімеңді жаз. Көрмеге қатысу ерікті. Ашық дауыс беру жоқ.', letter: 'Тек келісілген екі оқу профилі. Хатты ата-ана мен модератор тексерген соң ғана досың оқиды.', post: 'Күнделікті тәжірибеңізбен бөлісіңіз. Ем тағайындауға, жарнамаға және ақша жинауға болмайды.' }[tab]}</p>
 ${letter && data.blocked ? '<strong>Хат алмасу тоқтатылды.</strong>' : letter && !mod ? button('block', 'Хат алмасуды тоқтату') : ''}
 ${tab === 'post' ? `<label>Тақырып<select id="boardTopic"><option value="">Барлығы</option>${choices.post.map((k) => `<option value="${k}" ${topic === k ? 'selected' : ''}>${theme[k]}</option>`).join('')}</select></label>` : ''}
 ${
   rows
     .map(
       (
         r,
       ) => `<article><small>${theme[r.theme]} · ${r.alias} · ${r.changed.slice(0, 10)}</small>${r.image ? `<img loading="lazy" class="boardArt" translate="no" alt="${esc(r.text)}" src="${esc(r.image)}">` : ''}<p translate="no">${esc(r.text)}</p><b>${letter && r.state === 'live' ? 'Жеткізілді' : state[r.state]}</b>
 ${r.reason ? '<p translate="no">' + esc(r.reason) + '</p>' : ''}<div class="buttonrow">
 ${parent && r.state === 'parent' ? button('permit', 'Рұқсат беру', r.id) : ''}
 ${mod && r.state === 'review' ? button('publish', 'Мақұлдау', r.id) : ''}
 ${mod && ['review', 'flagged', 'live'].includes(r.state) ? button('reject', 'Себебін жазып қайтару', r.id) : ''}
 ${r.own && r.state !== 'withdrawn' && !(letter && data.blocked) ? button('edit', 'Өзгерту', r.id) : ''}
 ${(r.own || (parent && r.kind !== 'post')) && r.state === 'draft' ? button('discard', 'Өшіру', r.id) : r.state !== 'withdrawn' && (r.own || (parent && r.kind !== 'post')) ? button('withdraw', tab === 'story' ? 'Жеке нұсқаға қайтару' : 'Кері алу', r.id) : ''}
 ${!r.own && ['live', 'offered', 'accepted', 'fulfilled'].includes(r.state) ? button('flag', 'Шағым', r.id) : ''}
 ${role === 'erasyl' && r.kind === 'wish' && r.state === 'live' ? button('offer', 'Көмек ұсыну', r.id) : ''}
 ${mod && r.state === 'offered' ? button('accept', 'Ұсынысты қабылдау', r.id) : ''}
 ${mod && r.state === 'accepted' ? button('fulfil', 'Орындалды', r.id) : ''}
 </div></article>`,
     )
     .join('') || '<p>Әзірге жазба жоқ.</p>'
 }</section>
 <aside><div class="qart ${child ? 'foal' : 'kin'}"></div>${mod ? '<h3>Тексеру тәртібі</h3><p>Жеке деректерді, мекеме атауын, диагнозды, мекенжайды, емдеу кеңесін, жарнаманы немесе қорлауды байқасаңыз, мәтінді түзетуге қайтарыңыз.</p>' : ''}
 ${
   own && !(letter && data.blocked)
     ? `<form><h3>${editing ? 'Түзету' : 'Жаңа жазба'}</h3><label>Тақырып<select name="theme">${choices[tab].map((k) => `<option value="${k}" ${editing?.theme === k ? 'selected' : ''}>${theme[k]}</option>`).join('')}</select></label>
 ${
   child && ['story', 'wish'].includes(tab)
     ? `<details class="artPicker" ${editing?.drawing ? 'open' : ''}><summary>Шеберханадан сурет қосу</summary>
 <p>Тек өз жұмысыңды таңда. Аты-жөнің мен байланыс деректерің көрінбесін.</p>
 ${data.drawings?.length ? `<label><input type="radio" name="drawing" value="" ${!editing?.drawing ? 'checked' : ''}> Суретсіз</label><div>${data.drawings.map((a, i) => `<label><input type="radio" name="drawing" value="${esc(a.id)}" ${editing?.drawing === a.id ? 'checked' : ''}><img loading="lazy" src="${esc(a.image)}" alt="Сурет ${i + 1}"></label>`).join('')}</div>` : '<p>«Менің әлемім» бөлімінде сурет салып, сақта.</p>'}</details>`
     : ''
 }
 <label>${tab === 'story' ? 'Әңгіме немесе сурет атауы' : 'Мәтін'}<textarea required maxlength="400" name="text" placeholder="Аты-жөн, телефон, мекенжай және диагноз жазбаңыз">${esc(editing?.text || '')}</textarea></label>
 ${child && (!editing || editing.state === 'draft') ? '<button class="privateDraft" type="button" data-board="draft">Тек өзіме сақтау</button><p>Жеке нұсқаны кейін өзгертіп, тексеруге жібере аласың.</p>' : ''}
 <label class="check"><input required type="checkbox" name="consent">Тексеруге және мақұлданған соң ${letter ? 'досыма жіберуге' : 'көрсетуге'} келісемін</label>
 <button class="primary">Тексеруге жіберу</button></form>`
     : ''
 }</aside></div><p role="alert"></p>`
    node.querySelector('[data-key="' + tab + '"]').classList.add('selected')
    if (child && ['wish', 'story'].includes(tab)) node.querySelector('.board').classList.add('composeFirst')
    const filter = node.querySelector('#boardTopic')
    if (filter)
      filter.onchange = () => {
        topic = filter.value
        draw()
      }
  }
  async function act(body) {
    if (busy) return
    busy = true
    try {
      if (body.action === 'reject') {
        body.reason = prompt(localize('Түзету себебі'))
        if (!body.reason) return
      }
      if (
        ['discard', 'withdraw', 'flag', 'block', 'publish', 'permit'].includes(body.action) &&
        !(await ask('Әрекетті растайсыз ба?', 'Растау'))
      )
        return
      await api('community', 'POST', body)
      editing = null
      await load()
    } catch (e) {
      node.querySelector('[role=alert]').textContent = e.message
    } finally {
      busy = false
    }
  }
  node.onsubmit = (e) => {
    e.preventDefault()
    e.stopPropagation()
    act({
      action: 'submit',
      kind: tab,
      ...Object.fromEntries(new FormData(e.target)),
      consent: e.target.consent.checked,
      id: editing?.id,
    })
  }
  node.onclick = (e) => {
    const btn = e.target.closest('[data-board]')
    if (!btn) return
    const { board: action, key: id } = btn.dataset
    if (action === 'tab') {
      tab = id
      editing = null
      topic = ''
      draw()
    } else if (action === 'draft') {
      const form = btn.form
      if (!form.elements.text.reportValidity()) return
      act({
        action,
        kind: tab,
        theme: form.elements.theme.value,
        text: form.elements.text.value,
        drawing: form.elements.drawing?.value,
        id: editing?.id,
      })
    } else if (action === 'edit') {
      editing = data.entries.find((r) => r.id === id)
      draw()
      node.querySelector('textarea').focus()
    } else if (action === 'refresh') load()
    else act({ action, id })
  }
  try {
    await load()
  } catch (e) {
    node.textContent = e.message
  }
}
