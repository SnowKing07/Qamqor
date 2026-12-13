// Run inside the Compose app container against the isolated examination database.
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {PrismaClient} from '@prisma/client'
import {createClient} from 'redis'
const db=new PrismaClient()
const cache=createClient({url:process.env.REDIS_URL,socket:{reconnectStrategy:false}})
const base='http://127.0.0.1:4173'
const email=randomUUID()+'@example.test'
let cookie='',owner, key
async function request(endpoint,method='GET',body){
  const response=await fetch(base+'/api/v1/'+endpoint,{method,headers:{Cookie:cookie,'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)})
  assert.equal(response.status,200,endpoint)
  cookie=response.headers.get('set-cookie')?.split(';')[0]||cookie
  return response.json()
}
try{
  await cache.connect()
  const html=await (await fetch(base)).text()
  assert.match(html,/\/assets\/[^"]+\.js/)
  await request('register','POST',{name:'Тексеру',email,password:randomUUID()})
  const me=await request('me')
  owner=me.user.id
  const plan=await request('plans','POST',{title:'Өлшеу',kind:'measure',clock:'00:00',note:'',start_day:me.today,days:'once',grace:0})
  const event=await db.event.findFirstOrThrow({where:{owner,plan:plan.id}})
  assert.equal(event.done,null)
  key='history:'+me.today+':'+owner+':7'
  await request('history?period=7')
  assert.equal(JSON.parse(await cache.get(key))[0].id,event.id)
  await request('events/'+event.id,'PATCH',{done:true,result:'сынақ'})
  assert.equal(await cache.exists(key),0)
  assert.equal((await request('history?period=7'))[0].result,'сынақ')
  assert.equal((await db.event.findUniqueOrThrow({where:{id:event.id}})).result,'сынақ')
  console.log('React build, API, Prisma/PostgreSQL and Redis cache checks passed')
}finally{
  if(owner){
    await db.$transaction([
      db.alert.deleteMany({where:{occurrence:{owner}}}),db.event.deleteMany({where:{owner}}),
      db.plan.deleteMany({where:{owner}}),db.session.deleteMany({where:{member:owner}}),db.member.delete({where:{id:owner}})
    ])
  }
  if(cache.isReady){if(key)await cache.del(key);await cache.quit()}
  await db.$disconnect()
}
