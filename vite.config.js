import {copyFileSync,readdirSync} from 'node:fs'
import {defineConfig} from 'vite'
export default defineConfig({root:'client',plugins:[{name:'offline-lessons',closeBundle(){for(const name of readdirSync('client').filter(f=>/^(scenes\.png|greeting-|learn|locale|lessons-worker|care\.(css|png)|style\.css|noto-sans|.*-LICENSE)/.test(f)))copyFileSync('client/'+name,'dist/'+name)}},{name:'react-entry',transformIndexHtml:{order:'pre',handler:html=>html.replace('src="/offline.js"','src="/App.tsx"')}}],build:{outDir:'../dist',emptyOutDir:true}})
