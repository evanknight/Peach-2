// Run with the local server stopped.
import {createHash,randomBytes} from 'node:crypto'
import {mkdirSync,readFileSync,existsSync,writeFileSync,renameSync} from 'node:fs'
import {empty} from './public/model.js'
const code=randomBytes(24).toString('base64url')
const hash=createHash('sha256').update(code).digest('hex')
if(process.argv.includes('--hash-only')){
 console.log('Invite:',code,'\nSHA-256:',hash)
}else{
 mkdirSync('.data',{recursive:true,mode:0o700})
 const path='.data/social.json'
 const db=existsSync(path)?JSON.parse(readFileSync(path,'utf8')):{...empty(),accounts:[],sessions:[],invites:[]}
 db.invites.push(hash)
 writeFileSync(path+'.tmp',JSON.stringify(db),{mode:0o600,flush:true})
 renameSync(path+'.tmp',path)
 console.log('Single-use local invite:',code)
}
