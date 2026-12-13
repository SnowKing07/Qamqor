import {AsyncLocalStorage} from 'node:async_hooks'
const context = new AsyncLocalStorage<any>()
import fs from 'node:fs'
import path from 'node:path'
import {DatabaseSync} from 'node:sqlite'

const dir = process.env.QAMQOR_DATA || (process.argv.includes('--demo')?'demo-data':'data')
fs.mkdirSync(dir,{recursive:true})
export const postgres = Boolean(process.env.DATABASE_URL)
const local = postgres ? null : new DatabaseSync(path.join(dir,'qamqor.sqlite'))
const prisma = postgres ? new (await import('@prisma/client')).PrismaClient() : null
local?.exec('PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000')
type Param = string | number | null
function pgSql(sql:string){let index=0; return sql.replace(/\?/g,()=>'$'+ ++index)}
export async function run(sql:string,...args:Param[]){
  if(local) return Number(local.prepare(sql).run(...args).changes)
  return (context.getStore() || prisma).$executeRawUnsafe(pgSql(sql),...args)
}
export async function rows(sql:string,...args:Param[]):Promise<any[]>{
  if(local) return local.prepare(sql).all(...args)
  return (context.getStore() || prisma).$queryRawUnsafe(pgSql(sql),...args)
}
export async function one(sql:string,...args:Param[]){return (await rows(sql,...args))[0]}
export async function transaction<T>(work:()=>Promise<T>):Promise<T>{
  if(!local)return prisma.$transaction((tx:any)=>context.run(tx,work),{timeout:60000})
  local.exec('BEGIN IMMEDIATE')
  try{const value=await work();local.exec('COMMIT');return value}
  catch(error){local.exec('ROLLBACK');throw error}
}
export async function insertMember(id:string,name:string,email:string,password:string):Promise<number>{
  if(local)return run('INSERT INTO members VALUES(?,?,?,?) ON CONFLICT(email) DO NOTHING',id,name,email,password)
  const database=context.getStore() || prisma
  const result=await database.member.createMany({data:[{id,name,email,password}],skipDuplicates:true})
  return result.count
}
export async function init(){
  const schema = fs.readFileSync(new URL('./schema.sql',import.meta.url),'utf8')
  for(const statement of schema.split(';').map(s=>s.trim()).filter(Boolean)) await run(statement)
}


export function createQueue(){
  let tail=Promise.resolve()
  return function ordered<T>(work:()=>Promise<T>){
    const next=tail.then(work)
    tail=next.then(()=>{},()=>{})
    return next
  }
}
