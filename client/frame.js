import { brand } from './portal.js'
import { icons } from './icons.js'
export const icon = (k) =>
  `<svg class="qicon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8">${icons[k] || icons.activity}</svg>`
const groups = [
  [
    'Күн тәртібі',
    ['today', 'Бүгін', 'calendar-check'],
    ['calendar', 'Күнтізбе', 'calendar-days'],
    ['plans', 'Жоспар', 'clipboard-list'],
    ['history', 'Тарих', 'history'],
  ],
  [
    'Денсаулық',
    ['health', 'Күнделік', 'notebook-pen'],
    ['pharmacy', 'Дәрі қобдишасы', 'briefcase-medical'],
    ['stats', 'Талдау', 'chart-no-axes-combined'],
    ['archive', 'Құжаттар', 'files'],
    ['summary', 'Дәрігерге жинақ', 'file-text'],
  ],
  ['Отбасы', ['family', 'Жақындарым', 'users'], ['guide', 'Анықтамалық', 'book-open']],
]
export function frame({ user, person, family, tab, esc, body, hub = false }) {
  const current = person.id,
    owner = encodeURIComponent(current)
  const url = (p, id = owner) =>
    ['today', 'plans', 'history', 'agenda', 'report', 'access'].includes(p)
      ? '/' + (p === 'access' ? 'family' : p) + '?owner=' + id
      : '/space?page=' + p + '&owner=' + id
  const nav = ([p, t, i]) =>
    `<a href="${url(p)}" ${p === tab ? 'aria-current="page"' : ''}>${icon(i)}${t}</a>`
  const menus = groups
    .map(
      ([title, ...links]) =>
        `<section><h3>${title}</h3>${links.map(nav).join('')}${title === 'Отбасы' && ['aisha', 'erasyl', 'dana'].includes(user.role) ? nav(['board', 'Қауымдастық', 'heart-handshake']) : ''}</section>`,
    )
    .join('')
  const profile = `<details class="account"><summary>${icon('user-round')}<strong>${esc(person.name)}</strong>${icon('chevron-down')}</summary><div>${[user, ...family.owners].map((o) => `<a href="${url(tab, encodeURIComponent(o.id))}">${esc(o.name)} · ${o.id === user.id ? 'Өзім' : o.viewer ? 'Тек көру' : 'Жақыным'}</a>`).join('')}
 ${user.role === 'dana' ? '<a href="/balazhan?child=ali">Әли · Ата-ана</a><a href="/balazhan?child=nur">Нұр · Ата-ана</a>' : ''}
 <a href="${url('profile', user.id)}">Профиль</a>
 <button ${hub ? 'data-do="easy"' : 'data-action="large"'}>Аа · Мәтін өлшемі</button>
 <button ${hub ? 'data-do="logout"' : 'data-action="logout"'}>Шығу</button></div></details>`
  const alerts =
    localStorage.getItem('mute-' + user.id) === '1' ? 0 : family.alerts.filter((a) => !a.done).length
  const add = person.viewer
    ? `<a href="${url('access')}" class="qadd">${icon('users')}Рұқсат</a>`
    : `<a class="qadd" href="${url('health')}&quick=1" ${hub ? 'data-do="quick"' : ''}>${icon('plus')}Қосу</a>`
  return `<a class="sr" href="#main">Мазмұнға өту</a><div class="qframe">
 <aside class="qside">${brand}<nav aria-label="Негізгі мәзір">${menus}</nav><div class="qart hills"></div></aside>
 <div class="qwork"><div class="qtop">${tab !== 'today' ? `<a class="qback" aria-label="Бүгінге оралу" href="${url('today')}">${icon('arrow-left')}</a>` : ''}${profile}
 <span class="langSlot"></span><a class="qsearch" href="${url('search')}" aria-label="Іздеу">${icon('search')}<span>Іздеу</span></a>
 <a aria-label="Хабарламалар" href="${url('news')}">${icon('bell')}${alerts ? '<strong class="bellcount">' + alerts + '</strong>' : ''}</a>${add}</div>
 <main id="main" class="${hub ? 'desk qdesk' : ''}">${body}</main>
 <footer>${user.role ? 'Оқу деректері · ' : ''}Qamqor ${user.role ? ' · <a href="/present">Таныстыру</a>' : ''}</footer></div>
 <div class="qdock">${nav(groups[0][1])}${nav(groups[0][3])}${add}${nav(['family', 'Отбасы', 'users'])}<details><summary>${icon('menu')}Тағы</summary><div>${menus}${nav(['search', 'Іздеу', 'search'])}${nav(['profile', 'Профиль', 'settings'])}</div></details></div></div>`
}
document.addEventListener('click', (e) => {
  for (const el of document.querySelectorAll('.account[open],.qdock details[open]'))
    if (!el.contains(e.target)) el.open = false
})
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape')
    document.querySelectorAll('.account[open],.qdock details[open]').forEach((el) => (el.open = false))
})
