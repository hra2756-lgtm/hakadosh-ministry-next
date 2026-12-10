import {createTranslationBridge} from '../studio/lib/translation-bridge.mjs'
import {trustedDevices} from '../studio/lib/trusted-devices.mjs'
import {mkdirSync,readFileSync,writeFileSync,renameSync} from 'node:fs'
import {join} from 'node:path'
import {homedir} from 'node:os'
const directory=join(process.env.LOCALAPPDATA||homedir(),'HakadoshMinistry','LocalTranslation')
mkdirSync(directory,{recursive:true})
const file=join(directory,'trusted-browsers.json')
let records=[]
try{records=JSON.parse(readFileSync(file,'utf8'));if(!Array.isArray(records))throw Error('Invalid device file')}catch(error){if(error.code!=='ENOENT')throw Error('Cannot read trusted browser records. Restore or remove the local device file to pair again.')}
if(process.argv.includes('--revoke-all')){writeFileSync(file,'[]');console.log('Trusted browser records cleared. Restart the helper to apply.');process.exit(0)}
const save=next=>{writeFileSync(file+'.tmp',JSON.stringify(next),{mode:0o600});renameSync(file+'.tmp',file)}
const server=createTranslationBridge({devices:trustedDevices({records,save})})
server.on('error',error=>{console.error(error.code==='EADDRINUSE'?'Translation helper is already running on port 3334.':`Cannot start translation helper: ${error.code}`);process.exitCode=1})
server.listen(3334,'127.0.0.1',()=>console.log('Local translation helper ready. Open http://127.0.0.1:3334 to obtain your private pairing key. Keep LM Studio running on port 1234.'))
