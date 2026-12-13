// Only unsubmitted changes, never a cache of remote snapshots.
const dbp=new Promise((resolve,reject)=>{
 const req=indexedDB.open('newhomedb-outbox-1',1)
 req.onupgradeneeded=()=>req.result.createObjectStore('pending')
 req.onerror=()=>reject(req.error)
 req.onsuccess=()=>resolve(req.result)
})
dbp.catch(()=>{})
async function operation(fn){
 const db=await dbp
 return new Promise((resolve,reject)=>{
 const tx=db.transaction('pending','readwrite')
 const req=fn(tx.objectStore('pending'))
 tx.oncomplete=()=>resolve(req.result)
 tx.onabort=()=>reject(tx.error)
 })
}
const bytes=new TextEncoder()
export async function persist(uid,module,value){
 const id=uid+'/'+module
 const key=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt'])
 const iv=crypto.getRandomValues(new Uint8Array(12))
 const data=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:bytes.encode(id)},key,bytes.encode(value))
 const revision=crypto.randomUUID()
 await operation(s=>s.put({key,iv,data,revision},id))
 return revision
}
export async function recover(uid,module){
 const id=uid+'/'+module
 const record=await operation(s=>s.get(id))
 if(!record)return
 const {key,iv,data,revision}=record
 const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:bytes.encode(id)},key,data)
 return {value:new TextDecoder().decode(plain),revision}
}
export function discard(uid,module,revision){
 const id=uid+'/'+module
 return operation(s=>{
 const r=s.get(id)
 r.onsuccess=()=>{if(r.result?.revision===revision)s.delete(id)}
 return r
 })
}
