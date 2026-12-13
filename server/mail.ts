import {one,rows,run,transaction,createQueue} from './db.ts'
import {iso} from './care.ts'

export const mailText='Отбасы күнделігінде жаңа хабарлама бар. Толығырақ Qamqor ішіндегі «Отбасы» бөлімінен қараңыз.'
export const preview=process.argv.includes("--demo")||!process.env.SMTP_URL
let transport:any
export async function mailSettings(member:string){
 const setting=await one('SELECT since FROM mail_preferences WHERE member=?',member)
 const last=await one("SELECT sent FROM mail_receipts WHERE member=? AND mode='preview' ORDER BY sent DESC LIMIT 1",member)
 return {enabled:Boolean(setting),preview,last:last?.sent,text:last?mailText:null}
}
export async function subscribe(member:string,enabled:boolean){
 if(enabled)await run('INSERT INTO mail_preferences VALUES(?,?) ON CONFLICT(member) DO NOTHING',member,iso())
 else await run('DELETE FROM mail_preferences WHERE member=?',member)
}
type Recipient = {member:string; event:string; email:string; attempts:number}
type Queue = <T>(work:()=>Promise<T>)=>Promise<T>
const eligible = `SELECT a.event,m.id AS member,m.email,COALESCE(j.attempts,0) AS attempts
 FROM alerts a JOIN events e ON e.id=a.event JOIN family f ON f.owner=e.owner
 JOIN members m ON m.id=f.helper JOIN mail_preferences pref ON pref.member=m.id
 LEFT JOIN mail_receipts r ON r.event=a.event AND r.member=m.id
 LEFT JOIN mail_jobs j ON j.event=a.event AND j.member=m.id
 WHERE a.created>=pref.since AND e.done IS NULL AND r.event IS NULL
 AND (j.event IS NULL OR (j.state='retry' AND j.next_at<=?))`

async function send(entry:Recipient){
 if(preview)return
 if(!process.env.SMTP_FROM)throw Object.assign(Error('Missing sender'),{code:'ECONFIG'})
 transport??=(await import('nodemailer')).default.createTransport(process.env.SMTP_URL)
 await transport.sendMail({from:process.env.SMTP_FROM,to:{name:'',address:entry.email},
   subject:'Qamqor · Отбасы',text:mailText,messageId:'<'+entry.event+'.'+entry.member+'@qamqor.local>'})
}

export async function deliver(queue:Queue=createQueue(), transmit=send){
 const candidates=await queue(()=>rows(eligible+' ORDER BY a.created,m.id LIMIT 10',iso()))
 await Promise.all(candidates.map(async candidate=>{
   const entry:Recipient|undefined=await queue(()=>transaction(async()=>{
     const current=await one(eligible+' AND a.event=? AND m.id=?',iso(),candidate.event,candidate.member)
     if(!current)return
     const claimed=await run(`INSERT INTO mail_jobs(member,event,state,attempts,next_at) VALUES(?,?,'sending',1,?)
       ON CONFLICT(member,event) DO UPDATE SET state='sending',attempts=mail_jobs.attempts+1
       WHERE mail_jobs.state='retry' AND mail_jobs.next_at<=?`,current.member,current.event,iso(),iso())
     if(claimed)return {...current,attempts:Number(current.attempts)+1}
   }))
   if(!entry)return
   try{
     await transmit(entry)
   }catch(error:any){
     const refused=Number(error?.responseCode)
     const temporary=(refused>=400 && refused<500)||['ECONFIG','EDNS','ECONNECTION','ECONNREFUSED'].includes(error?.code)
     const state=temporary && entry.attempts<6?'retry':(refused>=500||temporary?'failed':'unknown')
     const next=new Date(Date.now()+60000*2**Math.min(entry.attempts-1,5)).toISOString()
     await queue(()=>run('UPDATE mail_jobs SET state=?,next_at=? WHERE member=? AND event=?',state,next,entry.member,entry.event))
     return
   }
   await queue(()=>transaction(async()=>{
     await run('INSERT INTO mail_receipts VALUES(?,?,?,?) ON CONFLICT DO NOTHING',entry.member,entry.event,iso(),preview?'preview':'smtp')
     await run('DELETE FROM mail_jobs WHERE member=? AND event=?',entry.member,entry.event)
   }))
 }))
}