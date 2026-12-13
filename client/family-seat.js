import { scale, speak, classroom } from './learning.js'
export async function familyEntry(root, api, esc, code) {
  let model = await api('family-seat', 'POST', { action: 'join', code })
  const token = model.token
  const send = (action, fields = {}) => api('family-seat', 'POST', { action, code, token, ...fields })
  let mood = -1,
    pain = -1,
    busy = false,
    idle,
    closed = false
  const teen = model.age === '12–17'
  const exit = () => {
    if (closed) return
    closed = true
    clearInterval(timer)
    clearTimeout(idle)
    window.speechSynthesis?.cancel()
    root.replaceChildren()
    navigator.sendBeacon(
      '/api/v1/family-seat',
      new Blob([JSON.stringify({ code, token, action: 'exit' })], { type: 'application/json' }),
    )
    location.replace('/group')
  }
  const active = () => {
    clearTimeout(idle)
    idle = setTimeout(exit, 300000)
  }
  root.addEventListener('pointerdown', active)
  root.addEventListener('keydown', active)
  active()
  const tasks = () =>
    model.tasks
      .map(
        (x) =>
          `<div class="row"><b class="grow">${esc(x.title)}</b>${x.done ? '<strong>✓ Орындалды</strong>' : `<button class="primary" data-finish="${esc(x.id)}">Орындадым</button>`}</div>`,
      )
      .join('') || '<p>Бүгін тапсырма жоқ. Сабақ немесе ертегі таңдауға болады.</p>'
  root.innerHTML = `<main class="bal group familySeat ${teen ? 'teen' : 'junior'}"><header><b>Balazhan</b><span class="langSlot"></span><button id="seatExit">Шығу</button></header>
 <section class="welcome"><div>${teen ? '' : '<div class="qart foal"></div>'}<h1>Сәлем, ${esc(model.name)}!</h1><button id="speakDay">Дауыстап оқу</button></div></section>
 <section class="panel"><h2>Бүгінгі істерім</h2><div id="seatTasks">${tasks()}</div></section>
 <section class="panel"><h2>Көңіл күйім</h2><div class="choices">${['😊 Жақсы', '😐 Орташа', '🙁 Нашар'].map((v, i) => `<button data-feel="${i}" aria-pressed="false">${v}</button>`).join('')}</div>
 <h2>Ауырып тұр ма?</h2>${scale(-1, 'data-level')}
 <button id="seatSend" class="primary" disabled>Ата-анама көрсету</button><p role="status">Көңіл күйің мен ауырсыну деңгейін таңда.</p></section>
 <section id="school"></section></main>`
  classroom(root.querySelector('#school'), '', undefined, teen)
  const status = root.querySelector('[role=status]')
  const sync = async (action = 'read', args = {}) => {
    if (busy || closed) return
    busy = true
    try {
      model = await send(action, args)
      if (closed) return
      const list = root.querySelector('#seatTasks')
      if (action !== 'read' || list.innerHTML !== tasks()) list.innerHTML = tasks()
      if (action === 'mood') status.textContent = 'Сақталды. Ата-анаң өз парақшасынан көре алады.'
    } catch {
      exit()
    } finally {
      busy = false
    }
  }
  const timer = setInterval(() => sync(), 12000)
  root.onclick = (e) => {
    const el = e.target.closest('button')
    if (!el || el.closest('#school')) return
    if (el.id === 'seatExit') return exit()
    if (el.id === 'speakDay') speak(root.querySelector('#seatTasks').innerText)
    if (el.dataset.finish) sync('finish', { id: el.dataset.finish })
    if (el.id === 'seatSend' && pain >= 0 && mood >= 0) sync('mood', { mood, pain })
    for (const key of ['feel', 'level'])
      if (key in el.dataset) {
        if (key === 'feel') mood = Number(el.dataset.feel)
        else pain = Number(el.dataset.level)
        for (const button of root.querySelectorAll('[data-' + key + ']'))
          button.setAttribute('aria-pressed', String(button === el))
        root.querySelector('#seatSend').disabled = mood < 0 || pain < 0
        status.textContent =
          mood < 0 || pain < 0 ? 'Екі сұраққа да жауап бер.' : 'Жауабыңды ата-анаңа көрсете аласың.'
      }
  }
  window.addEventListener('pagehide', () => {
    closed = true
    clearInterval(timer)
    clearTimeout(idle)
    root.replaceChildren()
  })
}
