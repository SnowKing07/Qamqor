import { brand } from './portal.js'
export function showcase(root, api, esc, time) {
  const roles = ['ali', 'madina', 'dana']
  const titles = ['Әли · бала', 'Мадина · мейіргер', 'Дана · анасы']
  const states = ['Жіберілді', 'Қабылданды', 'Аяқталды']
  let busy = false,
    token = crypto.randomUUID(),
    closed = false,
    version = 0
  root.innerHTML =
    '<header><div class="header">' +
    brand +
    '<span class="langSlot"></span><a href="/">Басты бетке оралу</a></div></header><main><h1>Бір өтініш · үш көзқарас</h1><p>Демо нұсқа. Хабарламалар тек осы жаттығуда көрінеді.</p><div role="status"></div><div class="showroom">' +
    titles
      .map(
        (t, i) =>
          '<section class="panel"><small>0' +
          (i + 1) +
          '</small><h2>' +
          t +
          '</h2>' +
          (i === 0
            ? '<label>Не болды?<select id="why"><option value="pain">Ішім ауырады</option><option value="fear">Қорқып тұрмын</option><option value="visit">Маған келіңізші</option></select></label><button class="primary" data-op="help">Көмек сұрау</button>'
            : '') +
          '<div id="view' +
          i +
          '"></div></section>',
      )
      .join('') +
    '</div></main>'
  const status = root.querySelector('[role=status]')
  async function refresh() {
    const n = ++version
    try {
      const all = await Promise.all(roles.map((role) => api('showcase?role=' + role)))
      if (closed || version !== n) return
      all.forEach((m, i) => {
        const el = root.querySelector('#view' + i)
        const requests = m.records.filter((x) => x.kind === 'help' && x.child === 'ali')
        const html =
          requests
            .map(
              ({ body: d, id, created }) =>
                `<article><strong>${states[d.state]}</strong><p>${time(created)} · ${d.reason ? { pain: 'Ауырсыну', fear: 'Қорқып тұрмын', visit: 'Маған келіңізші' }[d.reason] : 'Әлидің өтініші'} ${d.area ? { belly: 'Іш', arm: 'Қол', head: 'Бас', leg: 'Аяқ', other: 'Басқа' }[d.area] : ''}</p>${d.accepted ? '<p>' + time(d.accepted) + ' · ' + esc(d.by) + '</p>' : ''}${d.closed ? '<p>' + time(d.closed) + ' · Аяқталды</p>' : ''}${i === 1 && d.state === 0 ? '<button class="primary" data-op="accept" data-key="' + id + '">Қабылдау</button>' : ''}${i === 1 && d.actor === 'madina' && d.state === 1 ? '<label>Қорытынды<textarea maxlength="180">Баламен сөйлестім</textarea></label><button data-op="close" data-key="' + id + '" class="primary">Аяқтау</button>' : ''}${i === 1 && d.note ? '<p>' + esc(d.note) + '</p>' : ''}</article>`,
            )
            .join('') || '<p>Әзірге өтініш жоқ.</p>'
        if (el.dataset.last !== html && !el.querySelector('textarea:focus')) {
          el.innerHTML = html
          el.dataset.last = html
        }
      })
    } catch (e) {
      status.textContent = e.message
    }
  }
  root.onclick = async (e) => {
    const b = e.target.closest('[data-op]')
    if (!b || busy) return
    busy = true
    b.disabled = true
    const kind = b.dataset.op,
      reason = root.querySelector('#why').value
    try {
      await api('showcase?role=' + (kind === 'help' ? 'ali' : 'madina'), 'POST', {
        kind,
        id: b.dataset.key,
        token,
        reason,
        area: reason === 'pain' ? 'belly' : '',
        note: b.closest('article')?.querySelector('textarea')?.value,
      })
      token = crypto.randomUUID()
      status.textContent = 'Сақталды'
      await refresh()
    } catch (err) {
      status.textContent = err.message
    } finally {
      b.disabled = false
      busy = false
    }
  }
  refresh()
  const interval = setInterval(() => {
    if (!busy && !document.hidden) refresh()
  }, 5000)
  return () => {
    closed = true
    clearInterval(interval)
  }
}
