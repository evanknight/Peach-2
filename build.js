import {cpSync,writeFileSync,rmSync} from 'node:fs'
rmSync('dist',{recursive:true,force:true})
cpSync('public','dist',{recursive:true})
writeFileSync('dist/config.js','export const server=false')
