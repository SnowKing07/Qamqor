import test from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { once } from 'node:events'
import { totals } from '../client/event-state.js'

test('early completion and future tasks use the same denominator', () => {
  const events = [{ due: '01', done: '01' }, { due: '02' }, { due: '04' }, { due: '05' }, { due: '06' }]
  assert.deepEqual(totals(events, '03'), { done: 1, eligible: 2, percent: 50, later: 3 })
  events[4].done = '03'
  assert.equal(totals(events, '03').eligible, 3)
})
test('demo roles, retry, transfer, privacy, group assignment and reset', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'bal-test-'))
  const proc = spawn(process.execPath, ['server/main.ts', '--demo'], {
    env: {
      ...process.env,
      PORT: '0',
      QAMQOR_SOURCE: '1',
      QAMQOR_DATA: dir,
      DATABASE_URL: '',
      REDIS_URL: '',
      SMTP_URL: 'smtp://invalid.test',
    },
  })
  t.after(async () => {
    if (proc.exitCode === null) {
      const exit = once(proc, 'exit')
      proc.kill()
      await exit
    }
    rmSync(dir, { recursive: true, force: true })
  })
  const [data] = await once(proc.stdout, 'data')
  const base = String(data).trim().split(' ')[1] + '/api/v1/'
  async function login(name: string) {
    const response = await fetch(base + 'login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: name + '@qamqor.demo', password: 'Qamqor2026' }),
    })
    const cookie = response.headers.get('set-cookie')!.split(';')[0]
    return async (body?: any, status = 200, path = 'balazhan', verb = '') => {
      const r = await fetch(base + path, {
        method: verb || (body ? 'POST' : 'GET'),
        headers: { cookie, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const value = await r.json()
      assert.equal(r.status, status, JSON.stringify(value))
      return value
    }
  }
  const [child, first, next, parent, other] = await Promise.all(
    ['ali', 'madina', 'ainur', 'dana', 'sara'].map(login),
  )
  const request = { kind: 'help', reason: 'pain', area: 'arm', token: crypto.randomUUID() }
  await child(request)
  await child(request)
  const items = (await child()).records
  assert.equal(items.length, 1)
  const id = items[0].id
  await other({ kind: 'accept', id }, 403)
  await parent({ kind: 'accept', id }, 403)
  await first({ kind: 'accept', id })
  await next({ kind: 'accept', id }, 409)
  await first({ kind: 'handover' })
  await next({ kind: 'take', id })
  await first({ kind: 'close', id, note: 'x' }, 409)
  await next({ kind: 'close', id, note: 'private note' })
  for (const actor of [parent, child, other])
    assert(!JSON.stringify(await actor()).includes('private note'))
  assert(!(await other()).records.some((r: any) => r.id === id))
  const group = { kind: 'group', keys: ['ali', 'aruzhan'], title: 'Кітап' }
  await first(group)
  await first(group)
  assert.equal((await child()).records.filter((r: any) => r.kind === 'group').length, 1)
  await first({ ...group, keys: ['mira'] }, 403)
  await parent({ kind: 'card', child: 'ali', value: 1 })
  assert.equal((await child()).records.filter((r: any) => r.kind === 'card').length, 1)
  assert.equal((await parent(undefined, 200, 'family')).mail.preview, true)
  const owner = await login('aisha'),
    helper = await login('erasyl')
  const today = (await owner(undefined, 200, 'me')).today
  const date = (n: number) => new Date(Date.parse(today) + n * 86400000).toISOString().slice(0, 10)
  const target = (await owner(undefined, 200, 'me')).user.id
  const helperId = (await helper(undefined, 200, 'me')).user.id
  const finished = (await owner(undefined,200,'today')).find((e:any)=>e.done)
  const memoPath='events/'+finished.id
  // Reuse the signed session for owner-only edits.
  await owner({comment:'Қайталадым'},200,memoPath,'PATCH')
  await helper({comment:'X'},403,memoPath+'?owner='+target,'PATCH')
  assert.equal((await helper(undefined,200,'history?owner='+target)).filter((e:any)=>e.comment==='Қайталадым').length,1)
  const plan = {
    title: 'Курс',
    kind: 'other',
    clock: '09:00',
    extra_clock: '18:00',
    start_day: date(1),
    days: '0,1,2,3,4,5,6',
    grace: 10,
    move_day: date(2),
    move_clock: '11:00',
    pause_from: date(3),
    pause_to: date(4),
    until: date(5),
  }
  await helper(plan, 200, 'plans?owner=' + target)
  const week = await owner(undefined, 200, 'agenda')
  const times = week.map((r: any) =>
    r.items.filter((p: any) => p.title === 'Курс').map((p: any) => p.clock),
  )
  assert.deepEqual(times, [[], ['09:00', '18:00'], ['11:00', '18:00'], [], [], ['09:00', '18:00'], []])
  await owner({ helper: helperId, view: true }, 200, 'access')
  await helper(plan, 403, 'plans?owner=' + target)
  await helper(undefined, 200, 'agenda?owner=' + target)
  await first({}, 200, 'reset-demo')
  await first({}, 200, 'reset-demo')
  assert.equal((await child()).records.length, 0)
  assert.equal((await first()).records.length, 1)
})
