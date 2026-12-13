import {persist,recover,discard} from './outbox.js'
import {initializeApp} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js'
import {getAuth,GoogleAuthProvider,onAuthStateChanged,signInWithPopup,signOut} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js'
import {getFirestore,doc,collection,getDocFromServer,getDocsFromServer,runTransaction,onSnapshot} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js'
import config from './config.js'
if(!config){document.querySelector("main").textContent="等待 Firebase 專案啟用";throw Error("Missing Firebase config")}
const app=initializeApp(config,'cash-private')
const auth=getAuth(app)
const store=getFirestore(app)
const main=document.querySelector('main')
let locked=false,stop,started=false,receive
const keys=['cash','loans','memos','prefs']
const stores=Object.fromEntries(keys.map(key=>[key,{ref:doc(store,key,'private'),queue:Promise.resolve(),pending:0}]))
const dialog=document.querySelector('dialog')
let ready=false,uid,loading=true
const dirty=new Set()
function deliver(){
 if(locked||loading||keys.some(k=>stores[k].base===undefined))return
 if(ready&&(dialog.open||document.activeElement?.matches('textarea,input')))return
 const data={}
 for(const k of dirty){
  if(stores[k].pending||ready&&staged.has(k))continue
  const raw=staged.get(k)?.value??stores[k].remote
  data[k]=raw===null?null:JSON.parse(raw)
  stores[k].base=stores[k].remote
  dirty.delete(k)
 }
 if(Object.keys(data).length){
  const {cash,...rest}=data
  receive(cash,Object.fromEntries(Object.entries(rest).filter(([,v])=>v!==null)))
  ready=true
 }
}
dialog.addEventListener('close',()=>queueMicrotask(deliver))
document.addEventListener('focusout',()=>setTimeout(deliver,0))
function gate(message,label,action){
 document.querySelector('dialog').close()
 if(!main.querySelector('.entry'))main.replaceChildren(document.querySelector('#entry').content.cloneNode(true))
 main.querySelector('p').textContent=message
 const button=main.querySelector('button')
 button.hidden=!label
 button.textContent=label||''
 if(label==='使用 Google 登入'){
 const logo=document.createElement('span')
 logo.textContent='G';logo.setAttribute('aria-hidden','true')
 logo.style.cssText='font:bold 18px Arial;background:white;color:#245ab6;border-radius:50%;padding:4px 7px'
 button.prepend(logo)
 }
 button.onclick=action
}
export async function logout(){
 if(localStorage.posPush==='on'){
  localStorage.posPush='off'
  try{await navigator.serviceWorker.controller?.postMessage({action:'mute'})}catch{}
  try{await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription().then(s=>s?.unsubscribe())}catch{}
 }
 await signOut(auth);location.reload()
}
function fail(error){
 locked=true
 stop?.()
 if(error.code==='permission-denied')gate('此帳戶未獲授權','切換帳戶',logout)
 else gate(error.message==='conflict'?'另一部裝置已更新，未覆蓋雲端資料。':'未能確認同步結果，請重新載入核對帳簿。','重新載入',()=>location.reload())
}
export function connect(apply){
 onAuthStateChanged(auth,user=>{
  if(started){locked=true;stop?.();main.replaceChildren();document.querySelector('dialog').close();location.reload();return}
  if(!user){
   function login(msg){
   gate(msg,'使用 Google 登入',async()=>{
    gate('請在 Google 視窗選擇帳戶…')
    try{await signInWithPopup(auth,new GoogleAuthProvider())}
    catch(e){if(!started)login(e.code==='auth/popup-blocked'?'請允許彈出視窗再登入。':'登入未完成，請再試一次。')}
   })
   }
   login('登入後，手機與平板可同步查看現金結餘及紀錄。')
   return
  }
  gate('正在確認帳戶權限及同步帳簿…')
  started=true
  receive=apply
  uid=user.uid
  Promise.all(keys.map(async key=>{
   const item=await recover(uid,key)
   if(item)staged.set(key,item)
  })).then(()=>{loading=false;deliver()}).catch(()=>{loading=false;deliver()})
  const off=[]
  stop=()=>off.forEach(fn=>fn())
  for(const k of keys){
   const b=stores[k]
   off.push(onSnapshot(b.ref,{includeMetadataChanges:true},s=>{
    if(locked||s.metadata.hasPendingWrites)return
    if(s.metadata.fromCache){
     if(!ready)gate('等待網絡連線…','重新連線',()=>location.reload())
     return
    }
    const value=s.exists()?s.data().value:null
    if(b.base===value&&!b.pending&&!dirty.has(k))return
    b.remote=value
    if(b.base===undefined)b.base=value
    dirty.add(k)
    try{deliver()}catch(e){fail(e)}
   },fail))
  }
 })
}
export const write=data=>writeModule('cash',data)
export function writeModule(key,data){
 const b=stores[key],value=JSON.stringify(data)
 b.pending++
 b.queue=b.queue.then(async()=>{
  if(locked||!ready)return false
  if(!navigator.onLine||staged.has(key)){await stage(key,value);return true}
  await runTransaction(store,async tx=>{
   const s=await tx.get(b.ref)
   if(locked||(s.exists()?s.data().value:null)!==b.base)throw Error('conflict')
   tx.set(b.ref,{value})
  })
  b.base=value
  if(b.remote===value)dirty.delete(key)
  return true
 }).catch(async e=>{
  if(e.message==='conflict'||e.code==='unavailable'||!navigator.onLine){await stage(key,value);return true}
  fail(e);return false
 }).finally(()=>{b.pending--;if(!b.pending)deliver()})
 return b.queue
}
export function backupPayload(){
 if(!ready||locked||staged.size||keys.some(k=>stores[k].pending||dirty.has(k)))throw Error('pending')
 return JSON.stringify({version:6,created:Date.now(),data:Object.fromEntries(keys.map(k=>[k,stores[k].base]))})
}
export async function restorePayload(data){
 if(!ready||locked||staged.size||keys.some(k=>stores[k].pending||dirty.has(k)))throw Error('pending')
 await runTransaction(store,async tx=>{
  const snapshots=await Promise.all(keys.map(k=>tx.get(stores[k].ref)))
  for(const [i,k] of keys.entries()){
   const s=snapshots[i]
   if((s.exists()?s.data().value:null)!==stores[k].base)throw Error('conflict')
   if(data[k]!==null)tx.set(stores[k].ref,{value:data[k]})
  }
 })
}
const staged=new Map()
async function stage(key,value){
 let revision
 try{revision=await persist(uid,key,value)}catch{}
 staged.set(key,{value,revision})
 document.dispatchEvent(new Event('pending-sync'))
}
export const temporary=()=>[...staged.values()].some(x=>!x.revision)
export const pendingChanges=()=>[...staged.keys()]
export async function inspectChange(k){
 const item=staged.get(k)
 if(!item)return
 const s=await getDocFromServer(stores[k].ref)
 const remote=s.exists()?s.data().value:null
 return {local:JSON.parse(item.value),remote:JSON.parse(remote),version:remote}
}
export async function reconcile(k,version,local){
 const b=stores[k],item=staged.get(k)
 if(!item||locked||b.pending)throw Error('conflict')
 const chosen=local?item.value:version
 await runTransaction(store,async tx=>{
 const snap=await tx.get(b.ref)
 if((snap.exists()?snap.data().value:null)!==version)throw Error('conflict')
 if(local)tx.set(b.ref,{value:chosen})
 })
 if(item.revision)await discard(uid,k,item.revision)
 if(staged.get(k)!==item||b.pending)throw Error('conflict')
 staged.delete(k);b.remote=b.base=chosen;dirty.add(k)
 document.dispatchEvent(new Event('pending-sync'))
 return true
}
window.addEventListener('online',()=>document.dispatchEvent(new Event('pending-sync')))

export async function devicePush(enable){
 if(!uid||uid!==auth.currentUser?.uid||!navigator.onLine||locked||!('Notification' in window))throw Error()
 if(enable&&await Notification.requestPermission()!=='granted')throw Error()
 const {getMessaging,getToken,deleteToken}=await import('https://www.gstatic.com/firebasejs/11.10.0/firebase-messaging.js')
 const client=getMessaging(app)
 const reg=await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(Error('worker timeout')),12000))])
 if(!reg.active||reg.scope!==new URL('./',location.href).href)throw Error('scope')
 const id=localStorage.posDevice||crypto.randomUUID()
 localStorage.posDevice=id
 const token=enable?await getToken(client,{serviceWorkerRegistration:reg,vapidKey:'BH0wJxPAqcUvTi5auEyazlfPJ4-8MOAKjzXx2e5sexJTlDWRSJCHEYXW0hbd_1lhg5YRFqHJv-W_9urU1btAooA'}):null
 if(enable&&!token)throw Error()
 const ref=doc(store,'devices','private')
 await runTransaction(store,async tx=>{
 const snap=await tx.get(ref),devices=snap.exists()?JSON.parse(snap.data().value):{}
 for(const key of Object.keys(devices))if(devices[key]===token)delete devices[key]
 if(enable)devices[id]=token
 else delete devices[id]
 tx.set(ref,{value:JSON.stringify(devices)})
 })
 reg.active.postMessage({action:enable?'allow':'mute'})
 localStorage.posPush=enable?'on':'off'
 if(!enable)await deleteToken(client).catch(()=>{})
}
