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
 main.innerHTML='<h1>現金管理</h1><p></p><button class="primary"></button>'
 main.querySelector('p').textContent=message
 const button=main.querySelector('button')
 button.textContent=label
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
   gate('私人帳簿 · 只限擁有人','使用 Google 登入',async()=>{
    try{await signInWithPopup(auth,new GoogleAuthProvider())}
    catch(e){main.querySelector('p').textContent='登入未完成 · '+e.code}
   })
   return
  }
  started=true
  stop=onSnapshot(ref,{includeMetadataChanges:true},s=>{
   if(locked||s.metadata.hasPendingWrites)return
   if(s.metadata.fromCache){if(previous!==null)fail(Error('offline'));else main.textContent='等待伺服器連線…';return}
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
