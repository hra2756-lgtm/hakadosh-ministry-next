const endpoint='http://127.0.0.1:3334'
async function storage(mode,action){
  const db=await new Promise((resolve,reject)=>{const r=indexedDB.open('hakadosh-local-ai',1);r.onupgradeneeded=()=>r.result.createObjectStore('devices');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})
  try{return await new Promise((resolve,reject)=>{const tx=db.transaction('devices',mode),request=action(tx.objectStore('devices'));let result;request.onsuccess=()=>{result=request.result};tx.oncomplete=()=>resolve(result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error)})}finally{db.close()}
}
export const loadDevice=()=>storage('readonly',s=>s.get(endpoint))
export const forgetDevice=()=>storage('readwrite',s=>s.delete(endpoint))
export async function pairBrowser(key){
  const keys=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},false,['sign','verify'])
  const publicKey=await crypto.subtle.exportKey('jwk',keys.publicKey)
  const response=await fetch(endpoint+'/pair',{method:'POST',credentials:'omit',redirect:'error',targetAddressSpace:'loopback',headers:{'Content-Type':'application/json','X-Translation-Key':key.trim()},body:JSON.stringify({publicKey})})
  const result=await response.json();if(!response.ok)throw Error(result.error||'Pairing failed.')
  const device={...result,privateKey:keys.privateKey}
  await storage('readwrite',s=>s.put(device,endpoint));return device
}
export async function deviceRequest(path,payload,signal){
  const device=await loadDevice();if(!device||device.expires<=Date.now())throw Error('Trust this browser first. / Autoriza este navegador primero.')
  const body=JSON.stringify(payload),stamp=String(Date.now()),nonce=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')
  const signature=await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},device.privateKey,new TextEncoder().encode(`${path}\n${stamp}\n${nonce}\n${body}`))
  return fetch(endpoint+path,{method:'POST',credentials:'omit',redirect:'error',targetAddressSpace:'loopback',signal,headers:{'Content-Type':'application/json','X-Device-Id':device.id,'X-Device-Time':stamp,'X-Device-Nonce':nonce,'X-Device-Signature':btoa(String.fromCharCode(...new Uint8Array(signature)))},body})
}
