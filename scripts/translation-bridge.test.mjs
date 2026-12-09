import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {createTranslationBridge,bridgeRequestAllowed} from '../studio/lib/translation-bridge.mjs'

test('bridge rejects foreign origins, DNS rebinding and non-loopback clients',()=>{
 const req={socket:{remoteAddress:'127.0.0.1'},headers:{host:'127.0.0.1:3334',origin:'https://hakadosh-ministry.sanity.studio'}}
 assert.equal(bridgeRequestAllowed(req),true)
 for(const origin of ['https://evil.example','https://hakadosh-ministry.sanity.studio.evil.example','null'])assert.equal(bridgeRequestAllowed({...req,headers:{...req.headers,origin}}),false)
 assert.equal(bridgeRequestAllowed({...req,headers:{...req.headers,host:'evil.example:3334'}}),false)
 assert.equal(bridgeRequestAllowed({...req,socket:{remoteAddress:'192.168.1.4'}}),false)
})

test('bridge requires pairing, bounds input, and never serves pairing key to fetch',async()=>{
 let calls=0
 const token='a'.repeat(64),server=createTranslationBridge({token,translate:async()=>{calls++;return {model:'test',translations:{'0':'Hola'}}}})
 server.listen(3334,'127.0.0.1');await once(server,'listening')
 const url=`http://127.0.0.1:${server.address().port}`
 const headers={host:'127.0.0.1:3334',origin:'https://hakadosh-ministry.sanity.studio','content-type':'application/json'}
 const body=JSON.stringify({from:'en',to:'es',groups:[[{id:'0',text:'Hello'}]]})
 try{
  const request=extra=>fetch(url+'/translate',{method:'POST',headers:{...headers,...extra},body})
  assert.equal((await request({})).status,403)
  assert.equal((await request({'x-translation-key':'b'.repeat(64)})).status,403)
  assert.equal((await request({'x-translation-key':'é'.repeat(64)})).status,403)
  assert.equal((await request({'x-translation-key':token,origin:'https://evil.example'})).status,403)
  const response=await request({'x-translation-key':token})
  assert.equal(response.status,200);assert.equal(response.headers.get('access-control-allow-origin'),headers.origin)
  assert.deepEqual((await response.json()).translations,{'0':'Hola'});assert.equal(calls,1)
  const pairing=await fetch(url+'/',{headers});assert.equal(pairing.status,403);assert.ok(!(await pairing.text()).includes(token))
  const preflight=await fetch(url+'/translate',{method:'OPTIONS',headers:{...headers,'access-control-request-method':'POST','access-control-request-headers':'content-type,x-translation-key'}})
  assert.equal(preflight.status,204)
  const invalid=await fetch(url+'/translate',{method:'POST',headers:{...headers,'x-translation-key':token},body:'{}'})
  assert.equal(invalid.status,400);assert.equal(calls,1)
 }finally{server.closeAllConnections();await new Promise(resolve=>server.close(resolve))}
})
