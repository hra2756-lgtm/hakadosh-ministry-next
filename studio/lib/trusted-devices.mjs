import {createPublicKey,verify,randomBytes} from 'node:crypto'

export function trustedDevices({records=[],save=()=>{},now=Date.now}={}){
  const used=new Map()
  return {
    pair(origin,jwk){
      if(jwk?.kty!=='EC'||jwk.crv!=='P-256'||jwk.d)throw Error('Invalid browser public key.')
      const key=createPublicKey({key:jwk,format:'jwk'}).export({format:'jwk'})
      records=records.filter(r=>r.expires>now())
      if(records.length>=10)throw Error('Device limit reached. Revoke a device first.')
      const record={id:randomBytes(16).toString('hex'),origin,key,expires:now()+90*86400000}
      save([...records,record]);records.push(record)
      return {id:record.id,expires:record.expires}
    },
    authenticate(origin,path,body,headers){
      const id=headers['x-device-id'],stamp=headers['x-device-time'],nonce=headers['x-device-nonce'],signature=headers['x-device-signature']
      const record=records.find(r=>r.id===id&&r.origin===origin&&r.expires>now())
      if(!record||!/^\d{13}$/.test(stamp||'')||Math.abs(now()-Number(stamp))>60000||!/^[a-f0-9]{32}$/.test(nonce||'')||!/^([A-Za-z0-9+/]{4}){21}[A-Za-z0-9+/]{2}==$/.test(signature||''))return false
      for(const [key,time] of used)if(time<now()-120000)used.delete(key)
      const replay=id+nonce
      if(used.has(replay))return false
      if(!verify('sha256',Buffer.from(`${path}\n${stamp}\n${nonce}\n${body}`),{key:createPublicKey({key:record.key,format:'jwk'}),dsaEncoding:'ieee-p1363'},Buffer.from(signature,'base64')))return false
      used.set(replay,now());return record
    },
    revoke(id){const next=records.filter(r=>r.id!==id);save(next);records=next},
  }
}
