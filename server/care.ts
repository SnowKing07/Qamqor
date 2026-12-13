import { randomUUID } from 'node:crypto'
import { one, rows, run } from './db.ts'
export const id = () => randomUUID()
export const iso = () => new Date().toISOString()
export const day = (now = Date.now()) => new Date(now + 5 * 3600000).toISOString().slice(0, 10)
export const shift = (date: string, n: number) =>
  new Date(Date.parse(date + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10)
export const kinds: Record<string, string> = {
  medicine: 'Дәрі қабылдау',
  measure: 'Өлшеу',
  exercise: 'Жаттығу',
  procedure: 'Емшара',
  visit: 'Дәрігерге бару',
  other: 'Басқа',
}
export { eventStatus as status } from '../client/event-state.js'
export function optionsFor(p: any) {
  return p.details ? JSON.parse(p.details) : {}
}
export function occurrenceTime(p: any, d: string) {
  const opt = optionsFor(p)
  return opt.move_day === d && opt.move_clock ? opt.move_clock : p.clock
}
export function occurs(p: any, d: string) {
  const opt = optionsFor(p)
  if ((opt.until && d > opt.until) || (opt.pause_from && d >= opt.pause_from && d <= opt.pause_to))
    return false
  return (
    d >= p.start_day &&
    (!p.end_day || d <= p.end_day) &&
    (p.days === 'once'
      ? d === p.start_day
      : p.days.includes(String(new Date(d + 'T12:00Z').getUTCDay())))
  )
}
export async function generate(p: any, from: string, to: string) {
  for (let d = from < p.start_day ? p.start_day : from; d <= to; d = shift(d, 1)) {
    if (!occurs(p, d)) continue
    const due = new Date(d + 'T' + occurrenceTime(p, d) + ':00+05:00')
    await run(
      'INSERT INTO events(id,plan,owner,day,due,deadline) VALUES(?,?,?,?,?,?) ON CONFLICT(plan,day) DO NOTHING',
      id(),
      p.id,
      p.owner,
      d,
      due.toISOString(),
      new Date(+due + p.grace * 60000).toISOString(),
    )
  }
}
export async function tick() {
  const today = day()
  const since = (await one("SELECT value FROM settings WHERE name='last_day'"))?.value || today
  for (const p of await rows(
    'SELECT p.*,o.details FROM plans p LEFT JOIN plan_options o ON o.plan=p.id WHERE end_day IS NULL OR end_day>=?',
    since,
  ))
    await generate(p, since, today)
  await run(
    "INSERT INTO settings(name,value) VALUES('last_day',?) ON CONFLICT(name) DO UPDATE SET value=excluded.value",
    today,
  )
  await run(
    'INSERT INTO alerts(event,created) SELECT id,? FROM events WHERE deadline<? AND done IS NULL ON CONFLICT(event) DO NOTHING',
    iso(),
    iso(),
  )
}
export async function events(owner: string, from: string, to: string) {
  return rows(
    'SELECT e.*,p.title,p.kind,p.note,p.clock,o.details,n.content AS comment,r.metric,r.reading,r.second_value,r.unit,r.measured_at FROM events e JOIN plans p ON e.plan=p.id LEFT JOIN plan_options o ON o.plan=p.id LEFT JOIN event_notes n ON n.event=e.id LEFT JOIN readings r ON r.event=e.id WHERE e.owner=? AND e.day BETWEEN ? AND ? ORDER BY e.due',
    owner,
    from,
    to,
  )
}
