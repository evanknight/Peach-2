import {icons} from './icons.js'
import {seed} from './demo.js'
import {view,change} from './model.js'
import {server} from './config.js'
const $=s=>document.querySelector(s), modal=$('dialog')
modal.addEventListener('close',()=>{if(!modal.open)modal.replaceChildren()})
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const icon=(name,n=21)=>`<svg aria-hidden="true" width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2">${icons[name]}</svg>`
const btn=(action,label,cls='',title='')=>`<button type="button" data-act="${action}" class="${cls}" ${title?`aria-label="${title}" title="${title}"`:''}>${label}</button>`
const tool=(a,i,t)=>btn(a,icon(i),'tool',t)
const logo=`<svg width="42" height="42" viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id="fruit" x2=".5" y2="1"><stop stop-color="#ffad76"/><stop offset="1" stop-color="#ff5078"/></linearGradient></defs><path fill="#47bb85" d="M24 14Q20 1 4 4Q8 16 24 14M24 14Q28 -1 41 2Q38 14 24 14"/><path fill="url(#fruit)" d="M23 14C1 3 -8 33 23 46C49 43 55 6 31 12Q27 12 23 14"/><path fill="none" stroke="#f64f69" stroke-width="2" stroke-linecap="round" d="M23 15Q32 26 23 41"/><path fill="none" stroke="#ffdfbf" stroke-width="3" stroke-linecap="round" d="M9 23Q10 19 14 18"/></svg>Peach<span>2</span>`
let db,state,me,page='home',filter='Latest',draft='',media=null,expanded=new Set(),timer,busy=false
let saved=[]
const user=id=>state.users.find(u=>u.id===id)
const avatar=(u,size=42)=>u.photo?`<img class="avatar" src="${esc(u.photo)}" width="${size}" height="${size}" alt="">`:`<span class="avatar" style="width:${size}px;height:${size}px">${esc(u.name[0].toUpperCase())}</span>`
function toast(t){$('#toast').textContent=t;clearTimeout(timer);timer=setTimeout(()=>$('#toast').textContent='',3500)}
function dialog(title,body){
 modal.innerHTML=`<div class="row spread"><h2 id="title">${title}</h2>${tool('close','X','Close')}</div>${body}<div role="alert"></div>`
 if(!modal.open)modal.showModal()
 modal.querySelector('input:not([type=file]),textarea')?.focus()
}
function error(e){if(modal.open)$('[role=alert]').textContent=e.message;else toast(e.message)}
async function api(body){
 const r=await fetch('./api/social',{method:'POST',headers:{'Content-Type':'application/json','X-Peach':'1'},body:JSON.stringify(body)})
 if(!r.headers.get('content-type')?.includes('json'))throw Error('Start the local server with npm start to use accounts.')
 const data=await r.json()
 if(!r.ok)throw Error(data.error)
 return data
}
function demo(){
 try{db=JSON.parse(localStorage.getItem('peach-demo'))}catch{}
 db ||= seed()
 // Upgrade old demo portraits without replacing a customized profile.
 const defaults=seed().users
 for(const u of db.users){
  if(/^assets\/\d+\.jpg$/.test(u.photo))u.photo=defaults.find(d=>d.id===u.id)?.photo||''
 }
 state=view(db,'alex')
}
async function mutate(action,fields={}){
 if(busy)return false
 busy=true
 try{
  if(db&&!['signup','login'].includes(action)){
   const next=structuredClone(db)
   change(next,'alex',{action,...fields})
   localStorage.setItem('peach-demo',JSON.stringify(next));db=next;state=view(db,'alex')
  }else{
   state=await api({action,...fields,...db?{}:{expected:state.id}});db=null
   if(!state){demo();reset();if(action!=='logout'){toast('Session ended. Sign in again.');return false}}
  }
  return true
 }catch(e){if(e.message==='Account changed'){location.reload();return false}if(e.message==='Sign in again'){demo();reset()}error(e);return false}finally{busy=false}
}
function age(t){
 const m=Math.floor((Date.now()-t)/60000)
 return m<1?'now':m<60?m+'m':m<1440?Math.floor(m/60)+'h':Math.floor(m/1440)+'d'
}
const profile=u=>btn('profile:'+u.id,avatar(u)+esc(u.name),'row author')
const friends=()=>me.friends.map(user).sort((a,b)=>(latest(b)?.time||0)-(latest(a)?.time||0))
const latest=u=>state.posts.find(p=>p.author===u.id)
function friendRow(u){
 const p=latest(u)
 return btn('profile:'+u.id,`<span class="face ${p&&Date.now()-p.time<1800000?'active':''}">${avatar(u,40)}</span><span class="grow">${esc(u.name)}<small>${esc(p?.text||(p?'Shared an attachment':'@'+u.id))}</small></span><small>${p?age(p.time):''}</small>`,'row friend')
}
function sidebar(){
 return `<aside><section><div class="row spread"><h2>My friends</h2>${btn('friends','View all','link')}</div>${friends().slice(0,5).map(friendRow).join('')||'<p>Find friends to fill your feed.</p>'}${btn('add',icon('UserPlus',18)+' Add friends','soft wide')}</section>
 <section class="magic"><svg class="wand" viewBox="0 0 120 130" aria-hidden="true"><g transform="rotate(35 60 65)" stroke="#432761" stroke-width="3" stroke-linejoin="round"><rect x="56" y="39" width="11" height="84" rx="5" fill="#ad7cff"/><path d="M57 77h9m-9 15h9m-9 14h9"/><path d="M61 7L72 28L95 32L78 49L82 72L61 61L40 72L44 49L27 32L51 28Z" fill="#ffd76d"/><path d="M52 39v5m17-5v5m-11 3q3 5 6 0" fill="none" stroke-linecap="round"/></g><path fill="#9964de" d="M23 9q1 15 12 16q-11 1-12 16q-2-15-12-16Q21 23 23 9M96 81q1 11 10 12q-9 1-10 12q-2-11-10-12Q94 92 96 81"/><circle cx="15" cy="69" r="4" fill="#f18abd"/></svg>
 <h2>Magic words</h2><p>Type a word like <b>draw</b> or <b>shout</b> to add a little magic to your post.</p>${btn('magic','Explore words '+icon('ArrowRight',16),'link')}</section></aside>`
}
function attachment(m){
 if(!m)return ''
 if(m.kind==='shout')return `<div class="shout" style="background:${esc(m.alt)}">${esc(m.value)}</div>`
 return `<img class="media" src="${m.kind==='gif'?'assets/'+esc(m.value)+'.gif':esc(m.value)}" alt="${esc(m.alt)}">`
}
function composer(){
 return `<section class="composer"><div class="row">${avatar(me,44)}<textarea id="draft" aria-label="New post" placeholder="What’s happening?" rows="1" maxlength="2000">${esc(draft)}</textarea></div><div id="suggest"></div>
 ${media?`<div class="preview">${attachment(media)}${tool('detach','X','Remove attachment')}</div>`:''}
 <div class="row tools">${tool('photo','Image','Add photo')}${btn('magic:gif','<strong>GIF</strong>','tool','GIF')}${tool('magic:draw','PenLine','Draw')}${tool('idea','Lightbulb','Inspire me')}<i></i>${btn('magic',icon('Sparkles',18)+'<span>Magic words</span>','link purple','Magic words')}<div class="grow"></div>${btn('publish','Post','primary')}</div></section>`
}
function card(p){
 const u=user(p.author),id=p.id,liked=p.likes.includes(me.id),marked=saved.includes(id)
 return `<article id="p${id}"><div class="row">${profile(u)}<small>· &nbsp;${age(p.time)}</small><div class="grow"></div>${tool('more:'+id,'Ellipsis','Post options')}</div>
 ${p.text?`<p class="copy">${esc(p.text)}</p>`:''}${attachment(p.media)}
 <div class="row actions">${btn('like:'+id,icon('Heart')+p.likes.length,liked?'liked':'',liked?'Unlike':'Like')}${btn('comments:'+id,icon('MessageCircle')+p.comments.length,'','Comments')}<div class="grow"></div>${btn('save:'+id,icon('Bookmark'),marked?'liked':'',marked?'Unsave':'Save post')}</div>
 ${expanded.has(id)?`<div class="comments">${p.comments.map(c=>`<p><b>${esc(user(c.author).name)}</b> ${esc(c.text)}</p>`).join('')}<form data-form="comment" data-id="${id}" class="row"><input name="text" required maxlength="500" placeholder="Add a comment…" aria-label="Comment"><button aria-label="Send comment">${icon('Send')}</button></form></div>`:''}</article>`
}
function controls(u){
 const id=u.id
 if(id===me.id)return btn('edit','Edit profile','soft')
 if(me.friends.includes(id))return btn('wave:'+id,icon('Hand',17)+' Say hi','primary')+btn('remove:'+id,'Remove friend','soft')
 if(me.requests.includes(id))return btn('accept:'+id,'Accept','primary')+btn('decline:'+id,'Decline','soft')
 return u.pending?btn('cancel:'+id,'Cancel request','soft'):btn('request:'+id,'Add friend','primary')
}
const directory=users=>users.map(u=>`<div class="row wrap entry">${profile(u)}<small>@${u.id}</small><div class="grow"></div>${controls(u)}</div>`).join('')||'<p>No people found.</p>'
function content(){
 if(page==='friends')return `<div class="row spread"><h1>Friends</h1>${btn('add',icon('UserPlus',18)+' Add friends','primary')}</div>${me.requests.length?'<section><h2>Requests</h2>'+directory(me.requests.map(user))+'</section>':''}<section><h2>My friends · ${me.friends.length}</h2>${friends().map(friendRow).join('')}</section>`
 if(page==='activity')return '<h1>Activity</h1><section>'+ (state.events.map(e=>`<div class="row entry wrap">${profile(user(e.from))}${esc(e.msg)} <small>${age(e.time)}</small>${e.post&&state.posts.some(p=>p.id===e.post)?btn('jump:'+e.post,'View','link'):''}</div>`).join('')||'All caught up!')+'</section>'
 const u=page.startsWith('@')?user(page.slice(1)):null
 const posts=state.posts.filter(p=>u?p.author===u.id:filter==='Saved'?saved.includes(p.id):filter==='Friends only'?p.author!==me.id:true)
 return (u?`<section><div class="row">${avatar(u,68)}<div><h2>${esc(u.name)}</h2><small>@${u.id}</small></div></div><p>${esc(u.bio)}</p><div class="row wrap">${controls(u)}</div></section>`:`<div class="row spread"><h1>Home</h1>${btn('filter',icon('Clock',17)+filter+icon('ChevronDown',16),'sort')}</div>`)+(!u||u===me?composer():'')+(posts.map(card).join('')||'<section>'+(u&&u!==me&&!me.friends.includes(u.id)?'Become friends to see posts.':'No posts here yet.')+'</section>')
}
function render(){
 me=user(state.id)
 try{saved=JSON.parse(localStorage.getItem('saved:'+!!db+me.id)||'[]')}catch{saved=[]}
 $('header').innerHTML=`<div class="bar row spread">${btn('home',logo,'logo')}<nav>${['Home','Friends','Activity'].map((s,i)=>btn(s.toLowerCase(),icon(['House','Users','Bell'][i])+s+(i===2&&state.events.some(e=>e.time>me.seen)?'<em></em>':''),page===s.toLowerCase()?'selected':'')).join('')}</nav><div class="row">${db&&server?btn('signup','Join','soft'):''}${btn('account',avatar(me,36)+'<span>'+esc(me.name.split(' ')[0])+'</span>'+icon('ChevronDown',16),'account','Account and sign in')}</div></div>`
 $('main').innerHTML='<div class="stream">'+content()+'</div>'+sidebar()
 resize()
}
function go(dest){page=dest;modal.close();render();scrollTo(0,0)}
function reset(){filter='Latest';draft='';media=null;expanded.clear();go('home')}
function resize(){const t=$('#draft');if(t){t.style.height='auto';t.style.height=t.scrollHeight+'px'}}
const words={gif:['Image','Choose an animation'],draw:['PenLine','Sketch a doodle'],shout:['Megaphone','Say it big'],rate:['Star','Rate anything'],song:['Music','Share a track'],mood:['Smile','How are you feeling?'],dice:['Dices','Roll a die'],time:['Clock','Local time'],date:['Calendar','Today’s date'],goodmorning:['Sun','Start the day'],goodnight:['Moon','Say goodnight'],here:['House','Share a place'],movie:['Camera','Watching now'],game:['PartyPopper','Playing now']}
const options=(a,label,i)=>btn(a,(i?icon(i):'')+label,'option')
function wordList(list){return list.map(w=>options('magic:'+w,'<b>'+w+'</b><small>'+words[w][1]+'</small>',words[w][0])).join('')}
function attach(m){media=m;modal.close();render();$('#draft').focus()}
function insert(t){draft+=(draft?' ':'')+t;modal.close();render();$('#draft').focus()}
const submit=label=>'<button class="primary">'+label+'</button>'
const input=(label,name,max=100,type='text')=>`<label>${label}<input name="${name}" type="${type}" required maxlength="${max}" autocomplete="off"></label>`
function magic(w){
 if(!w)return dialog('Magic words','<p>Start a post with a magic word or pick one below.</p>'+wordList(Object.keys(words)))
 if(draft.trim().toLowerCase()===w){draft='';$('#draft').value='';$('#suggest').innerHTML=''}
 const quick={time:new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}),date:new Date().toLocaleDateString(undefined,{dateStyle:'long'}),goodmorning:'Good morning ☀️',goodnight:'Good night 🌙',dice:'🎲 I rolled a '+(1+Math.floor(Math.random()*6))}
 if(quick[w])return insert(quick[w])
 if(w==='gif')return dialog('GIFs',['love','dance','party'].map(k=>btn('gif:'+k,attachment({kind:'gif',value:k,alt:k}),'gif')).join(''))
 if(w==='draw'){
  dialog('Draw','<canvas tabindex="0" aria-label="Drawing area. Use arrow keys to draw, Home to lift pen." width="720" height="420"></canvas><div class="row spread"><input type="color" aria-label="Ink" value="#f13d71">'+btn('magic:draw','Clear','soft')+btn('useDrawing','Use drawing','primary')+'</div><label>Description<input id="alt" maxlength="150"></label>')
  const c=$('canvas'),ctx=c.getContext('2d')
  ctx.fillStyle='#fff';ctx.fillRect(0,0,720,420);ctx.lineCap='round';ctx.lineWidth=7
  let x=360,y=210,down=false
  function stroke(a,b){ctx.strokeStyle=$('input[type=color]').value;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.stroke();x=a;y=b}
  c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);down=true;x=e.offsetX*720/c.clientWidth;y=e.offsetY*420/c.clientHeight;stroke(x+.1,y)}
  c.onpointermove=e=>{if(down)stroke(e.offsetX*720/c.clientWidth,e.offsetY*420/c.clientHeight)}
  c.onlostpointercapture=()=>down=false
  c.onkeydown=e=>{if(e.key==='Home'){x=360;y=210}if(e.key.startsWith('Arrow')){e.preventDefault();stroke(x+({ArrowRight:8,ArrowLeft:-8}[e.key]||0),y+({ArrowUp:-8,ArrowDown:8}[e.key]||0))}}
  return
 }
 dialog(w[0].toUpperCase()+w.slice(1),`<form data-form="word" data-id="${w}">${input(words[w][1],'text',90)}${w==='shout'?'<label>Background<input name="color" type="color" value="#cb3263"></label>':w==='rate'?'<label>Stars<select name="stars">'+[5,4,3,2,1].map(n=>'<option value="'+n+'">'+'★'.repeat(n)+'</option>').join('')+'</select></label>':''}${submit('Add to post')}</form>`)
}
function issued(){
 const key=state.issued;delete state.issued
 modal.oncancel=e=>{if(!confirm('Close without saving your key?'))e.preventDefault();else{modal.oncancel=null;modal.innerHTML=''}}
 dialog('Save your sign-in key','<p>Keep this in a password manager. This is the only time it’s shown. Anyone with it can sign in. Without a key or an active session you cannot recover your account.</p><textarea readonly aria-label="Sign-in key">'+key+'</textarea>'+btn('close','I saved it','primary'))
 modal.querySelector('.tool').remove()
}
document.oninput=e=>{
 if(e.target.id==='draft'){
  draft=e.target.value;resize()
  const q=draft.trim().toLowerCase()
  $('#suggest').innerHTML=q?wordList(Object.keys(words).filter(k=>k.startsWith(q)).slice(0,3)):''
 }
 if(e.target.id==='search')$('#results').innerHTML=directory(state.users.filter(u=>u!==me&&!me.friends.includes(u.id)&&(u.name+' @'+u.id).toLowerCase().includes(e.target.value.toLowerCase())))
}
document.onkeydown=e=>{
 if(e.target.id==='draft'&&e.key==='Enter'&&!e.shiftKey&&Object.hasOwn(words,draft.trim().toLowerCase())){e.preventDefault();magic(draft.trim().toLowerCase())}
}
document.onsubmit=async e=>{
 e.preventDefault()
 const {form,id}=e.target.dataset,fields=Object.fromEntries(new FormData(e.target))
 try{
 if(form==='word'){
  if(id==='shout')return attach({kind:id,value:fields.text,alt:fields.color})
  return insert(({song:'🎧 ',movie:'🎬 ',here:'📍 ',game:'🎮 ',mood:'Feeling ' }[id]||'')+fields.text+(id==='rate'?' '+'★'.repeat(+fields.stars)+'☆'.repeat(5-fields.stars):''))
 }
 if(form==='photo'||form==='profile'){
  const file=fields.file;delete fields.file
  if(file.size){
   const img=await createImageBitmap(file)
   const c=document.createElement('canvas'),scale=Math.min(1,(form==='photo'?1100:160)/Math.max(img.width,img.height))
   c.width=img.width*scale;c.height=img.height*scale;c.getContext('2d').drawImage(img,0,0,c.width,c.height)
   fields.photo=c.toDataURL('image/jpeg',.8)
   if(form==='photo')return attach({kind:'image',value:fields.photo,alt:fields.alt})
  }
 }
 if(form==='comment')fields.post=id
 if(await mutate(form,fields)){
  modal.close()
  if(['signup','login'].includes(form)){reset();if(state.issued)issued()}
  else render()
 }
 }catch(e){error(e)}
}
const fileInput='<label>Photo<input type="file" name="file" accept="image/*"'
async function act(a,id,gesture){
 const p=state.posts.find(p=>p.id===id)
 switch(a){
 case 'close':modal.oncancel=null;modal.close();modal.innerHTML='';return
 case 'home':if(!db&&!await mutate('state'))return;filter='Latest';return go(a)
 case 'friends':case 'activity':
  if(!db&&!await mutate('state'))return
  if(a==='activity')await mutate('seen')
  return go(a)
 case 'jump':filter='Latest';expanded.add(id);go('home');return $('#p'+id).scrollIntoView()
 case 'profile':return go('@'+id)
 case 'filter':return dialog('Show posts',['Latest','Friends only','Saved'].map(k=>options('sort:'+k,k,k===filter?'Check':'')).join(''))
 case 'sort':filter=id;return go('home')
 case 'account':return dialog(esc(me.name),'<p>'+(db?'Local demo · Only on this browser':'Signed in as @'+me.id)+'</p>'+options('profile:'+me.id,'My profile','UserRound')+options('edit','Edit profile','Pencil')+options('sort:Saved','Saved posts','Bookmark')+(db?(server?options('signup','Join with an invite','UserPlus')+options('login','Sign in','Lock'):'<p>Shared accounts require the server version.</p>'):options('refresh','Refresh feed','RefreshCw')+options('confirmRotate','Replace sign-in key','Lock')+options('logout','Sign out','LogOut')))
 case 'signup':return dialog('Join Peach','<p>Already joined?</p>'+btn('login','Sign in with your key','link')+'<form data-form="signup">'+input('Your name','name',35)+input('Invite code','invite',128,'password')+'<p>Save your private key after joining. Demo posts stay separate.</p>'+submit('Create account')+'</form>')
 case 'login':return dialog('Sign in','<form data-form="login">'+input('Private sign-in key','secret',128,'password')+submit('Sign in')+'</form>')
 case 'confirmRotate':return dialog('Replace your key?','<p>Your old key will stop working and other sessions will be signed out.</p>'+btn('rotate','Replace key','primary'))
 case 'logout':case 'rotate':case 'refresh':
  if(await mutate(a==='refresh'?'state':a)){reset();if(state.issued)issued()}return
 case 'edit':return dialog('Edit profile',`<form data-form="profile">${fileInput}></label><label>Name<input name="name" required maxlength="35" value="${esc(me.name)}"></label><label>Bio<textarea name="bio" maxlength="160">${esc(me.bio)}</textarea></label>${submit('Save changes')}</form>`)
 case 'add':dialog('Add friends','<input id="search" aria-label="Find friends" placeholder="Search by name or handle"><div id="results"></div>');return $('#search').dispatchEvent(new Event('input',{bubbles:true}))
 case 'wave':return dialog('Say hi to '+esc(user(id).name),['👋 Wave','🍰 Cake','💯 100','👉 Boop','😘 Kiss','🐍 Hiss'].map(s=>options('gesture:'+id+':'+s.split(' ')[0],s)).join(''))
 case 'remove':return dialog('Remove friend?',btn('confirm:'+id,'Remove '+esc(user(id).name),'primary'))
 case 'confirm':case 'accept':case 'decline':case 'request':case 'cancel':case 'gesture':
  if(await mutate(a==='confirm'?'remove':a,{to:id,text:gesture})){modal.close();render();toast(({gesture:'Sent!',request:'Request sent',accept:'You’re friends!'})[a]||'Updated')}return
 case 'idea':return dialog('Need inspiration?',['What made you smile today?','What’s on repeat?','A small win this week?'].map((q,i)=>options('prompt:'+i,q,'Lightbulb')).join(''))
 case 'prompt':return insert(['Today I smiled because','On repeat:','A small win this week:'][id])
 case 'magic':return magic(id)
 case 'gif':return attach({kind:'gif',value:id,alt:id})
 case 'photo':return dialog('Add photo','<form data-form="photo">'+fileInput+' required></label><label>Description<input name="alt" maxlength="150"></label>'+submit('Add photo')+'</form>')
 case 'useDrawing':return attach({kind:'image',value:$('canvas').toDataURL(),alt:$('#alt').value||'Drawing'})
 case 'detach':return attach(null)
 case 'publish':
  if(await mutate('post',{text:draft,media})){draft='';media=null;filter='Latest';go(page);toast('Posted!')}return
 case 'comments':if(expanded.has(id))expanded.delete(id);else expanded.add(id);render();return $('#p'+id+' input')?.focus()
 case 'more':return dialog('Post options',options('profile:'+p.author,'View profile','UserRound')+options('save:'+id,saved.includes(id)?'Unsave':'Save post','Bookmark')+(p.author===me.id?options('delete:'+id,'Delete post','Trash2'):''))
 case 'save':
  saved=saved.includes(id)?saved.filter(x=>x!==id):[...saved,id]
  localStorage.setItem('saved:'+!!db+me.id,JSON.stringify(saved));modal.close();return render()
 case 'delete':return dialog('Delete post?',btn('erase:'+id,'Delete permanently','primary'))
 case 'erase':case 'like':if(await mutate(a==='erase'?'delete':a,{post:id})){modal.close();render()}return
 }
}
document.onclick=e=>{const b=e.target.closest('[data-act]');if(b)act(...b.dataset.act.split(':')).catch(error)}
try{if(server)state=await api({action:'state'})}catch(e){toast(e.message)}
if(!state){demo();try{localStorage.setItem('peach-demo',JSON.stringify(db))}catch{toast('Browser storage unavailable')}}
render()
