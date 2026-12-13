import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import {init,transaction,postgres,run,createQueue} from './db.ts'
import {setupAuth} from './auth.ts'
import {api,Problem} from './api.ts'
import {tick} from './care.ts'
import {deliver} from './mail.ts'
import {seed} from './seed.ts'
const port=Number(process.env.PORT||4173)
await init();await setupAuth()
if(process.argv.includes('--demo'))await transaction(seed)
const ordered=createQueue()
await run("UPDATE mail_jobs SET state='unknown' WHERE state='sending'")
await transaction(tick)
setInterval(()=>ordered(()=>transaction(tick)).catch(e=>console.error('Calendar:',e.message)),15000).unref()
let mailBusy=false
setInterval(async()=>{if(mailBusy)return;mailBusy=true;try{await deliver(ordered)}catch{console.error('Mail delivery pending')}finally{mailBusy=false}},30000).unref()
const mime:Record<string,string>={'.webm':'video/webm','.webmanifest':'application/manifest+json','.png':'image/png','.js':'text/javascript','.css':'text/css','.html':'text/html','.svg':'image/svg+xml','.woff2':'font/woff2'}
const built=!process.env.QAMQOR_SOURCE && fs.existsSync('dist/index.html')
async function handle(req:any,res:any){
 try{
 const u=new URL(req.url,'http://localhost')
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-src 'self' blob:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'")
 if(u.pathname.startsWith('/api/v1/')){
 res.setHeader('Cache-Control','no-store');res.setHeader('Content-Type','application/json; charset=utf-8')
 let body:any={}
 if(!['GET','HEAD'].includes(req.method)){
 if(req.headers.origin && req.headers.origin!==(process.env.PUBLIC_ORIGIN||'http://'+req.headers.host))throw new Problem(403,'Сұрау қабылданбады')
 if(!/^application\/json\b/.test(req.headers['content-type']||''))throw new Problem(415,'JSON қажет')
 const chunks=[];let size=0;for await(const c of req){size+=c.length;if(size>(u.pathname==='/api/v1/services'?2800000:320000))throw new Problem(413,'Мәтін тым ұзақ');chunks.push(c)}
 try{body=JSON.parse(Buffer.concat(chunks).toString()||'{}');if(!body||Array.isArray(body)||typeof body!=='object')throw Error()}catch{throw new Problem(400,'JSON қате')}
 }
 const action=()=>api(req,res,u,body)
 const result=await ordered(()=>req.method==='GET'?action():transaction(action))
 res.end(JSON.stringify(result));return
 }
 if(req.method!=='GET')throw new Problem(405,'Әдіс қолжетімсіз')
 const root=path.resolve(built?'dist':'client')
 const asset=u.pathname.includes('.')?u.pathname.slice(1):'index.html'
 const file=path.resolve(root,asset)
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())throw new Problem(404,'Табылмады')
 res.setHeader('Content-Type',(mime[path.extname(file)]||'application/octet-stream')+'; charset=utf-8');fs.createReadStream(file).pipe(res)
 }catch(e:any){res.statusCode=e instanceof Problem?e.status:500;if(res.statusCode===500)console.error(e);res.end(JSON.stringify({error:res.statusCode===500?'Сервер қатесі':e.message}))}
}
let listener:any=handle
if(postgres || built){const {default:express}=await import('express');const app=express();app.disable('x-powered-by');app.use(handle);listener=app}
const host=process.env.HOST||'127.0.0.1'
const server=http.createServer(listener)
server.listen(port,host,()=>console.log('Qamqor http://'+host+':'+(server.address() as {port:number}).port))

