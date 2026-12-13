import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'

process.env.DATABASE_URL=''
process.env.QAMQOR_DATA=mkdtempSync(join(tmpdir(),'qamqor-worker-'))
const {init,run,rows,transaction}=await import('../server/db.ts')
const {day,shift,tick,id,iso}=await import('../server/care.ts')

test('worker restores missed days and keeps one alert after a late mark',async()=>{
  await init()
  const yesterday=shift(day(),-1)
  const uid=id(),pid=id(),since=shift(yesterday,-2)
  await run('INSERT INTO members VALUES(?,?,?,?)',uid,'Демо','worker@example.test','unused')
  await run('INSERT INTO plans VALUES(?,?,?,?,?,?,?,?,?,?)',pid,uid,'Өлшеу','measure','',since,yesterday,'10:00','0,1,2,3,4,5,6',30)
  await run('INSERT INTO settings VALUES(?,?)','last_day',since)
  await transaction(tick)
  await transaction(tick)
  const list=await rows('SELECT e.id,e.day,a.created FROM events e JOIN alerts a ON e.id=a.event WHERE e.plan=? ORDER BY e.day',pid)
  assert.deepEqual(list.map(e=>e.day),[since,shift(since,1),yesterday])
  const completed=iso()
  await run('UPDATE events SET done=? WHERE id=?',completed,list[2].id)
  await transaction(tick)
  const [entry]=await rows('SELECT a.created,e.done FROM alerts a JOIN events e ON a.event=e.id WHERE e.id=?',list[2].id)
  assert.equal(entry.created,list[2].created)
  assert.equal(entry.done,completed)
})

test('mail preview respects subscription, revocation and repeated processing',async()=>{
 delete process.env.SMTP_URL
 const {deliver,subscribe,mailSettings}=await import('../server/mail.ts')
 const owner=id(),helper=id(),plan=id(),event=id()
 for(const member of [owner,helper])await run('INSERT INTO members VALUES(?,?,?,?)',member,'Demo',member+'@example.test','unused')
 await run('INSERT INTO family VALUES(?,?)',owner,helper)
 await subscribe(helper,true)
 await run('INSERT INTO plans VALUES(?,?,?,?,?,?,?,?,?,?)',plan,owner,'Task','measure','',day(),null,'09:00','once',0)
 await run('INSERT INTO events(id,plan,owner,day,due,deadline) VALUES(?,?,?,?,?,?)',event,plan,owner,day(),iso(),iso())
 await run('INSERT INTO alerts VALUES(?,?)',event,iso())
 await run('DELETE FROM family WHERE owner=? AND helper=?',owner,helper)
 await deliver()
 assert.equal((await mailSettings(helper)).last,undefined)
 await run('INSERT INTO family VALUES(?,?)',owner,helper)
 await deliver();await deliver()
 assert.equal((await rows('SELECT event FROM mail_receipts WHERE member=?',helper)).length,1)
 assert.ok((await mailSettings(helper)).text)
 await subscribe(helper,false)
 assert.equal((await mailSettings(helper)).enabled,false)
})

test('agenda projects recurrence without creating future history; report preserves measured values',async()=>{
 const {agenda}=await import('../server/agenda.ts')
 const {report}=await import('../client/review.js')
 const uid=id(),pid=id(),tomorrow=shift(day(),1)
 await run('INSERT INTO members VALUES(?,?,?,?)',uid,'Demo',uid+'@example.test','unused')
 await run('INSERT INTO plans VALUES(?,?,?,?,?,?,?,?,?,?)',pid,uid,'Өлшеу','measure','',tomorrow,null,'08:30','once',30)
 const week=await agenda(uid,0)
 assert.equal(week.length,7)
 assert.deepEqual(week.map(d=>d.items.length),[0,1,0,0,0,0,0])
 assert.equal((await agenda(uid,7))[0].date,shift(day(),7))
 assert.deepEqual(await rows('SELECT id FROM events WHERE owner=?',uid),[])
 const stamp=iso(), record={kind:'measure',done:stamp,due:stamp,day:day(),title:'Қысым',result:'120/80'}
 const html=report([record],'Айша',day(),7,{esc:String,time:()=> '08:30',label:{done:'Орындалды'},stat:()=> 'done'})
 assert.match(html,/120\/80/);assert.match(html,/Қысым/);assert.match(html,/Айша/)
})

test('CSV preserves Kazakh, quotes and local time and treats formulas as text',async()=>{
 const {csv}=await import('../client/exports.js')
 const data=csv([{day:'2026-11-25',due:'2026-11-24T19:30:00Z',title:'Қысым; "тест"',result:'=1+2'}],{stat:()=>'wait',label:{wait:'Күтілуде'},time:()=>'00:30'})
 assert.ok(data.includes('"Қысым; ""тест"""'))
 assert.ok(data.includes('"2026-11-25 00:30"'))
 assert.ok(data.includes('"\'=1+2"'))
})

test('slow SMTP leaves the database queue free; retries respect permission and subscription', {timeout:5000}, async()=>{
 const {deliver,subscribe}=await import('../server/mail.ts')
 const {createQueue,one}=await import('../server/db.ts')
 const queue=createQueue()
 const owner=id(),slow=id(),refused=id(),plan=id(),event=id()
 for(const member of [owner,slow,refused])await run('INSERT INTO members VALUES(?,?,?,?)',member,'Demo',member+'@example.test','unused')
 for(const member of [slow,refused]){
   await run('INSERT INTO family VALUES(?,?)',owner,member)
   await subscribe(member,true)
 }
 await run('INSERT INTO plans VALUES(?,?,?,?,?,?,?,?,?,?)',plan,owner,'Task','measure','',day(),null,'09:00','once',0)
 await run('INSERT INTO events(id,plan,owner,day,due,deadline) VALUES(?,?,?,?,?,?)',event,plan,owner,day(),iso(),iso())
 await run('INSERT INTO alerts VALUES(?,?)',event,iso())
 let release!:()=>void,started!:()=>void
 const wait=new Promise<void>(resolve=>release=resolve)
 const sending=new Promise<void>(resolve=>started=resolve)
 const batch=deliver(queue,async entry=>{
   if(entry.member===refused)throw Object.assign(Error('temporary rejection'),{responseCode:451})
   started();await wait
 })
 await sending
 await queue(()=>run("UPDATE events SET result='checked' WHERE id=?",event))
 release();await batch
 assert.equal((await one('SELECT result FROM events WHERE id=?',event)).result,'checked')
 assert.ok(await one('SELECT sent FROM mail_receipts WHERE member=? AND event=?',slow,event))
 const job=await one('SELECT * FROM mail_jobs WHERE member=? AND event=?',refused,event)
 assert.equal(job.state,'retry');assert.ok(job.next_at>iso())
 let attempts=0
 const count=async()=>{attempts++}
 await deliver(queue,count);assert.equal(attempts,0)
 await run("UPDATE mail_jobs SET next_at='' WHERE member=? AND event=?",refused,event)
 await run('DELETE FROM family WHERE owner=? AND helper=?',owner,refused)
 await deliver(queue,count);assert.equal(attempts,0)
 await run('INSERT INTO family VALUES(?,?)',owner,refused)
 await deliver(queue,count);assert.equal(attempts,1)
 await deliver(queue,count);assert.equal(attempts,1)
})
