import test from 'node:test'
import assert from 'node:assert/strict'
import {generateKeyPairSync,sign} from 'node:crypto'
import {trustedDevices} from '../studio/lib/trusted-devices.mjs'
test('trusted browsers survive restart, reject tampering and expire or revoke',()=>{
 let records=[],time=Date.now();const options={now:()=>time,save:value=>{records=value}}
 const keys=generateKeyPairSync('ec',{namedCurve:'prime256v1'}),origin='https://hakadosh-ministry.sanity.studio'
 let devices=trustedDevices(options)
 const device=devices.pair(origin,keys.publicKey.export({format:'jwk'}))
 assert.equal(JSON.stringify(records).includes('PRIVATE'),false)
 devices=trustedDevices({...options,records})
 const body='{}',path='/translate',nonce='a'.repeat(32),stamp=String(time)
 const headers={'x-device-id':device.id,'x-device-time':stamp,'x-device-nonce':nonce,'x-device-signature':sign('sha256',Buffer.from(`${path}\n${stamp}\n${nonce}\n${body}`),{key:keys.privateKey,dsaEncoding:'ieee-p1363'}).toString('base64')}
 assert.equal(devices.authenticate('https://sanity.io',path,body,headers),false)
 assert.equal(devices.authenticate(origin,'/unpair',body,headers),false)
 assert.equal(devices.authenticate(origin,path,'{"changed":true}',headers),false)
 assert.equal(devices.authenticate(origin,path,body,headers).id,device.id)
 assert.equal(devices.authenticate(origin,path,body,headers),false)
 devices.revoke(device.id)
 assert.equal(trustedDevices({...options,records}).authenticate(origin,path,body,headers),false)
 const expired=trustedDevices({...options,records:[{...device,origin,key:keys.publicKey.export({format:'jwk'})}]})
 time+=91*86400000
 assert.equal(expired.authenticate(origin,path,body,headers),false)
 assert.throws(()=>devices.pair(origin,keys.privateKey.export({format:'jwk'})))
})
