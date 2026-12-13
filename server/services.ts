import { rows, one, run } from './db.ts'
import { Problem } from './api.ts'
import { day, iso, id, events, shift, occurs, occurrenceTime } from './care.ts'

const kinds = [
  'dependent',
  'profile',
  'passport',
  'drug',
  'buy',
  'well',
  'symptom',
  'metric',
  'duty',
  'note',
  'help',
  'visit',
  'file',
  'handoff',
  'dose',
  'reply',
]
function requireValue(ok: unknown, msg = 'Деректерді тексеріңіз') {
  if (!ok) throw new Problem(400, msg)
}
export async function services(me: any, owner: string, method: string, b: any, q: URLSearchParams) {
  const writable = async (key: string) =>
    one(
      'SELECT id,name FROM members m WHERE m.id=? AND (m.id=? OR EXISTS(SELECT 1 FROM family f WHERE f.owner=? AND f.helper=m.id AND NOT EXISTS(SELECT 1 FROM viewers v WHERE v.owner=f.owner AND v.helper=m.id)))',
      key,
      owner,
      owner,
    )
  const permitted = (row: any) => me.id === owner || JSON.parse(row.data).private !== 'yes'
  const records = async () =>
    (await rows('SELECT * FROM service_records WHERE owner=? ORDER BY changed DESC', owner))
      .filter(permitted)
      .map((r) => {
        const data = JSON.parse(r.data)
        if (r.kind === 'dependent' && me.id !== owner)
          for (const k of ['childMood', 'childAt', 'childPain']) delete data[k]
        const hasFile = Boolean(data.attachment)
        if (q.get('compact') === '1' && r.kind === 'file') delete data.attachment
        return { ...r, data, hasFile }
      })
  if (method === 'GET') {
    if (q.has('file')) {
      const file = await one(
        "SELECT * FROM service_records WHERE owner=? AND kind='file' AND id=?",
        owner,
        q.get('file'),
      )
      if (!file || !permitted(file)) throw new Problem(404, 'Құжат табылмады')
      return { attachment: JSON.parse(file.data).attachment }
    }
    if (q.get('view') === 'day') {
      const daily = await rows(
        "SELECT id,kind,data FROM service_records WHERE owner=? AND kind IN ('drug','dose','visit','duty','help','handoff')",
        owner,
      )
      return {
        records: daily
          .map((r) => {
            const data = JSON.parse(r.data)
            delete data.attachment
            return { ...r, data }
          })
          .filter((r) =>
            r.kind === 'dose' ? r.data.date === day() : r.kind === 'visit' ? r.data.date >= day() : true,
          ),
      }
    }
    const month = q.get('month') || day().slice(0, 7)
    requireValue(
      /^\d{4}-(0[1-9]|1[0-2])$/.test(month) && +month.slice(0, 4) >= 1900 && +month.slice(0, 4) <= 2200,
    )
    const first = month + '-01',
      last = new Date(Date.UTC(+month.slice(0, 4), +month.slice(5), 0)).toISOString().slice(0, 10)
    const plans = await rows(
      'SELECT p.*,o.details FROM plans p LEFT JOIN plan_options o ON o.plan=p.id WHERE p.owner=? AND (p.end_day IS NULL OR p.end_day>=?)',
      owner,
      first,
    )
    const calendar = []
    for (let d = first; d <= last; d = shift(d, 1))
      for (const p of plans)
        if (occurs(p, d))
          calendar.push({ date: d, clock: occurrenceTime(p, d), title: p.title, kind: p.kind })
    const people = await rows(
      'SELECT m.id,m.name,CASE WHEN EXISTS(SELECT 1 FROM viewers v WHERE v.owner=f.owner AND v.helper=f.helper) THEN 1 ELSE 0 END AS viewer FROM family f JOIN members m ON m.id=f.helper WHERE f.owner=?',
      owner,
    )
    const member = await one('SELECT id,name FROM members WHERE id=?', owner)
    return {
      records: await records(),
      calendar,
      people: [member, ...people],
      events: await events(owner, shift(day(), -59), day()),
      today: day(),
    }
  }
  if (method !== 'POST') throw new Problem(405, 'Әдіс қолжетімсіз')
  const now = iso(),
    { kind, data } = b
  const old = b.id ? await one('SELECT * FROM service_records WHERE owner=? AND id=?', owner, b.id) : null
  if (old && !permitted(old)) throw new Problem(403, 'Жеке жазба')
  if (data?.private === 'yes') requireValue(me.id === owner && ['well', 'file', 'symptom'].includes(kind))
  if (b.id && !old) throw new Problem(404, 'Жазба табылмады')
  if ((old?.kind === 'dependent' || kind === 'dependent') && me.id !== owner)
    throw new Problem(403, 'Тек иесі өзгерте алады')
  if (old?.kind === 'profile' && me.id !== owner) throw new Problem(403, 'Тек иесі өзгерте алады')
  if (b.undoDose && old) {
    requireValue(old.kind === 'dose' && me.id === owner)
    const dose = JSON.parse(old.data)
    requireValue(dose.date === day() && Number(dose.amount) > 0)
    const drug = await one(
      "SELECT * FROM service_records WHERE owner=? AND id=? AND kind='drug'",
      owner,
      dose.drug,
    )
    requireValue(drug, 'Дәрі табылмады')
    const item = JSON.parse(drug.data)
    item.stock = String(+item.stock + Number(dose.amount))
    await run('UPDATE service_records SET data=?,changed=? WHERE id=?', JSON.stringify(item), now, drug.id)
    await run('DELETE FROM service_records WHERE owner=? AND id=?', owner, old.id)
    return { ok: true }
  }
  if (old?.kind === 'handoff') {
    const proposal = JSON.parse(old.data)
    if (proposal.task) {
      if (b.remove)
        requireValue(
          me.id === owner || me.id === proposal.sender || me.id === proposal.recipient,
          'Кезекшілікті тек қатысушы тоқтата алады',
        )
      else {
        requireValue(
          b.toggle === 'accept' && me.id === proposal.recipient && !proposal.done && proposal.end >= day(),
          'Тек таңдалған адам қабылдай алады',
        )
        const task = await one(
          "SELECT data FROM service_records WHERE kind='duty' AND owner=? AND id=?",
          owner,
          proposal.task,
        )
        requireValue(task && !JSON.parse(task.data).done, 'Тапсырма жабылды')
        proposal.done = true
        proposal.by = me.name
        await run(
          'UPDATE service_records SET data=?,changed=? WHERE id=?',
          JSON.stringify(proposal),
          now,
          old.id,
        )
        return { ok: true }
      }
    }
  }
  if (b.remove && old) {
    if (old.kind === 'dose') throw new Problem(400, 'Қабылдау жазбасы сақталады')
    await run('DELETE FROM service_records WHERE owner=? AND id=?', owner, old.id)
    return { ok: true }
  }
  if (b.toggle && old) {
    const obj = JSON.parse(old.data)
    requireValue(['buy', 'duty', 'help', 'note', 'handoff', 'visit'].includes(old.kind))
    if (b.toggle === 'respond' && old.kind === 'help') {
      requireValue(!obj.done && !obj.responder, 'Өтінішті басқа адам қабылдады')
      obj.responder = me.name
    } else if (b.toggle === 'pin' && old.kind === 'note') obj.pin = !obj.pin
    else if (b.toggle === 'seen' && old.kind === 'note')
      obj.seen = [...new Set([...(obj.seen || []), me.name])]
    else {
      obj.done = !obj.done
      obj.by = me.name
    }
    await run('UPDATE service_records SET data=?,changed=? WHERE id=?', JSON.stringify(obj), now, old.id)
    return { ok: true }
  }
  requireValue(
    kinds.includes(kind) &&
      data &&
      typeof data === 'object' &&
      !Array.isArray(data) &&
      (!old || old.kind === kind),
  )
  for (const [k, v] of Object.entries(data)) {
    requireValue(
      /^[a-zA-Z]+$/.test(k) && typeof v === 'string' && v.length <= (k === 'attachment' ? 2750000 : 1200),
    )
  }
  if (kind === 'dependent') {
    requireValue(me.id === owner)
    for (const key of ['childMood', 'childPain', 'childAt']) {
      delete data[key]
      if (old && JSON.parse(old.data)[key]) data[key] = JSON.parse(old.data)[key]
    }
  }
  if (data.dependent)
    requireValue(
      await one(
        "SELECT id FROM service_records WHERE owner=? AND id=? AND kind='dependent'",
        owner,
        data.dependent,
      ),
    )
  if (kind === 'well') {
    requireValue(
      ['pain', 'symptoms', 'pressure', 'feeling', 'sleep', 'appetite', 'mood', 'energy', 'note'].some(
        (key) => data[key]?.trim(),
      ),
      'Кемінде бір көрсеткішті енгізіңіз',
    )
    requireValue(
      !data.pain || (Number.isInteger(+data.pain) && +data.pain >= 0 && +data.pain <= 10),
      'Ауырсыну деңгейі 0–10 аралығында',
    )
    requireValue(!data.pressure || /^\d{1,3}\/\d{1,3}$/.test(data.pressure), 'Қысым үлгісі · 120/80')
  }
  if (data.title !== undefined) requireValue(data.title.trim().length > 0)
  if (data.attachment) requireValue(kind === 'file' || kind === 'drug')
  if (data.attachment)
    requireValue(
      /^data:(image\/(jpeg|png|webp)|application\/pdf);base64,[A-Za-z0-9+/=]+$/.test(data.attachment),
    )
  if (kind === 'file' && !old) requireValue(data.attachment, 'Құжатты таңдаңыз')
  if (kind === 'profile' && me.id !== owner) throw new Problem(403, 'Тек иесі өзгерте алады')
  if (kind === 'drug') {
    data.times = [...new Set((data.times || '').split(',').map((s: string) => s.trim()))].sort().join(', ')
    requireValue(
      Number.isInteger(+data.stock) &&
        +data.stock >= 0 &&
        Number.isInteger(+data.amount) &&
        +data.amount > 0 &&
        data.times?.split(',').every((s: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(s.trim())),
      'Уақыт үлгісі · 08:00, 20:00',
    )
    requireValue(!data.end || data.end >= data.date, 'Курстың соңғы күнін тексеріңіз')
  }
  if (kind === 'handoff') {
    requireValue(
      !old && data.task && data.recipient && data.recipient !== me.id,
      'Тапсырма мен басқа жауапты адамды таңдаңыз',
    )
    const valid = (v: string) =>
      /^\d{4}-\d{2}-\d{2}$/.test(v) &&
      Number.isFinite(Date.parse(v)) &&
      new Date(v).toISOString().slice(0, 10) === v
    requireValue(
      valid(data.date) && valid(data.end) && data.end >= data.date && data.end >= day(),
      'Күндерді тексеріңіз',
    )
    const task = await one(
      "SELECT data FROM service_records WHERE kind='duty' AND owner=? AND id=?",
      owner,
      data.task,
    )
    const member = await writable(data.recipient)
    requireValue(
      member && task && !JSON.parse(task.data).done,
      'Ашық тапсырма мен рұқсаты бар адамды таңдаңыз',
    )
    const conflicts = (
      await rows("SELECT data FROM service_records WHERE owner=? AND kind='handoff'", owner)
    )
      .map((r) => JSON.parse(r.data))
      .some((x) => x.task === data.task && x.date <= data.end && x.end >= data.date)
    requireValue(
      !conflicts,
      'Осы мерзімге ұсыныс бар. Алдыңғы ұсынысты тоқтатыңыз немесе басқа күнді таңдаңыз.',
    )
    data.sender = me.id
    data.person = member.name
    data.title = JSON.parse(task.data).title
    delete data.done
    delete data.by
  }
  if (kind === 'dose') {
    requireValue(!old)
    const med = await one(
      "SELECT * FROM service_records WHERE owner=? AND id=? AND kind='drug'",
      owner,
      data.drug,
    )
    requireValue(med && me.id === owner, 'Қабылдауды күнделік иесі белгілейді')
    const item = JSON.parse(med.data)
    requireValue(
      item.times
        .split(',')
        .map((s: string) => s.trim())
        .includes(data.clock) &&
        item.date <= day() &&
        (!item.end || item.end >= day()),
    )
    const key = data.drug + '-' + day() + '-' + data.clock
    if (await one('SELECT id FROM service_records WHERE id=?', key)) return { ok: true }
    requireValue(+item.stock >= +item.amount, 'Қалдық жеткіліксіз. Алдымен қорды жаңартыңыз.')
    item.stock = String(+item.stock - +item.amount)
    await run('UPDATE service_records SET data=?,changed=? WHERE id=?', JSON.stringify(item), now, med.id)
    data.date = day()
    data.amount = item.amount
    data.title = item.title
    b.id = key
  }
  if (kind === 'reply')
    requireValue(
      await one("SELECT id FROM service_records WHERE owner=? AND id=? AND kind='note'", owner, data.note),
    )
  if (old) {
    const prev = JSON.parse(old.data)
    if (!data.attachment && prev.attachment) data.attachment = prev.attachment
    for (const k of ['done', 'by', 'seen', 'pin', 'responder']) if (prev[k] !== undefined) data[k] = prev[k]
    await run(
      'UPDATE service_records SET data=?,changed=? WHERE owner=? AND id=?',
      JSON.stringify(data),
      now,
      owner,
      old.id,
    )
  } else {
    const key = kind === 'dose' ? b.id : id()
    await run(
      'INSERT INTO service_records VALUES(?,?,?,?,?,?)',
      key,
      owner,
      kind,
      JSON.stringify(data),
      me.name,
      now,
    )
  }
  return { ok: true }
}
