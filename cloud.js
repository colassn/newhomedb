import {initializeApp} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js'
import {getAuth,GoogleAuthProvider,onAuthStateChanged,signInWithPopup,signOut} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js'
import {getFirestore,doc,collection,getDocFromServer,getDocsFromServer,runTransaction,onSnapshot} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js'
import config from './config.js'
if(!config){document.querySelector("main").textContent="等待 Firebase 專案啟用";throw Error("Missing Firebase config")}
const app=initializeApp(config,'cash-private')
const auth=getAuth(app)
const store=getFirestore(app)
const ref=doc(store,'cash','private'),main=document.querySelector('main')
let previous=null, pending=0, queue=Promise.resolve(),locked=false,stop, started=false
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
export async function logout(){await signOut(auth);location.reload()}
function fail(error){
 locked=true
 stop?.()
 if(error.code==='permission-denied')gate('此帳戶未獲授權','切換帳戶',logout)
 else gate(error.message==='conflict'?'另一部裝置已更新，未覆蓋雲端資料。':'未能確認同步結果，請重新載入核對帳簿。','重新載入',()=>location.reload())
}
export function connect(apply){
 onAuthStateChanged(auth,user=>{
  if(started){main.replaceChildren();document.querySelector('dialog').close();location.reload();return}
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
  stop=onSnapshot(ref,{includeMetadataChanges:true},s=>{
   if(locked||s.metadata.hasPendingWrites)return
   if(s.metadata.fromCache){if(previous!==null)fail(Error('offline'));else gate('等待網絡連線…','重新連線',()=>location.reload());return}
   const value=s.exists()?s.data().value:null
   if(pending||value===previous&&main.querySelector('header'))return
   try{
    if(document.querySelector('dialog').open)throw Error('conflict')
    previous=value
    apply(value===null?null:JSON.parse(value))
   }catch(e){fail(e)}
  },fail)
 })
}
export function write(data){
 const value=JSON.stringify(data)
 pending++
 queue=queue.then(async()=>{
  if(locked)return false
  await runTransaction(store,async tx=>{
   const s=await tx.get(ref)
   if(locked||(s.exists()?s.data().value:null)!==previous)throw Error('conflict')
   tx.set(ref,{value})
  })
  previous=value
  return true
 }).catch(e=>{fail(e);return false}).finally(()=>{pending--})
 return queue
}
