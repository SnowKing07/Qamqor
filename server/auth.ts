import {randomBytes,createHmac,timingSafeEqual,scryptSync} from 'node:crypto'
import {one,run} from './db.ts'
import {id,iso} from './care.ts'
let secret:string
export async function setupAuth(){
 await run("INSERT INTO settings(name,value) VALUES('secret',?) ON CONFLICT(name) DO NOTHING",randomBytes(48).toString('hex'))
 secret=(await one("SELECT value FROM settings WHERE name='secret'")).value
}
export function hash(password:string,salt=randomBytes(16).toString('hex')){return salt+'.'+scryptSync(password,salt,48).toString('hex')}
export function matches(password:string,stored:string){return timingSafeEqual(Buffer.from(hash(password,stored.split('.')[0])),Buffer.from(stored))}
const sign=(s:string)=>createHmac('sha256',secret).update(s).digest('base64url')
const json=(x:unknown)=>Buffer.from(JSON.stringify(x)).toString('base64url')
export async function session(member:string){
 const sid=id(),exp=Math.floor(Date.now()/1000)+7*86400
 await run('INSERT INTO sessions VALUES(?,?,?)',sid,member,new Date(exp*1000).toISOString())
 const body=json({alg:'HS256',typ:'JWT'})+'.'+json({sub:member,jti:sid,exp})
 return body+'.'+sign(body)
}
export async function identity(token=''){
 try{
 const [h,p,s]=token.split('.')
 if(!s || s.length!==43 || !timingSafeEqual(Buffer.from(s),Buffer.from(sign(h+'.'+p))))return
 const payload=JSON.parse(Buffer.from(p,'base64url').toString())
 return one('SELECT m.id,m.name,m.email,s.id AS sid FROM sessions s JOIN members m ON s.member=m.id WHERE s.id=? AND s.member=? AND s.expires>?',payload.jti,payload.sub,iso())
 }catch{return}
}

