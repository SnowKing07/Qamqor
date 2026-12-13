import { one, run } from './db.ts'
import { randomBytes } from 'node:crypto'
import { childApi, roleFor } from './children.ts'
import { Problem } from './api.ts'
type Seat = {
  symbol: string
  token: string
  child: string
  lesson: string
  result: string
  feedback?: string
  request?: string
}
type Room = {
  code: string
  expires: number
  seats: Seat[]
  lesson: string
  needs: { id: string; title: string; done: boolean }[]
  events: {
    id: string
    title: string
    time: string
    place: string
    host: string
    capacity: number
    minutes?: number
  }[]
}
const lessonIds = new Set([
  'math',
  'words',
  'nature',
  'percent',
  'english',
  'algebra',
  'count',
  'time',
  'text',
  'fractions',
  'speed',
  'probability',
])
const rooms = new Map<string, Room>()
const symbols = ['Күн', 'Ай', 'Жұлдыз', 'Бұлт', 'Алма', 'Гүл']
const scopes: Record<string, string> = {
  madina: 'hospital',
  ainur: 'hospital',
  sara: 'school',
  zhan: 'house',
}
function check(v: unknown): asserts v {
  if (!v) throw new Problem(400, 'Код немесе рұқсат жарамсыз. Топ жетекшісіне хабарласыңыз.')
}
export async function clearRooms() {
  await run("DELETE FROM settings WHERE name LIKE 'group-plan-%'")
  rooms.clear()
}
export async function group(me: any, b: any) {
  const scope = me && scopes[roleFor(me.email)]
  if (scope) {
    const planKey = 'group-plan-' + scope
    let room = rooms.get(scope)
    if (!room) {
      const stored = await one('SELECT value FROM settings WHERE name=?', planKey)
      if (stored) {
        const { lesson, needs, events } = JSON.parse(stored.value)
        room = { code: '', expires: 0, seats: [], lesson, needs, events }
        rooms.set(scope, room)
      }
    }
    if (b.action === 'issue') {
      room = {
        code: randomBytes(4).toString('hex').toUpperCase(),
        expires: Date.now() + 3600000,
        seats: [],
        lesson: room?.lesson || '',
        needs: room?.needs || [],
        events: room?.events || [],
      }
      rooms.set(scope, room)
    }
    if (!room) return { code: '' }
    if (b.action === 'revoke') {
      room.code = ''
      room.expires = 0
      room.seats = []
    }
    if (b.action === 'feedback') {
      const seat = room.seats.find((s) => s.symbol === b.symbol)
      check(seat && seat.lesson && ['review', 'example', 'great'].includes(b.feedback))
      seat.feedback = b.feedback
    }
    if (b.action === 'assign') {
      const info: any = await childApi(me, 'GET', {})
      const seat = room.seats.find((s) => s.symbol === b.symbol)
      check(
        seat &&
          info.children.some((c: any) => c.key === b.child) &&
          !room.seats.some((s) => s !== seat && s.child === b.child),
      )
      seat.child = b.child
      delete seat.request
    }
    if (b.action === 'remove') room.seats = room.seats.filter((s) => s.symbol !== b.symbol)
    if (b.action === 'lesson') {
      check(lessonIds.has(b.lesson))
      room.lesson = b.lesson
    }
    if (['need', 'event'].includes(b.action)) {
      check(typeof b.title === 'string' && b.title.trim() && b.title.length <= 120)
      const id = randomBytes(8).toString('hex')
      if (b.action === 'need') room.needs.push({ id, title: b.title, done: false })
      else {
        check([b.time, b.place, b.host].every((v) => typeof v === 'string' && v.trim() && v.length <= 80))
        check(Number.isInteger(+b.capacity) && +b.capacity > 0 && +b.capacity <= 99)
        const minutes = Number(b.minutes ?? 45)
        const start = Date.parse(b.time + '+05:00')
        check(Number.isInteger(minutes) && minutes > 0 && minutes <= 480 && Number.isFinite(start))
        const normalize = (s: string) => s.trim().replace(/\s+/g, ' ').toLowerCase()
        check(normalize(b.place) && normalize(b.host) && normalize(b.title))
        if (b.id) check(room.events.some((e) => e.id === b.id))
        if (
          room.events.some((e) => {
            const a = Date.parse(e.time + '+05:00')
            return (
              e.id !== b.id &&
              a < start + minutes * 60000 &&
              start < a + (e.minutes || 45) * 60000 &&
              (normalize(e.host) === normalize(b.host) || normalize(e.place) === normalize(b.place))
            )
          })
        )
          throw new Problem(409, 'Осы уақытта бөлме немесе жүргізуші бос емес')
        room.events = room.events.filter((e) => e.id !== b.id)
        room.events.push({
          id: b.id || id,
          title: b.title,
          time: b.time,
          place: b.place,
          host: b.host,
          capacity: +b.capacity,
          minutes,
        })
        room.events.sort((a, b) => a.time.localeCompare(b.time))
      }
    }
    if (b.action === 'cancel') room.events = room.events.filter((e) => e.id !== b.id)
    if (b.action === 'done') {
      const n = room.needs.find((e) => e.id === b.id)
      check(n)
      n.done = !n.done
    }
    if (['event', 'cancel', 'need', 'done', 'lesson'].includes(b.action)) {
      const { lesson, needs, events } = room
      await run(
        'INSERT INTO settings(name,value) VALUES(?,?) ON CONFLICT(name) DO UPDATE SET value=excluded.value',
        planKey,
        JSON.stringify({ lesson, needs, events }),
      )
    }
    return { ...room, seats: room.seats.map(({ token, ...s }) => s) }
  }
  check(!me)
  const room = [...rooms.values()].find((r) => r.expires > Date.now() && r.code && r.code === b.code)
  check(room)
  if (b.action === 'list')
    return { symbols: symbols.filter((sym) => !room.seats.some((s) => s.symbol === sym)) }
  if (b.action === 'join') {
    check(symbols.includes(b.symbol) && !room.seats.some((s) => s.symbol === b.symbol))
    const token = randomBytes(20).toString('hex')
    room.seats.push({ symbol: b.symbol, token, child: '', lesson: '', result: '' })
    return { token }
  }
  const seat = room.seats.find((s) => s.token === b.token)
  check(seat)
  if (b.action === 'exit') {
    room.seats = room.seats.filter((s) => s !== seat)
    return {}
  }
  if (b.action === 'progress') {
    check(lessonIds.has(b.lesson) && ['started', 'done', 'question'].includes(b.result))
    if (seat.lesson !== b.lesson || b.result === 'question') delete seat.feedback
    seat.lesson = b.lesson
    seat.result = b.result
  }
  let state
  if (seat.child) {
    const identity = { email: seat.child + '@qamqor.demo' }
    if (b.action === 'help') {
      check(typeof b.request === 'string')
      await childApi(identity, 'POST', {
        kind: 'help',
        reason: b.reason,
        area: '',
        token: b.request,
        pain: b.pain,
      })
      seat.request = seat.child + '-' + b.request
    }
    if (seat.request) {
      const info: any = await childApi(identity, 'GET', {})
      state = info.records.find((r: any) => r.id === seat.request)?.body.state
    }
  }
  return {
    assigned: !!seat.child,
    state,
    feedback: seat.feedback,
    feedbackLesson: seat.lesson,
    lesson: room.lesson,
    events: room.events
      .filter((e) => e.time.slice(0, 10) >= new Date(Date.now() + 18000000).toISOString().slice(0, 10))
      .sort((a, b) => a.time.localeCompare(b.time))
      .map(({ title, time, place }) => ({ title, time, place })),
  }
}
