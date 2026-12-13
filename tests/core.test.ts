import {test,after} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
const directory=fs.mkdtempSync(path.join(os.tmpdir(),'qamqor-test-'))
process.env.QAMQOR_DATA=directory
const {status,occurs,day}=await import('../server/care.ts')
test('late, pending and boundary statuses',()=>{
 const deadline='2026-11-24T09:00:00.000Z'
 assert.equal(status({deadline},deadline),'wait')
 assert.equal(status({deadline},'2026-11-24T09:00:01.000Z'),'miss')
 assert.equal(status({deadline,done:deadline}),'done')
 assert.equal(status({deadline,done:'2026-11-24T09:01:00.000Z'}),'late')
})
test('recurrence and local midnight',()=>{
 assert.equal(day(Date.parse('2026-11-24T19:30Z')),'2026-11-25')
 const p={start_day:'2026-11-23',days:'1,3'}
 assert.equal(occurs(p,'2026-11-23'),true);assert.equal(occurs(p,'2026-11-24'),false)
 assert.equal(occurs({...p,days:'once'},'2026-11-25'),false)
})
test('two accounts, invitations, marks, history, revocation and logout',async()=>{
 const child=spawn(process.execPath,['server/main.ts','--demo'],{env:{...process.env,PORT:'0',DATABASE_URL:'',REDIS_URL:'',QAMQOR_DATA:path.join(directory,'server')},stdio:['ignore','pipe','pipe']})
 try{
 const base=await new Promise<string>((resolve,reject)=>{let out='';child.stdout.on('data',d=>{out+=d;const port=out.match(/127\.0\.0\.1:(\d+)/);if(port)resolve('http://127.0.0.1:'+port[1]+'/api/v1/')});child.once('exit',code=>reject(Error('server exit '+code)));child.stderr.on('data',()=>{})})
 async function call(route:string,method='GET',body:any={},cookie=''){const r=await fetch(base+route,{method,headers:{'Content-Type':'application/json',Cookie:cookie},body:method==='GET'?undefined:JSON.stringify(body)});return {code:r.status,data:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0]||''}}
 const a=(await call('login','POST',{email:'aisha@qamqor.demo',password:'Qamqor2026'})).cookie
 const b=(await call('register','POST',{email:'family@example.test',password:'Family123',name:'Family'})).cookie
 const uid=(await call('me','GET',{},a)).data.user.id,bid=(await call('me','GET',{},b)).data.user.id
 assert.equal((await call('today?owner='+uid,'GET',{},b)).code,403)
 assert.equal((await call('agenda?owner='+uid,'GET',{},b)).code,403)
 const invite=(await call('invite','POST',{},a)).data
 assert.equal((await call('join','POST',invite,b)).code,200);assert.equal((await call('join','POST',invite,b)).code,400)
 const plan={title:'Test measurement',kind:'measure',clock:'00:00',note:'',start_day:day(),days:'once',grace:0}
 const pid=(await call('plans?owner='+uid,'POST',plan,b)).data.id
 const recurring={...plan,days:'0,1,2,3,4,5,6',clock:'09:00',title:'Versioned'}
 const original=(await call('plans?owner='+uid,'POST',recurring,b)).data.id
 const effective=new Date(Date.parse(day()+'T12:00Z')+3*86400000).toISOString().slice(0,10)
 const change=await call('plans/'+original+'?owner='+uid,'PUT',{...recurring,start_day:effective,clock:'10:00'},b)
 assert.equal(change.code,200)
 const agenda=(await call('agenda?owner='+uid,'GET',{},b)).data
 for(let index=1;index<7;index++)assert.deepEqual(agenda[index].items.filter((x:any)=>x.title==='Versioned').map((x:any)=>x.clock),[index<3?'09:00':'10:00'])
 const active=(await call('plans?owner='+uid,'GET',{},b)).data.find((p:any)=>p.title==='Versioned')
 assert.equal((await call('plans/'+active.id+'?owner='+uid,'PUT',{...recurring,start_day:effective,clock:'11:00'},b)).code,200)
 const corrected=(await call('agenda?owner='+uid,'GET',{},b)).data
 for(let index=1;index<7;index++)assert.deepEqual(corrected[index].items.filter((x:any)=>x.title==='Versioned').map((x:any)=>x.clock),[index<3?'09:00':'11:00'])
 const e=(await call('today','GET',{},a)).data.find((x:any)=>x.plan===pid);assert.ok(e)
 assert.equal((await call('events/'+e.id+'?owner='+uid,'PATCH',{done:true},b)).code,403)
 for(let i=0;i<2;i++)assert.equal((await call('events/'+e.id,'PATCH',{done:true,result:'120/80'},a)).code,200)
 const history=(await call('history?owner='+uid,'GET',{},b)).data.filter((x:any)=>x.id===e.id);assert.equal(history.length,1);assert.equal(history[0].result,'120/80')
 const m={metric:'pressure',reading:121,second_value:79,measured_at:new Date(Date.now()-3600000).toISOString()}
 for(let i=0;i<2;i++)assert.equal((await call('events/'+e.id,'PATCH',{done:true,measurement:m},a)).code,200)
 assert.equal((await call('events/'+e.id,'PATCH',{done:true,measurement:{...m,second_value:null}},a)).code,400)
 const rows=(await call('history?owner='+uid,'GET',{},b)).data.filter((x:any)=>x.id===e.id)
 assert.equal(rows.length,1);assert.equal(rows[0].result,'121/79 мм сын. бағ.');assert.equal(rows[0].measured_at,m.measured_at)
 const {report}=await import('../client/review.js'),{csv}=await import('../client/exports.js')
 const helpers={esc:String,time:(v:string)=>v,label:{done:'ok'},stat:()=>'done'}
 assert.ok(report(rows,'Test',day(),7,helpers).includes('#reading-'+e.id))
 assert.ok(csv(rows,helpers).includes(';"121";"79";"мм сын. бағ."'))
 await call('events/'+e.id,'PATCH',{done:false},a)
 assert.equal((await call('today','GET',{},a)).data.find((x:any)=>x.id===e.id).metric,null)
 assert.equal((await call('today','GET',{},a)).data.find((x:any)=>x.id===e.id).done,null)
 assert.equal((await call('plans/'+pid+'?owner='+uid,'DELETE',{},b)).code,200)
 assert.ok((await call('history','GET',{},a)).data.find((x:any)=>x.id===e.id))
 assert.ok((await call('family','GET',{},b)).data.alerts.length)
 await call('revoke','POST',{helper:bid},a);assert.equal((await call('history?owner='+uid,'GET',{},b)).code,403)
 await call('logout','POST',{},a);assert.equal((await call('today','GET',{},a)).code,401)
 }finally{const exit=once(child,'exit');child.kill();await exit}
})
test('shared clock boundaries and lost acknowledgement',async()=>{
 const {eventStatus,saveMark}=await import('../client/event-state.js')
 const due='2026-12-01T09:00:00Z', deadline='2026-12-01T09:30:00Z'
 for(const [now,expected] of [['2026-12-01T08:59:59Z','wait'],[due,'due'],[deadline,'due'],['2026-12-01T09:30:01Z','miss']]){
   assert.equal(eventStatus({due,deadline},now),expected)
 }
 const lost=async()=>{throw TypeError('offline')}
 await saveMark(lost,async()=>({done:due,result:'120/80'}),{done:true,result:'120/80'})
 await assert.rejects(saveMark(lost,async()=>({done:null}),{done:true}),/қайта/)
 await assert.rejects(saveMark(lost,lost,{done:true}),/Байланыс/)
})
