import { one, rows, run } from './db.ts'
import { Problem, signup } from './api.ts'
import { id, day, iso, tick } from './care.ts'
import { seed } from './seed.ts'
import { invalidate } from './cache.ts'

// These links exist only in the local presentation.
const profiles = {
  director: ['Айгүл', 'Басшы', 'hospital'],
  ali: ['Әли', 'Бала', 'hospital'],
  aruzhan: ['Аружан', 'Бала', 'hospital'],
  mira: ['Мира', 'Бала', 'school'],
  asan: ['Асан', 'Бала', 'house'],
  nur: ['Нұр', 'Бала', 'home'],
  dana: ['Дана', 'Ата-ана', 'ali,nur'],
  madina: ['Мадина', 'Мейіргер', 'hospital'],
  sara: ['Сара', 'Тәрбиеші', 'school'],
  zhan: ['Жанар', 'Тәрбиеші', 'house'],
  ainur: ['Айнұр', 'Мейіргер', 'hospital'],
} as Record<string, string[]>
export function roleFor(email: string) {
  if (!process.argv.includes('--demo') || !email.endsWith('@qamqor.demo')) return ''
  const key = email.split('@')[0]
  return Object.hasOwn(profiles, key) || ['aisha', 'erasyl'].includes(key) ? key : ''
}
async function log(child: string, kind: string, body: any, key: string = id()) {
  await run('INSERT INTO child_log VALUES(?,?,?,?,?)', key, child, kind, JSON.stringify(body), iso())
}
export async function seedChildren() {
  for (const [key, [name]] of Object.entries(profiles)) {
    const email = key + '@qamqor.demo'
    if (!(await one('SELECT id FROM members WHERE email=?', email)))
      await signup(email, name, 'Qamqor2026')
  }
  if (!(await one("SELECT id FROM child_log WHERE id='example'")))
    await log('aruzhan', 'help', { reason: 'visit', state: 0 }, 'example')
}
export async function resetDemo() {
  await run('DELETE FROM child_log')
  await run(
    "DELETE FROM service_records WHERE owner IN (SELECT id FROM members WHERE email LIKE '%@qamqor.demo')",
  )
  for (const email of ['aisha@qamqor.demo', 'erasyl@qamqor.demo']) {
    const owner = (await one('SELECT id FROM members WHERE email=?', email)).id
    for (const table of ['alerts', 'mail_jobs', 'mail_receipts'])
      await run('DELETE FROM ' + table + ' WHERE event IN (SELECT id FROM events WHERE owner=?)', owner)
    await run('DELETE FROM viewers WHERE owner=?', owner)
    await run('DELETE FROM events WHERE owner=?', owner)
    await run('DELETE FROM plans WHERE owner=?', owner)
    await invalidate(owner)
  }
  await seed(true)
  await tick()
}
export async function childApi(me: any, method: string, b: any) {
  const key = roleFor(me.email),
    profile = profiles[key]
  if (!profile) throw new Problem(403, 'Қолжетімсіз')
  const [name, role, scope] = profile,
    child = role === 'Бала',
    parent = key === 'dana'
  const children = Object.entries(profiles)
    .filter(
      ([k, [, r, g]]) =>
        r === 'Бала' && (child ? k === key : parent ? scope.split(',').includes(k) : g === scope),
    )
    .map(([k, [n, , g]]) => ({ key: k, name: n, group: g }))
  const canSee = (k: string) => children.some((c) => c.key === k)
  const canAct = (k: string) => !child && canSee(k) && (!parent || profiles[k][2] === 'home')
  if (key === 'director') {
    if (method !== 'GET') throw new Problem(403, 'Тек шолу')
    const stats = (await rows("SELECT * FROM child_log WHERE kind='help'"))
      .filter((r) => canSee(r.child))
      .map((r) => {
        const d = JSON.parse(r.body)
        return {
          day:new Date(Date.parse(r.created)+18000000).toISOString().slice(0,10),
          wait:Math.max(0,Math.round((Date.parse(d.accepted||iso())-Date.parse(r.created))/60000)),
          state: d.state,
          by: d.by || '',
          minutes: d.accepted
            ? Math.round((Date.parse(d.accepted) - Date.parse(r.created)) / 60000)
            : null,
        }
      })
    return { key, name, role, children: [], records: [], stats, total: children.length, today: day() }
  }
  if (method === 'GET') {
    const records = (await rows('SELECT * FROM child_log ORDER BY created DESC'))
      .filter(
        (x) =>
          canSee(x.child) &&
          (!(child || parent) || !['shift', 'care'].includes(x.kind)) &&
          (child || parent || !['drawing', 'hug'].includes(x.kind)) &&
          (!parent || x.kind !== 'drawing' || JSON.parse(x.body).shared),
      )
      .map((x) => {
        const data = JSON.parse(x.body)
        if (parent && !canAct(x.child)) {
          delete data.note
          delete data.pain
          delete data.area
          delete data.reason
          delete data.actor
          delete data.transfer
        }
        if (child) {
          delete data.note
          delete data.transfer
          delete data.actor
        }
        return { ...x, body: data }
      })
    return { key, name, role, children, records, today: day() }
  }
  if (method !== 'POST') throw new Problem(405, 'Әдіс қолжетімсіз')
  if (
    child &&
    b.kind === 'drawing' &&
    typeof b.image === 'string' &&
    b.image.length < 290000 &&
    /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(b.image)
  ) {
    await log(key, 'drawing', { image: b.image, shared: !!b.shared && ['ali', 'nur'].includes(key) })
  } else if (child && b.kind === 'hug' && ['ali', 'nur'].includes(key)) {
    await log(key, 'hug', { value: 1 })
  } else if (!parent && !child && ['activity', 'visit', 'routine', 'care'].includes(b.kind)) {
    const keys = b.keys
    if (
      !Array.isArray(keys) ||
      !keys.length ||
      !keys.every(canSee) ||
      typeof b.title !== 'string' ||
      !b.title.trim() ||
      b.title.length > 180
    )
      throw new Problem(400, 'Бала мен атауды таңдаңыз')
    if (
      b.kind !== 'care' &&
      (!/^\d{4}-\d{2}-\d{2}$/.test(b.date) ||
        b.date < day() ||
        !/^([01]\d|2[0-3]):[0-5]\d$/.test(b.clock))
    )
      throw new Problem(400, 'Күн мен уақытты тексеріңіз')
    for (const k of new Set<string>(keys)) {
      const entry = { title: b.title.trim(), date: b.date, clock: b.clock, by: name }
      if (
        !(await one(
          'SELECT id FROM child_log WHERE child=? AND kind=? AND body=?',
          k,
          b.kind,
          JSON.stringify(entry),
        ))
      )
        await log(k, b.kind, entry)
    }
  } else if (b.kind === 'handover' && ['madina', 'ainur'].includes(key)) {
    const target = key === 'madina' ? 'ainur' : 'madina'
    const active = (await rows("SELECT * FROM child_log WHERE kind='help'")).filter(
      (r) => canAct(r.child) && JSON.parse(r.body).actor === key && JSON.parse(r.body).state === 1,
    )
    if (!active.length) throw new Problem(400, 'Берілетін өтініш жоқ')
    for (const r of active) {
      const body = { ...JSON.parse(r.body), transfer: target }
      await run('UPDATE child_log SET body=? WHERE id=?', JSON.stringify(body), r.id)
      await log(r.child, 'shift', { by: name, to: profiles[target][0], request: r.id })
    }
  } else if (b.kind === 'take' && ['madina', 'ainur'].includes(key)) {
    const r = await one("SELECT * FROM child_log WHERE kind='help' AND id=?", b.id)
    if (!r || !canAct(r.child)) throw new Problem(403, 'Қолжетімсіз')
    const data = JSON.parse(r.body)
    if (data.state !== 1 || data.transfer !== key) throw new Problem(409, 'Кезекшілік ауысты')
    Object.assign(data, { actor: key, by: name, transfer: null, taken: iso() })
    await run('UPDATE child_log SET body=? WHERE id=?', JSON.stringify(data), r.id)
    await log(r.child, 'shift', { by: name, request: r.id })
  } else if (
    b.kind === 'group' &&
    !child &&
    !parent &&
    Array.isArray(b.keys) &&
    b.keys.length &&
    b.keys.every(canAct) &&
    typeof b.title === 'string' &&
    b.title.trim() &&
    b.title.length <= 60
  ) {
    for (const k of new Set<string>(b.keys)) {
      const title = b.title.trim()
      const duplicate = await one(
        "SELECT id FROM child_log WHERE kind='group' AND child=? AND body=? AND created>=?",
        k,
        JSON.stringify({ title }),
        new Date(day() + 'T00:00:00+05:00').toISOString(),
      )
      if (!duplicate) await log(k, 'group', { title })
    }
  } else if (
    b.kind === 'finish' &&
    child &&
    (await one("SELECT id FROM child_log WHERE kind='group' AND child=? AND id=?", key, b.id))
  ) {
    await log(key, 'finish', { task: b.id })
  } else if (b.kind === 'card' && parent && canSee(b.child) && [0, 1, 2].includes(b.value)) {
    await log(b.child, 'card', { value: b.value })
  } else if (
    b.kind === 'growth' &&
    !child &&
    canSee(b.child) &&
    Number.isFinite(b.cm) &&
    Number.isFinite(b.kg) &&
    b.cm > 0 &&
    b.kg > 0 &&
    b.cm <= 300 &&
    b.kg <= 500
  ) {
    await log(b.child, 'growth', { cm: b.cm, kg: b.kg })
  } else if (
    child &&
    b.kind === 'help' &&
    ['pain', 'fear', 'visit'].includes(b.reason) &&
    ['', 'head', 'belly', 'arm', 'leg', 'other'].includes(b.area) &&
    /^[a-f0-9-]{36}$/.test(b.token)
  ) {
    const request = key + '-' + b.token
    if (!(await one('SELECT id FROM child_log WHERE id=?', request)))
      await log(
        key,
        'help',
        { reason: b.reason, ...(b.reason==='pain'&&Number.isInteger(b.pain)&&b.pain>=0&&b.pain<=4?{pain:b.pain}:{}), area: b.reason === 'pain' ? b.area : '', state: 0 },
        request,
      )
  } else if (
    child &&
    ((b.kind === 'mood' && Number.isInteger(b.value) && b.value >= 0 && b.value <= 8) ||
      (b.kind === 'task' && [0, 1, 2].includes(b.value)))
  ) {
    await log(key, b.kind, { value: b.value })
  } else if (['accept', 'close'].includes(b.kind)) {
    const req = await one("SELECT * FROM child_log WHERE id=? AND kind='help'", b.id)
    if (!req || !canAct(req.child)) throw new Problem(403, 'Қолжетімсіз')
    const data = JSON.parse(req.body)
    if (b.kind === 'accept' && data.state === 0)
      Object.assign(data, { state: 1, actor: key, by: name, accepted: iso() })
    else if (
      b.kind === 'close' &&
      data.state === 1 &&
      data.actor === key &&
      typeof b.note === 'string' &&
      b.note.trim() &&
      b.note.length <= 180
    )
      Object.assign(data, { state: 2, note: b.note.trim(), closed: iso() })
    else throw new Problem(409, 'Өтініштің күйін және қорытындыны тексеріңіз')
    if (
      !(await run(
        'UPDATE child_log SET body=? WHERE id=? AND body=?',
        JSON.stringify(data),
        req.id,
        req.body,
      ))
    )
      throw new Problem(409, 'Өтініш өзгерді')
    await log(req.child, 'status', { request: req.id, state: data.state, by: name })
  } else throw new Problem(403, 'Әрекет қолжетімсіз')
  return { ok: true }
}
