import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash,randomBytes} from 'node:crypto'
import {mkdtempSync,rmSync,readFileSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {server} from './server.js'
import {empty} from './public/model.js'

async function fixture(t){
 const dir=mkdtempSync(join(tmpdir(),'peach-test-'))
 const codes=Array.from({length:3},()=>randomBytes(24).toString('hex'))
 const path=join(dir,'social.json')
 writeFileSync(path,JSON.stringify({...empty(),invites:codes.map(c=>createHash('sha256').update(c).digest('hex')),accounts:[],sessions:[]}))
 let app
 function restart(){
  app?.close()
  app=server(dir).listen(0,'127.0.0.1')
  return new Promise(resolve=>app.once('listening',resolve))
 }
 await restart()
 t.after(()=>{app.close();rmSync(dir,{recursive:true})})
 function client(){
  let cookie=''
  return async(action,fields={},status=200,extra={})=>{
   const r=await fetch('http://127.0.0.1:'+app.address().port+'/api/social',{method:'POST',headers:{cookie,'x-peach':'1','Content-Type':'application/json',...extra},body:JSON.stringify({action,...fields})})
   assert.equal(r.status,status)
   const header=r.headers.get('set-cookie')
   if(header){
    assert.match(header,/HttpOnly; SameSite=Strict/)
    cookie=header.split(';')[0]
   }
   return r.json()
  }
 }
 return {client,codes,path,restart}
}
test('invite redemption is atomic, checks origin, and discards invite and key plaintext',async t=>{
 const {client,codes,path}=await fixture(t)
 const body={name:'Tester A',invite:codes[0]}
 await client()('signup',body,400,{origin:'https://other.example'})
 await client()('signup',{...body,invite:'wrong'},400)
 await client()('signup',{...body,name:' '},400)
 const results=await Promise.allSettled([client()('signup',body),client()('signup',body)])
 assert.equal(results.filter(r=>r.status==='fulfilled').length,1)
 const key=results.find(r=>r.value).value.issued
 assert.equal(key.length,64)
 const file=readFileSync(path,'utf8')
 assert.ok(!file.includes(key)&&!file.includes(codes[0]))
 await client()('signup',body,400)
})
test('persistent sessions, key rotation, logout and revocation',async t=>{
 const {client,codes,restart}=await fixture(t)
 const a=client(),b=client()
 const {id,issued}=await a('signup',{name:'Tester A',invite:codes[0]})
 await restart()
 assert.equal((await a('state')).id,id)
 await b('login',{secret:issued})
 const rotated=await a('rotate')
 assert.equal(await b('state'),null)
 await b('login',{secret:issued},400)
 await b('login',{secret:rotated.issued})
 await b('logout')
 assert.equal(await b('state'),null)
 await b('post',{text:'hi'},401)
})
test('only accepted friends can read or interact, including after restart and removal',async t=>{
 const {client,codes,restart}=await fixture(t)
 const a=client(),b=client(),c=client()
 const [one,two]=await Promise.all([a,b,c].map((call,i)=>call('signup',{name:'Person '+i,invite:codes[i]})))
 const post=(await a('post',{text:'private'})).posts[0].id
 await b('request',{to:one.id})
 assert.deepEqual((await b('state')).posts,[])
 await b('accept',{to:one.id},400)
 await a('accept',{to:two.id})
 await b('comment',{post,text:'hello'})
 await b('like',{post})
 await b('gesture',{to:one.id,text:'👋'})
 await restart()
 const data=await a('state')
 assert.equal(data.posts[0].comments[0].text,'hello')
 assert.deepEqual(data.posts[0].likes,[two.id])
 assert.equal(data.events[0].msg,'sent you 👋')
 const stranger=await c('state')
 assert.deepEqual(stranger.posts,[])
 assert.deepEqual(stranger.events,[])
 assert.ok(!JSON.stringify(stranger).includes(one.issued))
 for(const action of ['comment','like','delete'])await c(action,{post,text:'no'},400)
 await b('delete',{post},400)
 await a('remove',{to:two.id})
 assert.deepEqual((await b('state')).posts,[])
 await b('comment',{post,text:'no'},400)
 await a('delete',{post})
})
test('stale tabs cannot post as a different account and sessions expire',async t=>{
 const {client,codes,path}=await fixture(t)
 const a=client()
 await a('signup',{name:'Sam',invite:codes[0]})
 await a('post',{expected:'other',text:'oops'},409)
 const db=JSON.parse(readFileSync(path))
 db.sessions[0].until=Date.now()-1
 writeFileSync(path,JSON.stringify(db))
 assert.equal(await a('state'),null)
 await a('post',{text:'no'},401)
})
test('Vercel handler uses secure cookies and retries a conflicting Upstash write',async t=>{
 const {default:social}=await import('./api/social.js')
 const original=process.env
 t.after(()=>{process.env=original})
 process.env={KV_REST_API_URL:'https://kv.invalid',KV_REST_API_TOKEN:'test-only'}
 const invite=randomBytes(24).toString('hex')
 let value=JSON.stringify({...empty(),sessions:[],accounts:[],invites:[createHash('sha256').update(invite).digest('hex')]})
 let attempts=0
 t.mock.method(globalThis,'fetch',async(url,options)=>{
  assert.equal(url,'https://kv.invalid')
  assert.equal(options.headers.Authorization,'Bearer test-only')
  const [op,keyOrLua,count,key,old,next]=JSON.parse(options.body)
  if(op==='GET')return Response.json({result:value})
  assert.equal(op,'EVAL')
  assert.equal(key,'peach:v1')
  assert.equal(old,value)
  if(++attempts===1)return Response.json({result:0})
  value=next
  return Response.json({result:1})
 })
 const headers={}
 let data
 const res={setHeader(k,v){headers[k]=v},end(body){data=JSON.parse(body)}}
 await social({method:'POST',headers:{'x-peach':'1'},body:{action:'signup',invite,name:'Tester A'}},res)
 assert.equal(res.statusCode,200)
 assert.equal(attempts,2)
 assert.match(headers['Set-Cookie'],/; Secure/)
 assert.equal(data.users[0].name,'Tester A')
 assert.equal(JSON.parse(value).invites.length,0)
})
test('Redis uses complete pairs only and preserves explicit Upstash configuration',async t=>{
 const {default:social}=await import('./api/social.js')
 const original=process.env
 t.after(()=>{process.env=original})
 const calls=[]
 t.mock.method(globalThis,'fetch',async(url,options)=>{
  calls.push([url,options.headers.Authorization])
  return Response.json({result:null})
 })
 const req={method:'POST',headers:{'x-peach':'1'},body:{action:'state'}}
 const res={setHeader(){},end(){}}
 process.env={UPSTASH_REDIS_REST_URL:'https://original.invalid',KV_REST_API_TOKEN:'kv-test'}
 await social(req,res)
 assert.equal(res.statusCode,503)
 assert.equal(calls.length,0)
 process.env.KV_REST_API_URL='https://kv.invalid'
 await social(req,res)
 process.env.UPSTASH_REDIS_REST_TOKEN='original-test'
 await social(req,res)
 delete process.env.KV_REST_API_URL
 delete process.env.KV_REST_API_TOKEN
 await social(req,res)
 assert.deepEqual(calls,[
  ['https://kv.invalid','Bearer kv-test'],
  ['https://original.invalid','Bearer original-test'],
  ['https://original.invalid','Bearer original-test']
 ])
})
