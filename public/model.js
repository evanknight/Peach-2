export const empty=()=>({users:[],posts:[],events:[]})
export const person=(id,name=id,photo='',bio='')=>({id,name,photo,bio,friends:[],requests:[],seen:0})
export function check(ok,message='Unavailable'){
 if(!ok) throw new RangeError(message)
}
export function change(db,id,{action,to,text,media,name,bio,photo,post},now=Date.now()){
 const user=db.users.find(u=>u.id===id)
 const other=db.users.find(u=>u.id===to&&to!==id)
 const target=db.posts.find(p=>p.id===post)
 const friend=other&&user.friends.includes(to)
 const valid=(v,n)=>typeof v==='string'&&v.length<=n
 const picture=v=>valid(v,1400000)&&/^data:image\/(jpeg|png|webp|gif);base64,[a-zA-Z0-9+/=]+$/.test(v)
 const notify=(recipient,msg,pid)=> {
  if(recipient!==id) db.events.unshift({from:id,to:recipient,msg,post:pid,time:now})
 }
 switch(action){
 case 'profile':
  check(valid(name,35)&&name.trim()&&valid(bio,160)&&(!photo||picture(photo)),'Check profile fields')
  Object.assign(user,{name,bio,...photo?{photo}:{}})
  break
 case 'request':
  check(other&&!friend&&!other.requests.includes(id)&&!user.requests.includes(to))
  other.requests.push(id);notify(to,'sent a friend request');break
 case 'cancel':check(other);other.requests=other.requests.filter(x=>x!==id);break
 case 'accept':case 'decline':
  check(other&&user.requests.includes(to))
  user.requests=user.requests.filter(x=>x!==to)
  if(action==='accept'){user.friends.push(to);other.friends.push(id);notify(to,'accepted your request')}
  break
 case 'remove':
  check(friend)
  user.friends=user.friends.filter(x=>x!==to);other.friends=other.friends.filter(x=>x!==id);break
 case 'gesture':
  check(friend&&['👋','🍰','💯','😘','🐍','👉'].includes(text))
  notify(to,'sent you '+text);break
 case 'seen':user.seen=now;break
 case 'post':
  check(valid(text,2000)&&(text.trim()||media),'Write something first')
  if(media){
   const {kind,value,alt}=media
   check(valid(alt,150)&&((kind==='image'&&picture(value))||(kind==='shout'&&valid(value,90)&&value.trim()&&/^#[0-9a-f]{6}$/i.test(alt))||(kind==='gif'&&['love','dance','party'].includes(value))),'Invalid attachment')
  }
  db.posts.unshift({id:crypto.randomUUID(),author:id,time:now,text,media,likes:[],comments:[]});break
 case 'delete':
  check(target?.author===id)
  db.posts=db.posts.filter(p=>p!==target);db.events=db.events.filter(e=>e.post!==post);break
 case 'like':case 'comment':
  check(target&&(target.author===id||user.friends.includes(target.author)))
  if(action==='like'){
   if(target.likes.includes(id))target.likes=target.likes.filter(x=>x!==id)
   else {target.likes.push(id);notify(target.author,'liked your post',post)}
  }else{
   check(valid(text,500)&&text.trim(),'Enter a comment')
   target.comments.push({author:id,text});notify(target.author,'commented on your post',post)
  }
  break
 default:check(false)
 }
}
export function view(db,id){
 const me=db.users.find(u=>u.id===id)
 return {id,users:db.users.map(u=>u===me?u:{id:u.id,name:u.name,photo:u.photo,bio:u.bio,pending:u.requests.includes(id)}),
 posts:db.posts.filter(p=>p.author===id||me.friends.includes(p.author)),events:db.events.filter(e=>e.to===id)}
}
