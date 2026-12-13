import {familySeat,clearFamilySeats} from './family-seat.ts'
import {community} from './community.ts'
import {group,clearRooms} from './group.ts'
import { services } from './services.ts'
import { childApi, roleFor, resetDemo } from './children.ts'
import { agenda } from './agenda.ts'
import { mailSettings, subscribe } from './mail.ts'
import { randomBytes } from 'node:crypto'
import { rows, one, run, insertMember } from './db.ts'
import { identity, session, hash, matches } from './auth.ts'
import { day, shift, id, iso, events, kinds, generate, status } from './care.ts'
import { cachedHistory, invalidate } from './cache.ts'
export class Problem extends Error {
  status: number
  constructor(code: number, message: string) {
    super(message)
    this.status = code
  }
}
function need(ok: unknown, msg = 'Деректерді тексеріңіз', code = 400): asserts ok {
  if (!ok) throw new Problem(code, msg)
}
function field(x: unknown, max: number, min = 1) {
  need(typeof x === 'string' && x.trim().length >= min && x.trim().length <= max)
  return x.trim()
}
export async function signup(email: string, name: string, password: string) {
  const uid = id()
  const n = await insertMember(uid, name, email, hash(password))
  need(n, 'Бұл пошта тіркелген', 409)
  return uid
}
export function planFields(b: any) {
  const title = field(b.title, 100),
    note = field(b.note || '', 500, 0),
    kind = field(b.kind, 20),
    clock = field(b.clock, 5),
    start = field(b.start_day, 10)
  need(Object.hasOwn(kinds, kind) && /^([01]\d|2[0-3]):[0-5]\d$/.test(clock))
  need(
    /^\d{4}-\d{2}-\d{2}$/.test(start) &&
      Number.isFinite(Date.parse(start)) &&
      shift(start, 0) === start &&
      start >= day(),
    'Басталу күнін тексеріңіз',
  )
  const grace = Number(b.grace)
  need(Number.isInteger(grace) && grace >= 0 && grace <= 1440)
  const days = field(b.days, 14)
  need(days === 'once' || /^[0-6](,[0-6])*$/.test(days), 'Апта күндерін таңдаңыз')
  const opts: any = {}
  for (const key of ['until', 'move_day', 'pause_from', 'pause_to']) {
    if (!b[key]) continue
    const d = field(b[key], 10)
    need(
      /^\d{4}-\d{2}-\d{2}$/.test(d) && Number.isFinite(Date.parse(d)) && shift(d, 0) === d,
      'Күнді тексеріңіз',
    )
    opts[key] = d
  }
  need(!opts.until || opts.until >= start, 'Аяқталу күнін тексеріңіз')
  need(
    Boolean(opts.pause_from) === Boolean(opts.pause_to) &&
      (!opts.pause_from || opts.pause_from <= opts.pause_to),
    'Үзіліс күндерін тексеріңіз',
  )
  need(Boolean(opts.move_day) === Boolean(b.move_clock), 'Ауыстырылатын күн мен уақытты көрсетіңіз')
  if (opts.move_day) {
    opts.move_clock = field(b.move_clock, 5)
    need(
      /^([01]\d|2[0-3]):[0-5]\d$/.test(opts.move_clock) &&
        opts.move_day >= start &&
        (!opts.until || opts.move_day <= opts.until) &&
        (days === 'once'
          ? start === opts.move_day
          : days.includes(String(new Date(opts.move_day).getUTCDay()))) &&
        (!opts.pause_from || opts.move_day < opts.pause_from || opts.move_day > opts.pause_to),
      'Таңдалған күні тапсырма жоқ',
    )
  }
  if (kind === 'visit')
    for (const key of ['address', 'responsible']) if (b[key]) opts[key] = field(b[key], 120)
  return { title, note, kind, clock, start_day: start, grace, days, details: JSON.stringify(opts) }
}
export async function addPlan(owner: string, p: any) {
  const pid = id()
  await run(
    'INSERT INTO plans(id,owner,title,kind,note,start_day,clock,days,grace) VALUES(?,?,?,?,?,?,?,?,?)',
    pid,
    owner,
    p.title,
    p.kind,
    p.note,
    p.start_day,
    p.clock,
    p.days,
    p.grace,
  )
  if (p.details) await run('INSERT INTO plan_options VALUES(?,?)', pid, p.details)
  await generate({ ...p, id: pid, owner }, day(), day())
  return pid
}
const attempts = new Map<string, { n: number; end: number }>()
export async function api(req: any, res: any, url: URL, b: any) {
  const route = url.pathname.slice('/api/v1/'.length),
    method = req.method,
    q = url.searchParams
  const cookie = (req.headers.cookie || '')
    .split(';')
    .map((v: string) => v.trim())
    .find((v: string) => v.startsWith('qamqor='))
    ?.slice(7)
  const me = await identity(cookie)
  const cookieAttrs =
    '; Path=/; HttpOnly; SameSite=Strict' + (process.env.COOKIE_SECURE === '1' ? '; Secure' : '')
  if (method === 'POST' && (route === 'register' || route === 'login')) {
    const key = req.socket.remoteAddress || 'local',
      now = Date.now()
    const limit = attempts.get(key)
    need(!limit || limit.end <= now || limit.n < 25, 'Кейінірек қайталаңыз', 429)
    const email = field(b.email, 160).toLowerCase(),
      pass = field(b.password, 150, 1)
    need(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    let uid
    if (route === 'register') {
      need(!email.endsWith('@qamqor.demo'), 'Демо мекенжайы бос емес')
      need(pass.length >= 8, 'Құпиясөз кемінде 8 таңба болуы керек')
      uid = await signup(email, field(b.name, 60), pass)
    } else {
      const user = await one('SELECT * FROM members WHERE email=?', email)
      if (!user || !matches(pass, user.password)) {
        attempts.set(key, {
          n: limit && limit.end > now ? limit.n + 1 : 1,
          end: limit && limit.end > now ? limit.end : now + 300000,
        })
        throw new Problem(401, 'Пошта немесе құпиясөз қате')
      }
      uid = user.id
    }
    res.setHeader('Set-Cookie', 'qamqor=' + (await session(uid)) + cookieAttrs + '; Max-Age=604800')
    return { ok: true }
  }
  if(route==='family-seat'&&method==='POST'&&process.argv.includes('--demo'))return familySeat(me,b)
  if(route==='group'&&method==='POST'&&process.argv.includes('--demo'))return group(me,b)
  if (route === 'me' && method === 'GET')
    return {
      user: me ? { id: me.id, name: me.name, email: me.email, role: roleFor(me.email) } : null,
      demo: process.argv.includes('--demo'),
      today: day(),
    }
  if (route === 'showcase' && process.argv.includes('--demo')) {
    const who = q.get('role') || ''
    need(['ali', 'dana', 'madina'].includes(who) && ['GET', 'POST'].includes(method))
    if (method === 'POST') need(['help', 'accept', 'close'].includes(b.kind))
    if (method === 'POST' && b.kind !== 'help')
      need(
        who === 'madina' &&
          (await one("SELECT id FROM child_log WHERE id=? AND kind='help' AND child='ali'", b.id)),
        'Қолжетімсіз',
        403,
      )
    if (method === 'POST' && b.kind === 'help') need(who === 'ali')
    const result: any = await childApi({ email: who + '@qamqor.demo' }, method, b)
    if (method === 'GET')
      result.records = result.records.filter((r: any) => r.kind === 'help' && r.child === 'ali')
    return result
  }
  need(me, 'Кіру қажет', 401)
  if(route==='community'&&process.argv.includes('--demo'))return community(me,method,b)
  if (route === 'logout' && method === 'POST') {
    await run('DELETE FROM sessions WHERE id=?', me.sid)
    res.setHeader('Set-Cookie', 'qamqor=' + cookieAttrs + '; Max-Age=0')
    return { ok: true }
  }
  if (
    process.argv.includes('--demo') &&
    route === 'reset-demo' &&
    method === 'POST'
  ) {
    need(['aisha','erasyl','dana','madina','sara','zhan','director','ainur'].includes(roleFor(me.email)),'Қолжетімсіз',403)
    clearFamilySeats()
    await clearRooms()
    await resetDemo()
    return { ok: true }
  }
  if (route === 'balazhan' && process.argv.includes('--demo')) return childApi(me, method, b)
  if (route === 'followup' && method === 'POST') {
    need(
      await one(
        'SELECT e.id FROM events e JOIN family f ON f.owner=e.owner JOIN alerts a ON a.event=e.id WHERE e.id=? AND f.helper=? AND e.done IS NULL AND NOT EXISTS(SELECT 1 FROM viewers v WHERE v.owner=e.owner AND v.helper=f.helper)',
        b.id,
        me.id,
      ),
      'Қолжетімсіз',
      403,
    )
    await run('INSERT INTO followups VALUES(?,?,?) ON CONFLICT DO NOTHING', b.id, me.name, iso())
    return { ok: true }
  }
  if (route === 'mail' && method === 'PUT') {
    need(typeof b.enabled === 'boolean')
    await subscribe(me.id, b.enabled)
    return { ok: true }
  }
  if (route === 'family' && method === 'GET')
    return {
      mail: await mailSettings(me.id),
      owners: await rows(
        'SELECT m.id,m.name,v.helper AS viewer FROM family f JOIN members m ON f.owner=m.id LEFT JOIN viewers v ON v.owner=f.owner AND v.helper=f.helper WHERE f.helper=?',
        me.id,
      ),
      helpers: await rows(
        'SELECT m.id,m.name,v.helper AS viewer FROM family f JOIN members m ON f.helper=m.id LEFT JOIN viewers v ON v.owner=f.owner AND v.helper=f.helper WHERE f.owner=?',
        me.id,
      ),
      alerts: await rows(
        'SELECT e.id,e.owner,e.day,m.name,p.title,e.due,e.done,h.helper AS contacted,h.created AS contacted_at FROM alerts a JOIN events e ON a.event=e.id LEFT JOIN followups h ON h.event=e.id JOIN plans p ON e.plan=p.id JOIN members m ON e.owner=m.id JOIN family f ON f.owner=e.owner WHERE f.helper=? ORDER BY a.created DESC,e.due DESC LIMIT 50',
        me.id,
      ),
    }
  if (route === 'invite' && method === 'POST') {
    const code = randomBytes(8).toString('hex')
    await run('DELETE FROM invites WHERE owner=?', me.id)
    await run(
      'INSERT INTO invites VALUES(?,?,?)',
      code,
      me.id,
      new Date(Date.now() + 86400000).toISOString(),
    )
    return { code }
  }
  if (route === 'join' && method === 'POST') {
    const invite = await one(
      'DELETE FROM invites WHERE code=? AND expires>? AND owner<>? RETURNING owner',
      field(b.code, 32).toLowerCase(),
      iso(),
      me.id,
    )
    need(invite, 'Шақыру коды жарамсыз')
    await run('INSERT INTO family VALUES(?,?) ON CONFLICT DO NOTHING', invite.owner, me.id)
    return { ok: true }
  }
  if (route === 'access' && method === 'POST') {
    need(
      await one('SELECT owner FROM family WHERE owner=? AND helper=?', me.id, b.helper),
      'Қолжетімсіз',
      403,
    )
    if (b.view) await run('INSERT INTO viewers VALUES(?,?) ON CONFLICT DO NOTHING', me.id, b.helper)
    else await run('DELETE FROM viewers WHERE owner=? AND helper=?', me.id, b.helper)
    return { ok: true }
  }
  if(route==='leave'&&method==='POST'){
    const owner=field(b.owner,50)
    await run('DELETE FROM viewers WHERE owner=? AND helper=?',owner,me.id)
    await run('DELETE FROM family WHERE owner=? AND helper=?',owner,me.id)
    return {ok:true}
  }
  if (route === 'revoke' && method === 'POST') {
    await run('DELETE FROM viewers WHERE owner=? AND helper=?',me.id,field(b.helper,50))
    await run('DELETE FROM family WHERE owner=? AND helper=?', me.id, field(b.helper, 50))
    return { ok: true }
  }
  const owner = q.get('owner') || me.id
  need(
    owner === me.id || (await one('SELECT owner FROM family WHERE owner=? AND helper=?', owner, me.id)),
    'Қолжетімсіз',
    403,
  )
  if (method !== 'GET' && owner !== me.id)
    need(
      !(await one('SELECT owner FROM viewers WHERE owner=? AND helper=?', owner, me.id)),
      'Тек көруге рұқсат берілген',
      403,
    )
  if (route === 'services') return services(me, owner, method, b, q)
  if (route === 'agenda' && method === 'GET') return agenda(owner, q.get('offset') === '7' ? 7 : 0)
  if (route === 'today' && method === 'GET') return events(owner, day(), day())
  if (route === 'history' && method === 'GET') {
    const requested = q.get('day')
    const period = q.get('period') === '30' ? 30 : 7
    if (requested) {
      need(/^\d{4}-\d{2}-\d{2}$/.test(requested))
      const from = shift(day(), 1 - period)
      if (requested < from)
        return [...(await events(owner, requested, requested)), ...(await events(owner, from, day()))]
    }
    if (requested) return events(owner, shift(day(), 1 - period), day())
    return cachedHistory(owner, period, () => events(owner, shift(day(), 1 - period), day()))
  }
  if (route === 'plans' && method === 'GET')
    return rows(
      'SELECT p.*,o.details FROM plans p LEFT JOIN plan_options o ON o.plan=p.id WHERE owner=? AND end_day IS NULL ORDER BY clock',
      owner,
    )
  if (route === 'plans' && method === 'POST') {
    const p = planFields(b)
    const clocks = [...new Set([p.clock, ...(b.extra_clock ? [field(b.extra_clock, 5)] : [])])]
    const ids = []
    for (const clock of clocks)
      ids.push(
        await addPlan(
          owner,
          planFields(clock === p.clock ? b : { ...b, clock, move_day: '', move_clock: '' }),
        ),
      )
    await invalidate(owner)
    return { id: ids[0], ids }
  }
  if (route.startsWith('plans/') && ['PUT', 'DELETE'].includes(method)) {
    const pid = route.slice(6),
      p = await one('SELECT * FROM plans WHERE id=? AND owner=? AND end_day IS NULL', pid, owner)
    need(p, 'Кесте табылмады', 404)
    const updated = method === 'PUT' ? planFields(b) : null
    if (updated && p.start_day > day())
      need(updated.start_day >= p.start_day, 'Алдыңғы кестемен қабаттасады. Басталу күнін тексеріңіз')
    // Keep occurrences already due and any completed early by the user.
    const effective = updated?.start_day || day()
    await run(
      'DELETE FROM events WHERE plan=? AND day>=? AND due>? AND done IS NULL',
      pid,
      effective,
      iso(),
    )
    await run('UPDATE plans SET end_day=? WHERE id=?', shift(effective, -1), pid)
    if (updated) await addPlan(owner, updated)
    await invalidate(owner)
    return { ok: true }
  }
  if (route.startsWith('events/') && method === 'PATCH') {
    need(owner === me.id, 'Белгіні тек профиль иесі қояды', 403)
    const eid = route.slice(7),
      e = await one(
        'SELECT e.*,p.kind FROM events e JOIN plans p ON p.id=e.plan WHERE e.id=? AND e.owner=?',
        eid,
        owner,
      )
    need(e, 'Тапсырма табылмады', 404)
    if (b.comment !== undefined) {
      need(e.done, 'Алдымен тапсырманы орындаңыз')
      const content = field(b.comment, 250, 0)
      if (content)
        await run(
          'INSERT INTO event_notes VALUES(?,?) ON CONFLICT(event) DO UPDATE SET content=excluded.content',
          eid,
          content,
        )
      else await run('DELETE FROM event_notes WHERE event=?', eid)
      await invalidate(owner)
      return { ok: true }
    }
    need(typeof b.done === 'boolean')
    if (!b.done) await run('DELETE FROM event_notes WHERE event=?', eid)
    if (b.measurement !== undefined) {
      need(b.done && e.kind === 'measure')
      const m = b.measurement
      const units: Record<string, string> = {
        pressure: 'мм сын. бағ.',
        pulse: 'соғ/мин',
        temperature: '°C',
        weight: 'кг',
        glucose: 'ммоль/л',
      }
      need(m && typeof m.metric === 'string' && Object.hasOwn(units, m.metric))
      need(Number.isFinite(m.reading) && m.reading > 0)
      if (m.metric === 'pressure')
        need(
          Number.isInteger(m.reading) &&
            Number.isInteger(m.second_value) &&
            m.second_value > 0 &&
            m.reading > m.second_value,
          'Қысым мәндерін тексеріңіз',
        )
      else need(m.second_value == null)
      need(
        typeof m.measured_at === 'string' &&
          m.measured_at.length === 24 &&
          Date.parse(m.measured_at) <= Date.now() &&
          new Date(m.measured_at).toISOString() === m.measured_at,
        'Өлшенген уақытты тексеріңіз',
      )
      const unit = units[m.metric],
        result = String(m.reading) + (m.metric === 'pressure' ? '/' + m.second_value : '') + ' ' + unit
      await run(
        'INSERT INTO readings(event,metric,reading,second_value,unit,measured_at) VALUES(?,?,?,?,?,?) ON CONFLICT(event) DO UPDATE SET metric=excluded.metric,reading=excluded.reading,second_value=excluded.second_value,unit=excluded.unit,measured_at=excluded.measured_at',
        eid,
        m.metric,
        m.reading,
        m.second_value ?? null,
        unit,
        m.measured_at,
      )
      await run('UPDATE events SET done=COALESCE(done,?),result=? WHERE id=?', iso(), result, eid)
    } else {
      if (!b.done || b.result !== undefined) await run('DELETE FROM readings WHERE event=?', eid)
      if (b.done)
        await run(
          'UPDATE events SET done=COALESCE(done,?),result=COALESCE(?,result) WHERE id=?',
          iso(),
          b.result === undefined ? null : field(b.result, 80, 0),
          eid,
        )
      else await run("UPDATE events SET done=NULL,result='' WHERE id=?", eid)
    }
    await invalidate(owner)
    return { ok: true }
  }
  throw new Problem(404, 'Бет табылмады')
}
