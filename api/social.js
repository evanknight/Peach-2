import {randomBytes,createHash} from 'node:crypto'

import {empty,person,change,check,view} from '../public/model.js'
const random=()=>randomBytes(32).toString('hex')
const digest=s=>createHash('sha256').update(s).digest('hex')
async function redis(...args){
 // Keep credentials paired with their endpoint. Prefer the original configuration.
 const env=process.env
 const legacy=env.UPSTASH_REDIS_REST_URL && env.UPSTASH_REDIS_REST_TOKEN
 const url=legacy?env.UPSTASH_REDIS_REST_URL:env.KV_REST_API_URL
 const token=legacy?env.UPSTASH_REDIS_REST_TOKEN:env.KV_REST_API_TOKEN
 if(!url || !token)throw Error('Storage unavailable')
 const res=await fetch(url,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(args)})
 const data=await res.json()
 if(!res.ok||data.error)throw Error('Storage unavailable')
 return data.result
}
const key='peach:v1'
const remote={
 read:()=>redis('GET',key),
 save:(old,next)=>redis('EVAL',"if (redis.call('GET',KEYS[1]) or '') ~= ARGV[1] then return 0 end redis.call('SET',KEYS[1],ARGV[2]); return 1",1,key,old||'',next)
}
export default function social(req,res){return handler(req,res,remote)}
export async function handler(req,res,storage){
 res.setHeader('Cache-Control','no-store')
 res.setHeader('Content-Type','application/json')
 const send=(data,status=200)=>{res.statusCode=status;res.end(JSON.stringify(data))}
 try{
  check(req.method==='POST'&&req.headers['x-peach']==='1'&&(!req.headers.origin||new URL(req.headers.origin).host===req.headers.host),'Invalid request')
  let body=req.body
  if(body===undefined){
   let parts=[],size=0
   for await(const part of req){size+=part.length;check(size<1500000);parts.push(part)}
   body=Buffer.concat(parts).toString()
  }
  if(typeof body==='string')body=JSON.parse(body)
  const {action,name,invite,secret}=body
  const token=digest(req.headers.cookie?.match(/(?:^|; *)peach=([a-f0-9]{64})/)?.[1]||'')
  for(let attempt=0;attempt<4;attempt++){
   const old=await storage.read()
   const db=old?JSON.parse(old):{...empty(),accounts:[],sessions:[],invites:[]}
   const now=Date.now()
   db.sessions=db.sessions.filter(s=>s.until>now)
   let id=db.sessions.find(s=>s.token===token)?.id,cookie,issued
   if(id&&body.expected&&id!==body.expected)return send({error:'Account changed'},409)
   if(action==='state')return send(id?view(db,id):null)
   if(['login','signup','rotate'].includes(action)){
    if(action==='signup'){
     check(typeof name==='string'&&name.trim()&&name.length<=35,'Enter your name')
     const index=typeof invite==='string'?db.invites.indexOf(digest(invite.trim())):-1
     check(index>=0,'Invalid or already used invite')
     db.invites.splice(index,1)
     id=(name.toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,16)||'peach')+'_'+random().slice(0,8)
     db.users.push(person(id,name.trim()))
     issued=random()
     db.accounts.push({id,hash:digest(issued)})
    }else if(action==='login'){
     id=typeof secret==='string'&&db.accounts.find(a=>a.hash===digest(secret.trim()))?.id
     check(id,'Incorrect sign-in key')
    }else{
     check(id,'Sign in again')
     issued=random()
     db.accounts.find(a=>a.id===id).hash=digest(issued)
     db.sessions=db.sessions.filter(s=>s.id!==id)
    }
    cookie=random()
    db.sessions=db.sessions.filter(s=>s.token!==token)
    const previous=db.sessions.filter(s=>s.id===id)
    if(previous.length>=8)db.sessions.splice(db.sessions.indexOf(previous[0]),1)
    db.sessions.push({id,token:digest(cookie),until:now+604800000})
   }else if(action==='logout'){
    if(!id)return send(null)
    db.sessions=db.sessions.filter(s=>s.token!==token);cookie='';id=null
   }else{
    if(!id)return send({error:'Sign in again'},401)
    change(db,id,body)
   }
   const next=JSON.stringify(db)
   check(Buffer.byteLength(next)<(['post','profile','like','comment','gesture','request'].includes(action)?2850000:3000000),'Preview storage full. Remove large posts.')
   const result=id?{...view(db,id),issued}:null
   if(await storage.save(old,next)){
    if(cookie!==undefined)res.setHeader('Set-Cookie','peach='+cookie+'; Path=/; HttpOnly; SameSite=Strict; Max-Age='+(cookie?604800:0)+(storage===remote?'; Secure':''))
    return send(result)
   }
  }
  send({error:'Busy, retry'},409)
 }catch(e){send({error:e instanceof RangeError?e.message:'Server unavailable'},e instanceof RangeError?400:503)}
}
