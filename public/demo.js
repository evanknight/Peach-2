import {portrait} from './portraits.js'
import {person,empty} from './model.js'
export function seed(){
 const db=empty()
 db.users=['Alex Morgan','Maya Chen','Theo Brooks','Sofia Reyes','James Park','Lily Hart','Ben Cole','Nina Bell','Leo Fox'].map((name,i)=>person(name.split(' ')[0].toLowerCase(),name,portrait(i),['Always looking for good coffee ☕','Collecting sunsets & little moments','Records, running and ramen','On film 🎞','Aspiring baker','Here for the memes','Making things','Hi there!','Dog person'][i]))
 const [me,...rest]=db.users
 rest.slice(0,6).forEach(u=>{me.friends.push(u.id);u.friends.push(me.id)})
 me.requests=['nina']
 db.posts=['caught the last bit of light today 🌅','this song has been on repeat all day 🎧\n♪  Pink + White — Frank Ocean','perfect iced matcha kind of day 🍵','first sourdough!  ★★★★☆','weekend plans anyone?','finally finished that book 📚','hello peach! 🍑','hi friends'].map((text,i)=>({id:String(i),author:(rest[i===6?0:i]||me).id,time:Date.now()-60000*[2,14,28,45,60,120,180,300][i],text,likes:['theo','sofia','james','ben','lily','nina'].slice(0,6-i),comments:i?[]:[{author:'sofia',text:'those colors!!'},{author:'theo',text:'take me there'},{author:'ben',text:'wow 😍'}],media:i?null:{kind:'image',value:'assets/coast.jpg',alt:'Pink sunset over waves and palm trees in Laguna Beach'}}))
 db.posts[6].author='alex'
 db.events=[{from:'nina',to:'alex',msg:'sent a friend request',time:Date.now()-300000},{from:'maya',to:'alex',msg:'sent you 👋',time:Date.now()-500000}]
 return db
}
