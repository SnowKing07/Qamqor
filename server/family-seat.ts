import { randomBytes } from 'node:crypto'
import { one, rows, run } from './db.ts'
import { Problem } from './api.ts'
import { day, iso } from './care.ts'

type Pass = { owner: string; child: string; expires: number; token?: string }
const passes = new Map<string, Pass>()
export function clearFamilySeats() {
  passes.clear()
}
function requirePass(ok: unknown): asserts ok {
  if (!ok) throw new Problem(403, 'Код жарамсыз немесе мерзімі өтті. Ата-анаңыздан жаңа код сұраңыз.')
}
const profile = (owner: string, id: string) =>
  one("SELECT data FROM service_records WHERE kind='dependent' AND owner=? AND id=?", owner, id)
export async function familySeat(me: any, b: any) {
  for (const [key, p] of passes) if (p.expires <= Date.now()) passes.delete(key)
  if (me) {
    requirePass(
      ['issue', 'revoke'].includes(b.action) &&
        typeof b.child === 'string' &&
        (await profile(me.id, b.child)),
    )
    for (const [key, p] of passes) if (p.owner === me.id && p.child === b.child) passes.delete(key)
    if (b.action === 'revoke') return { ok: true }
    let code = ''
    do {
      code = 'K' + randomBytes(5).toString('hex').slice(0, 9).toUpperCase()
    } while (passes.has(code))
    passes.set(code, { owner: me.id, child: b.child, expires: Date.now() + 600000 })
    return { code }
  }
  const pass = passes.get(b.code)
  requirePass(pass)
  const { owner, child } = pass
  const row = await profile(owner, child)
  requirePass(row && passes.get(b.code) === pass)
  if (b.action === 'join') {
    requirePass(!pass.token)
    pass.token = randomBytes(24).toString('hex')
    pass.expires = Date.now() + 3600000
  } else requirePass(pass.token && pass.token === b.token)
  if (b.action === 'exit') {
    passes.delete(b.code)
    return { ok: true }
  }
  const user = JSON.parse(row.data)
  const today = day()
  const duties = (await rows("SELECT id,data FROM service_records WHERE owner=? AND kind='duty'", owner))
    .map((r) => ({ id: r.id, d: JSON.parse(r.data) }))
    .filter((r) => r.d.dependent === child && r.d.date === today && r.d.private !== 'yes')
  if (b.action === 'finish') {
    const task = duties.find((x) => x.id === b.id)
    requirePass(task)
    if (!task.d.done) {
      task.d.done = true
      task.d.by = user.title
      await run(
        "UPDATE service_records SET data=?,changed=? WHERE id=? AND owner=? AND kind='duty'",
        JSON.stringify(task.d),
        iso(),
        task.id,
        owner,
      )
    }
  } else if (b.action === 'mood') {
    requirePass(
      Number.isInteger(b.mood) &&
        b.mood >= 0 &&
        b.mood <= 2 &&
        Number.isInteger(b.pain) &&
        b.pain >= 0 &&
        b.pain <= 4,
    )
    user.childMood = String(b.mood)
    user.childPain = String(b.pain)
    user.childAt = iso()
    await run(
      "UPDATE service_records SET data=?,changed=? WHERE id=? AND owner=? AND kind='dependent'",
      JSON.stringify(user),
      user.childAt,
      child,
      owner,
    )
  } else requirePass(['join', 'read'].includes(b.action))
  return {
    name: user.title,
    age: user.age,
    token: pass.token,
    today,
    tasks: duties.map(({ id, d }) => ({ id, title: d.title, done: !!d.done })),
  }
}
