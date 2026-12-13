import { rows, run, one } from './db.ts'
import { id, iso } from './care.ts'
import { Problem } from './api.ts'
import { roleFor } from './children.ts'

const kids = ['ali', 'nur']
const adults = ['aisha', 'erasyl', 'dana']
const published = ['live', 'offered', 'accepted', 'fulfilled']
const available = ['wish', 'story', 'letter', 'post']
const themes: Record<string, string[]> = {
  wish: ['books', 'art', 'sport'],
  story: ['art', 'spring'],
  letter: ['letter'],
  post: ['heart', 'diabetes', 'care'],
}
function allow(value: unknown, msg = 'Әрекет қолжетімсіз'): asserts value {
  if (!value) throw new Problem(403, msg)
}
export async function community(me: any, method: string, b: any) {
  const role = roleFor(me.email)
  const minor = kids.includes(role),
    guardian = role === 'dana',
    moderator = role === 'madina',
    adult = adults.includes(role)
  allow(minor || moderator || adult)
  const all = await rows("SELECT * FROM child_log WHERE child='community' ORDER BY created DESC")
  const entries = all.map((r) => ({ ...JSON.parse(r.body), id: r.id, changed: r.created }))
  const blocked = entries.some((x) => x.kind === 'block' && x.active)
  const visible = (x: any) =>
    x.author === role ||
    (x.state !== 'draft' &&
      ((guardian && kids.includes(x.author)) ||
        (moderator && x.state !== 'parent' && x.state !== 'withdrawn') ||
        (published.includes(x.state) &&
          ((x.kind === 'post' && adult) ||
            (x.kind === 'wish' && !minor) ||
            (x.kind === 'story' && minor) ||
            (x.kind === 'letter' && minor && !blocked)))))
  if (method === 'GET') {
    return {
      drawings: minor
        ? (
            await rows(
              "SELECT id,body FROM child_log WHERE child=? AND kind='drawing' ORDER BY created DESC",
              role,
            )
          ).map((r) => ({ id: r.id, image: JSON.parse(r.body).image }))
        : undefined,
      blocked: minor || guardian ? blocked : undefined,
      entries: entries
        .filter((x) => x.kind !== 'block' && visible(x))
        .map((x) => ({
          id: x.id,
          kind: x.kind,
          theme: x.theme,
          text: x.text,
          image: x.image,
          drawing: x.author === role ? x.drawing : undefined,
          changed: x.changed,
          state: x.state,
          own: x.author === role,
          alias: { ali: 'Тұлпар', nur: 'Шұғыла', aisha: 'Самал', erasyl: 'Қыран', dana: 'Бұлақ' }[x.author],
          reason: x.author === role || guardian || moderator ? x.reason : undefined,
        })),
    }
  }
  allow(method === 'POST')
  const insert = async (x: any) =>
    run('INSERT INTO child_log VALUES(?,?,?,?,?)', id(), 'community', x.kind, JSON.stringify(x), iso())
  const update = async (x: any) => {
    const { id: key, changed, ...obj } = x
    await run(
      'UPDATE child_log SET body=?,created=? WHERE child=? AND id=?',
      JSON.stringify(obj),
      iso(),
      'community',
      key,
    )
  }
  const x = entries.find((r) => r.id === b.id)
  if (b.action === 'block') {
    allow(minor || guardian)
    if (!blocked) await insert({ kind: 'block', active: true, author: role })
    for (const r of entries.filter((r) => r.kind === 'letter' && r.state !== 'draft'))
      await update({ ...r, state: 'withdrawn' })
    return { ok: true }
  }
  if (b.action === 'submit' || b.action === 'draft') {
    const draft = b.action === 'draft'
    allow(draft ? minor : b.consent === true)
    allow(available.includes(b.kind) && themes[b.kind].includes(b.theme))
    allow(b.kind === 'post' ? adult : minor)
    allow(b.kind !== 'letter' || !blocked)
    allow(typeof b.text === 'string' && b.text.trim() && b.text.length <= 400)
    allow(
      draft ||
        !/(?:https?:|www\.|@|(?:\d[\s().+-]*){5,}|[\p{L}\d-]+\.(?:kz|ru|com|org|net|me|io|app)\b)/iu.test(
          b.text,
        ),
      'Сілтеме мен байланыс деректерін алып тастаңыз',
    )
    if (b.id) allow(x && x.author === role && x.kind === b.kind && x.state !== 'withdrawn')
    if (draft && b.id) allow(x.state === 'draft')
    let image
    if (b.drawing) {
      allow(minor && ['story', 'wish'].includes(b.kind) && typeof b.drawing === 'string')
      const drawing = await one(
        "SELECT body FROM child_log WHERE id=? AND child=? AND kind='drawing'",
        b.drawing,
        role,
      )
      allow(drawing)
      const png = Buffer.from(JSON.parse(drawing.body).image.split(',')[1], 'base64')
      allow(
        png.length > 32 &&
          png.subarray(0, 8).toString('hex') === '89504e470d0a1a0a' &&
          png.readUInt32BE(16) === 560 &&
          png.readUInt32BE(20) === 330,
        'Шеберханадағы суретті таңдаңыз',
      )
      const parts = [png.subarray(0, 8)]
      for (let pos = 8; pos + 12 <= png.length; ) {
        const end = pos + 12 + png.readUInt32BE(pos)
        allow(end <= png.length)
        const type = png.toString('ascii', pos + 4, pos + 8)
        if (['IHDR', 'IDAT', 'PLTE', 'tRNS', 'IEND'].includes(type)) parts.push(png.subarray(pos, end))
        if (type === 'IEND') break
        pos = end
      }
      allow(parts.at(-1)?.toString('ascii', 4, 8) === 'IEND')
      image = 'data:image/png;base64,' + Buffer.concat(parts).toString('base64')
    }
    const next = {
      image,
      drawing: b.drawing || undefined,
      author: role,
      kind: b.kind,
      text: b.text.trim(),
      theme: b.theme,
      state: draft ? 'draft' : minor ? 'parent' : 'review',
    }
    if (b.id) await update({ ...next, id: b.id })
    else await insert(next)
    return { ok: true }
  }
  allow(x && x.kind !== 'block' && visible(x) && x.state !== 'withdrawn')
  if (b.action === 'discard' && x.state === 'draft' && x.author === role) {
    await run('DELETE FROM child_log WHERE child=? AND id=?', 'community', x.id)
    return { ok: true }
  }
  if (b.action === 'withdraw' && (x.author === role || (guardian && kids.includes(x.author))))
    x.state = x.kind === 'story' ? 'draft' : 'withdrawn'
  else if (b.action === 'permit' && guardian && x.state === 'parent') x.state = 'review'
  else if (b.action === 'publish' && moderator && x.state === 'review') x.state = 'live'
  else if (b.action === 'reject' && moderator && ['review', 'flagged', 'live'].includes(x.state)) {
    allow(typeof b.reason === 'string' && b.reason.trim() && b.reason.length <= 150)
    x.state = 'returned'
    x.reason = b.reason.trim()
  } else if (b.action === 'flag' && published.includes(x.state) && x.author !== role) x.state = 'flagged'
  else if (b.action === 'offer' && role === 'erasyl' && x.kind === 'wish' && x.state === 'live')
    x.state = 'offered'
  else if (b.action === 'accept' && moderator && x.kind === 'wish' && x.state === 'offered')
    x.state = 'accepted'
  else if (b.action === 'fulfil' && moderator && x.kind === 'wish' && x.state === 'accepted')
    x.state = 'fulfilled'
  else throw new Problem(409, 'Күй өзгерді. Бетті жаңартыңыз.')
  await update(x)
  return { ok: true }
}
