import {createServer} from 'node:net'
import {spawn} from 'node:child_process'
import {createInterface} from 'node:readline'

if(Number(process.versions.node.split('.')[0])<24){
  console.error('Qamqor requires Node.js 24 or newer. Found '+process.version)
  process.exit(1)
}
const check=process.argv.includes('--check')
// Keep the same local origin for offline lessons and accessibility settings.
const preferredPort=check?'0':await new Promise(resolve=>{
 const probe=createServer()
 probe.once('error',()=>resolve('0'))
 probe.listen(4915,'127.0.0.1',()=>probe.close(()=>resolve('4915')))
})
const child=spawn(process.execPath,['server/main.ts','--demo'],{
  env:{...process.env,DATABASE_URL:'',REDIS_URL:'',QAMQOR_SOURCE:'1',HOST:'127.0.0.1',PORT:preferredPort},stdio:['ignore','pipe','inherit']
})
const lines=createInterface({input:child.stdout})
let verified=false
for await(const line of lines){
  console.log(line)
  const match=/^Qamqor (http:\/\/127\.0\.0\.1:\d+)$/.exec(line)
  if(!match)continue
  try{
    const url=match[1]
    const page=await fetch(url)
    const me=await fetch(url+'/api/v1/me')
    if(!page.ok||!(await page.text()).includes('Qamqor')||!me.ok||!(await me.json()).today)throw Error('Startup check failed')
    verified=true
    if(check){console.log('Qamqor ready');child.kill();break}
    console.log('Keep this window open. If the browser stays closed, open '+url)
    const browser=spawn('rundll32.exe',['url.dll,FileProtocolHandler',url],{stdio:'ignore',windowsHide:true})
    browser.on('error',()=>console.log('Open '+url+' in your browser.'))
  }catch(error){console.error(error.message);child.kill();break}
}
process.exitCode=check&&verified?0:(child.exitCode??1)
