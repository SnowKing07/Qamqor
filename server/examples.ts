import { run, one } from './db.ts'
import { day, id, iso, shift } from './care.ts'
export async function examples(reset = false) {
  if (!reset && (await one("SELECT name FROM settings WHERE name='examples_plus'"))) return
  const owner = await one("SELECT id FROM members WHERE email='aisha@qamqor.demo'")
  if (!owner) return
  const today = day()
  const add = (kind: string, data: any, author = 'Айша') =>
    run(
      'INSERT INTO service_records VALUES(?,?,?,?,?,?)',
      id(),
      owner.id,
      kind,
      JSON.stringify(data),
      author,
      iso(),
    )
  await add('passport', {
    blood: 'A (II)',
    contact: 'Ерасыл · отбасы',
    care: 'Қабылдауға бірге бару. Оқу үлгісі.',
  })
  await add('well', {
    date: today,
    feeling: 'Жақсы',
    mood: 'Жақсы',
    sleep: 'Орташа',
    energy: 'Орташа',
    appetite: 'Жақсы',
  })
  for (const [i, value] of ['2800', '3200', '2900', '3600', '4150', '3730', '4200'].entries())
    await add('metric', {
      date: shift(today, i - 6),
      title: 'Қадам саны',
      value,
      unit: 'қадам',
      frequency: 'Күн сайын',
    })
  await add(
    'visit',
    {
      title: 'Жоспарлы қабылдау',
      date: shift(today, 2),
      clock: '11:30',
      address: 'Демо орталық · 12-кабинет',
      person: 'Ерасыл',
      docs: 'Күнделік пен құжаттар',
      questions: 'Келесі кездесу қашан болады?',
    },
    'Ерасыл',
  )
  await add('drug', {
    title: 'Демо үлгісі A',
    stock: '8',
    form: 'Дана',
    amount: '1',
    times: '09:00, 19:00',
    date: today,
    end: shift(today, 6),
    expiry: shift(today, 90),
    place: 'Үй қобдишасы',
  })
  await add('buy', { title: 'Қобдишаға арналған қорап', person: 'Дана' }, 'Дана')
  await add(
    'note',
    { title: 'Жексенбілік жоспар', note: 'Серуеннен кейін бірге шай ішеміз.', pin: true },
    'Дана',
  )
  await add(
    'duty',
    { title: 'Қабылдау уақытын нақтылау', date: shift(today, 1), person: 'Ерасыл' },
    'Ерасыл',
  )
  await run("INSERT INTO settings VALUES('examples_plus','1') ON CONFLICT DO NOTHING")
}
