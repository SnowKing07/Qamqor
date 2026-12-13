import { examples } from './examples.ts'
import { signup, addPlan } from './api.ts'
import { day, shift, generate, id, iso } from './care.ts'
import { run, one } from './db.ts'
import { seedChildren } from './children.ts'
export async function seed(reset = false) {
  await seedChildren()

  const get = async (email: string, name: string, password: string) =>
    (await one('SELECT id FROM members WHERE email=?', email))?.id || signup(email, name, password)
  const existing = await one("SELECT id FROM members WHERE email='aisha@qamqor.demo'")
  const a = await get('aisha@qamqor.demo', 'Айша', 'Qamqor2026'),
    b = await get('erasyl@qamqor.demo', 'Ерасыл', 'Qamqor2026')
  if (!existing || reset) await run('INSERT INTO family VALUES(?,?) ON CONFLICT DO NOTHING', a, b)
  if (reset || !(await one("SELECT name FROM settings WHERE name='family_plus'")))
    await run(
      "INSERT INTO family SELECT ?,id FROM members WHERE email='dana@qamqor.demo' ON CONFLICT DO NOTHING",
      a,
    )
  await run("INSERT INTO settings VALUES('family_plus','1') ON CONFLICT DO NOTHING")
  await examples(reset)
  if (existing && !reset) return
  for (const [index, [title, kind, clock, note]] of [
    ['Таңғы жаттығу', 'exercise', '07:00', 'Күнделікті жоспарыңыздағы жаттығу.'],
    [
      'Қан қысымын өлшеу',
      'measure',
      new Date(Math.floor((Date.now() + 18000000) / 60000) * 60000).toISOString().slice(11, 16),
      'Өлшеп болған соң, нәтижені күнделікке жаза аласыз.',
    ],
    [
      'Күн жоспарын тексеру',
      'other',
      new Date(Math.max(Date.parse(day() + 'T00:00:00Z'), Date.now() + 18000000 - 65 * 60000))
        .toISOString()
        .slice(11, 16),
      'Жоспарды қарап шыққан соң белгі қойыңыз.',
    ],
    ['Кешкі күтім', 'procedure', '20:00', 'Жеке күтім жоспары бойынша.'],
  ].entries()) {
    const p = {
        title,
        kind,
        clock,
        note,
        start_day: shift(day(), -7),
        days: '0,1,2,3,4,5,6',
        grace: index === 1 ? 1440 : index === 2 ? 0 : 30,
      },
      pid = await addPlan(a, p)
    await generate({ ...p, id: pid, owner: a }, p.start_day, day())
    for (let n = 0; n <= 7; n++) {
      if (n === 0 && index !== 0) continue
      const e = await one('SELECT id,due FROM events WHERE plan=? AND day=?', pid, shift(day(), -n))
      if (e && index === 1 && n > 0) {
        const high = 117 + (n % 4) * 2,
          low = 76 + (n % 3)
        await run(
          'INSERT INTO readings VALUES(?,?,?,?,?,?)',
          e.id,
          'pressure',
          high,
          low,
          'мм сын. бағ.',
          e.due,
        )
        await run('UPDATE events SET result=? WHERE id=?', high + '/' + low + ' мм сын. бағ.', e.id)
      }
      if (e && (e.due <= iso() || !n))
        await run(
          'UPDATE events SET done=? WHERE id=?',
          n ? new Date(Date.parse(e.due) + (n % 3 === 0 ? 40 : 4) * 60000).toISOString() : iso(),
          e.id,
        )
    }
  }
}
