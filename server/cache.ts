import {day} from './care.ts'
let redis:any
if(process.env.REDIS_URL){
 try{const {createClient}=await import('redis');redis=createClient({url:process.env.REDIS_URL,socket:{reconnectStrategy:false}});redis.on('error',()=>{});await redis.connect()}catch{redis=null}
}
const key=(owner:string,n:number)=>'history:'+day()+':'+owner+':'+n
export async function cachedHistory(owner:string,n:number,read:()=>Promise<any[]>){
 if(!redis?.isReady)return read()
 try{const value=await redis.get(key(owner,n));if(value)return JSON.parse(value)}catch{}
 const records=await read();try{await redis.set(key(owner,n),JSON.stringify(records),{EX:30})}catch{}
 return records
}
export async function invalidate(owner:string){if(redis?.isReady)try{await redis.del([key(owner,7),key(owner,30)])}catch{}}

