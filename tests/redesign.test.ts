import test from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { once } from 'node:events'
test('Qamqor service privacy, linked doses, restricted group sessions and moderated publication', async (t) => {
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
  const [aisha, erasyl, ali, nur, madina, dana] = await Promise.all(
    ['aisha', 'erasyl', 'ali', 'nur', 'madina', 'dana'].map(login),
  )
  const account = await aisha(undefined, 200, 'me')
  const own = account.user.id
  const shared = 'services?owner=' + own
  const childPost = (body: any, status = 200) => aisha(body, status, 'family-seat')
  const guest = async (body: any, status = 200) => {
    const response = await fetch(base + 'family-seat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    assert.equal(response.status, status)
    return response.json()
  }
  await aisha(
    { kind: 'dependent', data: { title: 'Сәуле', age: '7–11', note: 'parent-only' } },
    200,
    'services',
  )
  const child = (await aisha(undefined, 200, 'services')).records.find(
    (r: any) => r.kind === 'dependent',
  ).id
  await aisha(
    {
      kind: 'duty',
      data: { dependent: child, title: 'Кітап оқу', date: account.today, note: 'parent-only' },
    },
    200,
    'services',
  )
  await erasyl({ action: 'issue', child }, 403, 'family-seat')
  const invite = await childPost({ action: 'issue', child })
  const seat = await guest({ ...invite, action: 'join' })
  assert.equal(seat.tasks.length, 1)
  assert(!JSON.stringify(seat).includes('parent-only'))
  await guest({ ...invite, action: 'join' }, 403)
  const access = { ...invite, token: seat.token }
  await guest({ ...access, action: 'finish', id: child }, 403)
  for (let i = 0; i < 2; i++)
    assert((await guest({ ...access, action: 'finish', id: seat.tasks[0].id })).tasks[0].done)
  await guest({ ...access, action: 'mood', mood: 2, pain: 9 }, 403)
  await guest({ ...access, action: 'mood', mood: 2, pain: 0 })
  assert.equal(
    (await aisha(undefined, 200, 'services')).records.find((r: any) => r.id === child).data.childPain,
    '0',
  )
  await childPost({ action: 'revoke', child })
  await guest({ ...access, action: 'read' }, 403)
  const data0 = await aisha(undefined, 200, 'services')
  const other = (await erasyl(undefined, 200, 'me')).user.id
  const job = data0.records.find((r: any) => r.kind === 'duty' && !r.data.done)
  const cover = {
    kind: 'handoff',
    data: { task: job.id, date: account.today, end: account.today, recipient: other },
  }
  await aisha(cover, 200, 'services')
  await aisha(cover, 400, 'services')
  const proposal = (await erasyl(undefined, 200, shared)).records.find(
    (r: any) => r.kind === 'handoff' && r.data.task === job.id,
  )
  assert(!proposal.data.done)
  await aisha({ id: proposal.id, toggle: 'accept' }, 400, 'services')
  await erasyl({ id: proposal.id, toggle: 'accept' }, 200, shared)
  assert.equal(
    (await aisha(undefined, 200, 'services')).records.find((r: any) => r.id === proposal.id).data.done,
    true,
  )
  await aisha({ id: proposal.id, remove: true }, 200, 'services')
  const drug = data0.records.find((r) => r.kind === 'drug')
  const mark = { kind: 'dose', data: { drug: drug.id, clock: '09:00' } }
  await aisha(mark, 200, 'services')
  await aisha(mark, 200, 'services')
  const read = async () => (await aisha(undefined, 200, 'services?view=day')).records
  const marked = await read()
  assert.equal(marked.find((r) => r.id === drug.id).data.stock, String(+drug.data.stock - drug.data.amount))
  const dose = marked.find((r) => r.kind === 'dose')
  await erasyl({ id: dose.id, undoDose: true }, 400, shared)
  await aisha({ id: dose.id, undoDose: true }, 200, 'services')
  assert.equal((await read()).find((r) => r.id === drug.id).data.stock, drug.data.stock)
  await aisha({ kind: 'well', data: { date: account.today, private: 'yes' } }, 400, 'services')
  await aisha(
    { kind: 'well', data: { date: account.today, mood: 'Жақсы', private: 'yes' } },
    200,
    'services',
  )
  await aisha(
    {
      kind: 'file',
      data: {
        date: account.today,
        title: 'Secret',
        private: 'yes',
        attachment: 'data:application/pdf;base64,JVBERg==',
      },
    },
    200,
    'services',
  )
  const mine = (await aisha(undefined, 200, 'services?compact=1')).records
  const privateDocs = mine.filter((r) => r.data.private === 'yes')
  assert.equal(privateDocs.length, 2)
  const file = privateDocs.find((r) => r.kind === 'file')
  assert(!file.data.attachment)
  assert((await aisha(undefined, 200, 'services?file=' + file.id)).attachment)
  const sharedList = (await erasyl(undefined, 200, shared)).records
  assert(!sharedList.some((r) => r.data.private === 'yes'))
  await erasyl(undefined, 404, shared + '&file=' + file.id)
  await erasyl({ id: file.id, remove: true }, 403, shared)
  await ali({}, 403, 'reset-demo')
  const group = async (body: any, status = 200) => {
    const response = await fetch(base + 'group', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    assert.equal(response.status, status)
    return response.json()
  }
  const { code } = await madina({ action: 'issue' }, 200, 'group')
  const { token } = await group({ action: 'join', code, symbol: 'Күн' })
  await group({ action: 'join', code, symbol: 'Күн' }, 400)
  const visible = await group({ action: 'refresh', code, token })
  assert(!visible.assigned && !visible.seats && !visible.children)
  await madina({ action: 'assign', symbol: 'Күн', child: 'ali' }, 200, 'group')
  const request = { code, token, action: 'help', request: crypto.randomUUID(), reason: 'pain', pain: 4 }
  await group(request)
  await group(request)
  assert.equal((await ali()).records.filter((r) => r.kind === 'help' && r.body.pain === 4).length, 1)
  await madina({ action: 'revoke' }, 200, 'group')
  await group({ code, token, action: 'refresh' }, 400)
  const board = async (who: any) => (await who(undefined, 200, 'community')).entries
  const send = { action: 'submit', kind: 'letter', theme: 'letter', text: 'Сәлем!', consent: true }
  await ali({ ...send, text: '8 (777) 555 11 22' }, 403, 'community')
  await ali({ ...send, text: 'hello.kz' }, 403, 'community')
  await ali(send, 200, 'community')
  const letter = (await board(ali))[0]
  assert.equal((await board(nur)).length, 0)
  assert.equal((await board(madina)).length, 0)
  await dana({ action: 'permit', id: letter.id }, 200, 'community')
  assert.equal((await board(nur)).length, 0)
  await madina({ action: 'publish', id: letter.id }, 200, 'community')
  assert.equal((await board(nur))[0].text, 'Сәлем!')
  await ali({ ...send, id: letter.id, text: 'Жаңа хат' }, 200, 'community')
  assert.equal((await board(nur)).length, 0)
  await nur({ action: 'block' }, 200, 'community')
  await ali(send, 403, 'community')
  await aisha(
    { action: 'submit', kind: 'post', theme: 'care', consent: true, text: 'Бірге кітап оқимыз.' },
    200,
    'community',
  )
  const post = (await board(aisha))[0]
  await madina({ action: 'publish', id: post.id }, 200, 'community')
  assert((await board(erasyl)).some((x) => x.id === post.id))
  assert(!(await board(nur)).some((x) => x.id === post.id))
  await erasyl({ action: 'flag', id: post.id }, 200, 'community')
  assert(!(await board(erasyl)).some((x) => x.id === post.id))
  const story = { kind: 'story', theme: 'spring', text: 'Көктем келді.' }
  await ali({ ...story, action: 'draft' }, 200, 'community')
  const { id } = (await board(ali)).find((x) => x.kind === 'story')
  for (const user of [nur, madina, dana]) assert(!(await board(user)).some((x) => x.id === id))
  await ali({ ...story, id, action: 'submit', consent: true }, 200, 'community')
  await dana({ action: 'permit', id }, 200, 'community')
  await madina({ action: 'publish', id }, 200, 'community')
  assert((await board(nur)).some((x) => x.id === id))
  await ali({ action: 'withdraw', id }, 200, 'community')
  assert(!(await board(nur)).some((x) => x.id === id))
  assert.equal((await board(ali)).find((x) => x.id === id).text, story.text)
  await ali({ action: 'discard', id }, 200, 'community')
  assert(!(await board(ali)).some((x) => x.id === id))
  await erasyl({ owner: own }, 200, 'leave')
  await erasyl(undefined, 403, shared)
})
