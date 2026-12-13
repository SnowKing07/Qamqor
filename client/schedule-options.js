export function planOptions(p, editing, esc, today) {
  const o = JSON.parse(p.details || '{}')
  if (o.until < today) delete o.until
  if (o.move_day < today) {
    delete o.move_day
    delete o.move_clock
  }
  if (o.pause_to < today) {
    delete o.pause_from
    delete o.pause_to
  } else if (o.pause_from < today) o.pause_from = today
  const input = (key, title, type = 'date') =>
    '<label>' +
    title +
    '<input type="' +
    type +
    '" name="' +
    key +
    '" ' +
    (type === 'date' ? 'min="' + today + '"' : type === 'text' ? 'maxlength="120"' : '') +
    ' value="' +
    esc(o[key] || '') +
    '"></label>'
  return (
    '<div id="visit-fields" ' +
    (p.kind === 'visit' ? '' : 'hidden') +
    '>' +
    input('address', 'Мекенжай және кабинет', 'text') +
    input('responsible', 'Кім бірге барады?', 'text') +
    '</div>' +
    '<details class="advanced" ' +
    (o.until || o.move_day || o.pause_from ? 'open' : '') +
    '><summary>Курс, үзіліс және уақытты ауыстыру</summary><small>Қажетті жолдарды ғана толтырыңыз.</small>' +
    (!editing ? input('extra_clock', 'Екінші уақыт (жеке кесте)', 'time') : '') +
    input('until', 'Курстың соңғы күні') +
    input('pause_from', 'Үзілістің басы') +
    input('pause_to', 'Үзілістің соңғы күні') +
    input('move_day', 'Тек бір күнді өзгерту') +
    input('move_clock', 'Осы күнгі жаңа уақыт', 'time') +
    '</details>'
  )
}
export function describe(p, esc) {
  const o = JSON.parse(p.details || '{}')
  return [
    o.address,
    o.responsible,
    o.until && 'Соңғы күн · ' + o.until,
    o.pause_from && 'Үзіліс · ' + o.pause_from + ' — ' + o.pause_to,
    o.move_day && o.move_day + ' → ' + o.move_clock,
  ]
    .filter(Boolean)
    .map((v) => '<small>' + esc(v) + '</small><br>')
    .join('')
}
export function previewPlan(b, datestr) {
  const preview = []
  for (let i = 0; i < 800 && preview.length < 3; i++) {
    const date = new Date(Date.parse(b.start_day + 'T12:00Z') + i * 86400000)
    const d = date.toISOString().slice(0, 10)
    if ((b.until && d > b.until) || (i && b.days === 'once')) break
    if (b.pause_from && d >= b.pause_from && d <= b.pause_to) continue
    if (b.days === 'once' || b.days.split(',').includes(String(date.getUTCDay()))) {
      const clocks = [
        ...new Set([d === b.move_day ? b.move_clock : b.clock, b.extra_clock].filter(Boolean)),
      ].sort()
      preview.push(datestr(d) + ' · ' + clocks.join(' / '))
    }
  }
  if (!preview.length) throw Error('Кестеде қолжетімді күн жоқ. Курс пен үзілісті тексеріңіз.')
  return preview
}
