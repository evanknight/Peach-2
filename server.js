import {createServer} from 'node:http'
import {mkdirSync,readFileSync,renameSync,writeFileSync} from 'node:fs'
import {handler} from './api/social.js'
export function server(dir='.data'){
 mkdirSync(dir,{recursive:true,mode:0o700})
 const path=dir+'/social.json'
 const storage={
  read(){try{return readFileSync(path,'utf8')}catch(e){if(e.code==='ENOENT')return null;throw e}},
  save(old,next){
   if(this.read()!==old)return false
   writeFileSync(path+'.tmp',next,{mode:0o600,flush:true})
   renameSync(path+'.tmp',path);return true
  }
 }
 return createServer((req,res)=>{
  const url=req.url.split('?')[0]
  if(url==='/api/social')return handler(req,res,storage)
  try{
   if(!/^\/(assets\/)?[\w.-]*$/.test(url))throw Error()
   const file=url==='/'?'/index.html':url
   const content=readFileSync('public'+file)
   res.setHeader('Content-Type',({html:'text/html',js:'text/javascript',css:'text/css',jpg:'image/jpeg',ttf:'font/ttf',gif:'image/gif'})[file.split('.').pop()]||'text/plain')
   res.end(content)
  }catch{res.writeHead(404);res.end()}
 })
}
if(import.meta.main)server().listen(3000,'127.0.0.1',()=>console.log('http://127.0.0.1:3000'))
