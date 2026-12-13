export function pressureGraph(events, esc, owner) {
  const pairs = events
    .filter((e) => e.metric === 'pressure' && e.reading != null && e.second_value != null)
    .sort((a, b) => a.due.localeCompare(b.due))
  if (!pairs.length) return ''
  const values = pairs.flatMap((e) => [+e.reading, +e.second_value])
  const hi = Math.max(...values) + 10,
    lo = Math.min(...values) - 10
  const y = (v) => 20 + (120 * (hi - v)) / (hi - lo)
  const x = (i) => (pairs.length === 1 ? 270 : 50 + (470 * i) / (pairs.length - 1))
  const link = (e) =>
    e.manual
      ? '/space?page=health&owner=' + owner + '&record=' + encodeURIComponent(e.id)
      : '/history?owner=' + owner + '&day=' + e.day + '&event=' + encodeURIComponent(e.id)
  const label = (e) =>
    esc(
      e.day.slice(5) +
        ' ' +
        (e.manual
          ? e.clock
          : new Date(Date.parse(e.measured_at || e.due) + 18000000).toISOString().slice(11, 16)),
    )
  const line = (key, color) =>
    `<polyline fill="none" stroke="${color}" stroke-width="3" points="${pairs.map((e, i) => x(i) + ',' + y(e[key])).join(' ')}"/>` +
    pairs
      .map(
        (e, i) =>
          `<a href="${link(e)}"><title>${esc(e.day)} · ${e.reading}/${e.second_value}</title><circle cx="${x(i)}" cy="${y(e[key])}" r="6" fill="${color}"/></a>`,
      )
      .join('')
  return `<section class="panel pressure"><h2>Қан қысымы · мм сын. бағ.</h2><p><b>● Жоғарғы</b>　<b style="color:#a7522d">● Төменгі</b></p>
 <svg viewBox="0 0 555 182" role="img" aria-label="Қан қысымы, өлшеу ретімен">${[hi, (hi + lo) / 2, lo].map((v) => `<path stroke="#ddd" d="M43 ${y(v)}H540"/><text x="0" y="${y(v) + 5}">${Math.round(v)}</text>`).join('')}${line('reading', '#136248')}${line('second_value', '#a7522d')}<text x="44" y="174">${pairs[0].day}</text>${pairs.length > 1 ? `<text x="430" y="174">${pairs.at(-1).day}</text>` : ''}</svg>
 <div>${pairs.map((e) => `<a href="${link(e)}">${label(e)} · ${e.reading}/${e.second_value}</a>`).join(' ')}</div></section>`
}
export function journal(records, item, esc, add) {
  const all = records
    .filter((r) => ['well', 'symptom', 'metric'].includes(r.kind))
    .sort((a, b) =>
      ((b.data.date || '') + (b.data.clock || '')).localeCompare(
        (a.data.date || '') + (a.data.clock || ''),
      ),
    )
  const measurements = new Map()
  for (const row of all.filter((r) => r.kind === 'metric')) {
    const k = row.data.title + ' · ' + row.data.unit
    if (!measurements.has(k)) measurements.set(k, [])
    measurements.get(k).push(row)
  }
  function spark(rows) {
    const values = rows
      .slice(0, 12)
      .map((r) => Number(r.data.value))
      .reverse()
    if (values.length < 2 || !values.every(Number.isFinite)) return ''
    const lo = Math.min(...values),
      hi = Math.max(...values)
    const points = values.map((v, i) => [
      3 + (i * 98) / (values.length - 1),
      hi === lo ? 16 : 28 - (24 * (v - lo)) / (hi - lo),
    ])
    return `<svg class="metricLine" aria-hidden="true" viewBox="0 0 104 32"><polyline fill="none" stroke="currentColor" stroke-width="2.5" points="${points.join(' ')}"/><circle r="3" fill="currentColor" cx="101" cy="${points.at(-1)[1]}"/></svg>`
  }
  const card = records.find((r) => r.kind === 'passport')
  const history = all.filter((r) => r.kind !== 'metric')
  return `${card ? '<details class="term"><summary>Денсаулық паспорты <time>' + esc(card.changed.slice(0, 10).split('-').reverse().join('.')) + '</time></summary>' + item(card) + '</details>' : ''}
 <section class="journal"><h2>Соңғы көрсеткіштер</h2>
 ${[...measurements].map(([name, rows]) => `<details><summary>${esc(name)}${spark(rows)}<b>${esc(rows[0].data.value)}</b><small>${esc(rows[0].data.date)} · ${rows.length} жазба</small></summary>${rows.map((r) => `<details><summary>${esc(r.data.date)} · ${esc(r.data.value)}</summary>${item(r)}</details>`).join('')}</details>`).join('') || '<p>Алғашқы өлшемді «Көрсеткіш» арқылы қосыңыз.</p>'}
 <h2>Жағдайым мен белгілер</h2><div class="choices"><button class="selected" data-kind="">Барлығы</button><button data-kind="well">Жағдайым</button><button data-kind="symptom">Белгілер</button></div>
 ${history.map((r) => `<details data-record="${r.kind}"><summary><time>${esc(r.data.date)} ${esc(r.data.clock)}</time> ${esc([r.data.title || r.data.feeling || r.data.mood || r.data.symptoms || 'Жағдайым', r.data.pressure].filter(Boolean).join(' · '))} ${r.data.pain ? ' · ' + esc(r.data.pain) + '/10' : ''}</summary>${item(r)}</details>`).join('') || '<p>Бүгін өзіңізді қалай сезіндіңіз?</p>'}</section>`
}
export function previewFile(record, esc) {
  const d = document.createElement('dialog')
  const image = record.data.attachment.startsWith('data:image/')
  d.innerHTML = `<h2>${esc(record.data.title)}</h2>${image ? '<img style="width:100%" alt="Құжат">' : '<iframe title="PDF" style="width:100%;height:62vh"></iframe>'}<button>Жабу</button>`
  const url = record.data.attachment
  if (!/^data:(image\/(jpeg|png|webp)|application\/pdf);base64,/.test(url)) return
  const bytes = Uint8Array.from(atob(url.split(',')[1]), (x) => x.charCodeAt(0))
  const blob = URL.createObjectURL(new Blob([bytes], { type: url.slice(5, url.indexOf(';')) }))
  d.querySelector('img,iframe').src = image ? url : blob
  d.querySelector('button').onclick = () => d.close()
  d.onclose = () => {
    URL.revokeObjectURL(blob)
    d.remove()
  }
  document.body.append(d)
  d.showModal()
}
