import {connect,write,logout,temporary,pendingChanges,inspectChange,reconcile,writeModule,backupPayload,restorePayload} from './cloud.js?v=6'
const $=s=>document.querySelector(s),main=$('main'),dlg=$('dialog'),I=k=>icons[k]
const tones=['var(--in)','var(--out)','var(--audit)','var(--move)'],opIcons=['arrow-down-left','arrow-up-right','list-checks','arrow-down-left']
const zero=()=>hkd.map(()=>0),sum=q=>q.reduce((s,n,i)=>s+n*hkd[i],0),money=v=>(v<0?'− ':'')+'HK$ '+(Math.abs(v)/100).toLocaleString('en-HK',{minimumFractionDigits:2}),esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const now=()=>Date.now(),day=86400000,date=t=>new Date(t+28800000).toISOString().slice(0,10),time=t=>date(t)+' '+new Date(t+28800000).toISOString().slice(11,16)
const palettes=['#198465','#4471db','#9762cc','#cc7046','#b94470']
let db,volatile=false,busy=false
function save(){return write(db)}
let tab=0,stockBox=0,cat=0,period=0,table=false,range=30,d=null,layer='',digit='',target,prev,stack=[],warning='',goalBox=-1
const name=i=>esc(db.boxes[i].name),total=()=>db.boxes.reduce((s,b)=>s+sum(b.q),0),dot=i=>'<i class="dot" style="background:'+palettes[i]+'"></i>'
const buttons=(names,active,action)=>'<div class="tabs">'+names.map((n,i)=>'<button data-act="'+action+':'+i+'" class="'+(i===active?'on':'')+'" aria-pressed="'+(i===active)+'">'+n+'</button>').join('')+'</div>'
const btn=(a,t,c='')=>'<button data-act="'+a+'" class="'+c+'">'+t+'</button>'
const line=(l,r,a='')=>(a?'<button data-act="'+a+'"':'<div')+' class="line"><span>'+l+'</span><b>'+r+'</b>'+(a?I('chevron-right')+'</button>':'</div>')
function track(x){return '<div class="track"><i style="background:var(--t);width:'+Math.min(100,x)+'%"></i></div>'}
function goal(i){
 const v=i<0?total():sum(db.boxes[i].q),g=i<0?db.goal:db.boxes[i].goal,p=g?v/g*100:0
 return '<button class="line" data-act="goal:'+i+'">'+(i<0?I('vault'):dot(db.boxes[i].color))+'<span>'+(i<0?'總儲蓄目標':name(i))+'<small>'+(g?'目標 '+money(g):'未設目標')+'</small></span><b>'+(i<0?p.toFixed(1)+'%':money(v))+(g?track(p):'')+'</b>'+I('chevron-right')+'</button>'
}
function at(t,i=-1){
 return db.boxes.reduce((s,b,j)=>{
 if(i!==-1&&j!==i)return s
 const ev=db.log.find(e=>e.at<=t&&(e.src===j||e.dst===j))
 const first=db.log.slice().reverse().find(e=>e.src===j||e.dst===j)
 const q=ev?(ev.src===j?ev.after:ev.destAfter):first?(first.src===j?first.before:first.destBefore):b.q
 return s+(t<(b.created||db.created)?0:sum(q))
 },0)
}
function history(limit){
 return db.log.slice(0,limit).map((e,i)=>line('<span style="color:'+tones[e.op]+'">'+cashOps[e.op]+'</span>　'+name(e.src)+(e.op===3?' → '+name(e.dst):'')+'<small>'+time(e.at)+'</small>',(e.op===0?'+ ':'')+money(e.op===3?-sum(e.delta):sum(e.delta)),'detail:'+i)).join('')
}
function boundary(){
 const t=new Date(now()+28800000)
 t.setUTCHours(0,0,0,0)
 if(period===0)t.setUTCDate(t.getUTCDate()-(t.getUTCDay()+6)%7)
 else if(period===1)t.setUTCDate(1)
 else t.setUTCMonth(0,1)
 return +t-28800000-1
}
let analysisBox=-1
function analysis(){
 const t=boundary(),valid=t>=(db.boxes[analysisBox]?.created||db.created),base=at(t,analysisBox),dates=[...new Set([now(),...db.log.map(e=>e.at),db.created])].sort((a,b)=>b-a).filter(u=>u>t)
 if(valid)dates.push(t)
 const max=Math.max(1,...dates.map(u=>at(u,analysisBox)))
 const diff=hkd.map((v,i)=>db.log.filter(e=>e.at>t).reduce((s,e)=>s+e.delta[i]*(analysisBox===-1?(e.op===3?0:1):e.src===analysisBox?1:e.dst===analysisBox?-1:0),0))
 return '<h2>結餘變化</h2><div class="picks">'+[-1,...db.boxes.keys()].map(j=>btn('analysisBox:'+j,j<0?'全部保管箱':name(j),analysisBox===j?'primary':'secondary')).join('')+'</div>'+buttons(['本週','本月','今年'],period,'period')+'<small>對比 '+date(t)+' 日終</small><strong class="big">'+(valid?money((analysisBox<0?total():sum(db.boxes[analysisBox].q))-base):'資料不足')+'</strong>'+line('期間收入',money(db.log.filter(e=>e.at>t&&(analysisBox<0||e.src===analysisBox)&&!e.op).reduce((s,e)=>s+sum(e.delta),0)))+line('期間支出',money(-db.log.filter(e=>e.at>t&&(analysisBox<0||e.src===analysisBox)&&e.op===1).reduce((s,e)=>s+sum(e.delta),0)))+'<h2>面額變化</h2>'+(valid?diff.map((v,i)=>v?line(labelOf(i),(v>0?'+':'')+v+(i<6?' 張':' 枚')):'').join('')||'未有變化':'未有完整期初庫存')+'</section><section><h2>結餘歷史'+btn('table',table?'睇圖表':'睇表格','link')+'</h2>'+dates.map(u=>line(time(u),money(at(u,analysisBox))+(table?'':track(100*at(u,analysisBox)/max)))).join('')
}
let page=0,sub='',person=-1,loanTab=0
const labels=['首頁','現金','借還','備忘'],glyphs=['house','wallet','hand-coins','notebook-pen']
const pages=['PersonalOS','現金管理','借還款','備忘錄']
const secondary={preferences:'功能與私隱',backup:'備份及還原',settings:'設定',appearance:'外觀與動態',security:'帳戶與安全',cashset:'現金設定',library:'功能庫',clock:'時鐘與秒錶',display:'展示模式',weather:'香港天氣',person:'個人明細',layout:'首頁配置',search:'搜尋'}
const modules={loans:{people:[],events:[],plans:[]},memos:{items:[]},prefs:{order:[0,1,2,3,4,5],quick:[6,7,8],theme:'system'}}
const pref=()=>modules.prefs
const darkMode=matchMedia('(prefers-color-scheme:dark)')
const isDark=()=>pref().theme==='system'?darkMode.matches:pref().theme==='dark'
function dock(){
 const at=i=>btn('page:'+i,I(glyphs[i])+labels[i],page===i?'on':'')
 return '<nav aria-label="主導覽">'+at(0)+at(1)+'<button class="add" aria-label="快捷操作" data-act="quick">'+I('plus')+'</button>'+at(2)+at(3)+'</nav>'
}
function render(root=main){
 if(!db)return
 if(root===main){
 document.documentElement.classList.toggle('dark',isDark())
 document.documentElement.classList.toggle('still',!!pref().still)
 document.documentElement.style.setProperty('--t',pref().accent&&!isDark()?pref().accent:'')
 }
 const content=sub?extra():page===0?home():page===1?cashBody():page===2?loans():notes()
 const header='<header><div>'+(sub?btn('back','‹ 返回','link'):'<button class="link" id="syncState" data-act="pending">'+syncLabel()+'</button>')+'<h1>'+(sub?secondary[sub]:pages[page])+'</h1></div>'+(!sub?'<button aria-label="設定" data-act="settings">'+I('settings-2')+'</button>':'')+'</header>'
 root.innerHTML='<div class="screen">'+header+content+'</div>'+(sub?'':dock())
}
let trail=[],positions=[0,0,0,0]
function openPage(key){
 if(dlg.open)close()
 trail.push([sub,scrollY]);sub=key;if(key==="display")hidden=!!pref().privateDisplay;manageWake();render();scrollTo(0,0);$('.screen').classList.add('page-in')
}
function backPage(){
 const [key,y]=trail.pop()||['',0]
 sub=key;if(key==="display")hidden=!!pref().privateDisplay;manageWake();render();scrollTo(0,y)
}
function go(i){
 if(dlg.open)close()
 if(!sub&&page===i)return
 positions[page]=scrollY
 const old=page
 const change=()=>{page=i;sub='';trail=[];render()}
 if(!sub)switchView('nav .on',change);else change()
 scrollTo(0,positions[i]);$('.screen').style.setProperty('--shift',Math.sign(i-old)*18+'px');$('.screen').classList.add('page-in')
}
function quick(){
 layer='quick'
 sheet('快捷操作','<h3>現金管理</h3>'+line('收入',I('arrow-down-left'),'fast:0')+line('支出',I('arrow-up-right'),'fast:1')+'<h3>借還款</h3>'+line('借出',I('hand-coins'),'lend')+line('收款',I('coins'),'receive')+'<h3>備忘錄</h3>'+line('快速備忘',I('notebook-pen'),'note'))
}
const shortcuts=[
 ['現金管理','wallet','page:1'],['借還款','hand-coins','page:2'],['備忘錄','notebook-pen','page:3'],['展示模式','monitor','open:display'],['時鐘','calendar-days','open:clock'],['香港天氣','monitor','open:weather'],['收入','arrow-down-left','fast:0'],['借出','hand-coins','lend'],['快速備忘','notebook-pen','note'],['支出','arrow-up-right','fast:1'],['收款','coins','receive'],['盤點','list-checks','fast:2'],['轉移','banknote','fast:3'],['搜尋','layout-grid','open:search'],['設定','settings-2','settings']]
function tiles(ids){
 return '<div class="ops">'+ids.map(i=>{const [title,icon,cmd]=shortcuts[i];return '<button data-act="'+cmd+'" style="--tone:'+tones[[0,3,2,3,2,3,0,1,2,1,0,2,3,3,0][i]]+'"><i>'+I(icon)+'</i>'+title+'</button>'}).join('')+'</div>'
}
const listPeople=()=>modules.loans.people.map((x,i)=>[x,i,remaining(i)]).filter(x=>x[2]>0)
const personName=i=>esc(modules.loans.people[i].name)
function unpaid(){return listPeople().map(([x,i,v])=>line(personName(i),money(v),'person:'+i)).join('')||'<small>目前沒有未還款項</small>'}
function todo(){return modules.memos.items.map((x,i)=>x.done?'':line(esc(x.text),'待辦','note:'+i)).join('')||'<small>今日沒有待辦</small>'}
function home(){
 return '<div class="columns"><section><div class="flex"><small>'+date(now())+'</small>'+btn('open:weather','<span class="weather">'+weatherText+'</span>','link')+'</div>'+tiles(pref().order)+'<div class="flex">'+btn('open:library','全部功能','link')+btn('open:search','搜尋','link')+'</div><h2>我的捷徑'+btn('open:layout','編輯','link')+'</h2>'+tiles(pref().quick)+'<h2>最近使用</h2>'+tiles(pref().recent||[])+'</section><section><h2>今日待辦</h2>'+todo()+'<h2>尚未還款</h2>'+unpaid()+reminders()+'<h2>最近現金操作</h2>'+history(3)+'</section></div>'
}
function toggle(key,label,on){
 return '<button class="line" role="switch" aria-checked="'+!!on+'" data-act="toggle:'+key+'">'+label+'<i class="switch"></i></button>'
}
function layout(){
 return ['order','quick'].map((key,j)=>'<h2>'+(j?'捷徑':'常用功能')+'</h2><section class="panel">'+pref()[key].map((n,i)=>'<div draggable="true" class="flex sort" data-sort="'+key+'-'+i+'"><span>'+shortcuts[n][0]+'</span><div class="flex">'+(i?btn('up:'+key+'-'+i,'上移','link'):'')+btn('remove:'+key+'-'+i,'移除','link')+'</div></div>').join('')+btn('addTile:'+key,'＋ 加入','link')+'</section>').join('')+btn('resetTiles','還原預設','line')
}
let restoreData
const syncNames={cash:'現金',loans:'借還款',memos:'備忘',prefs:'個人設定'}
function syncLabel(){return pendingChanges().length?'待核對 '+pendingChanges().length+' 項':navigator.onLine?'已連線':'離線'}
function syncPanel(){
 layer='pending'
 sheet('待核對變更','<p class="info">'+(temporary()?'裝置未能儲存，請勿關閉或重新載入。':'待核對內容已暫存於此裝置。')+'連線後選擇要保留的版本。</p>'+pendingChanges().map(k=>line(syncNames[k],'核對','diff:'+k)).join('')+errorSlot)
}
let comparison
async function diff(key){
 try{
 comparison=await inspectChange(key)
 const {local,remote}=comparison
 const left=JSON.stringify(local,null,2).split('\n'),right=JSON.stringify(remote,null,2).split('\n')
 let rows=''
 for(let i=0;i<Math.max(left.length,right.length);i++){
 if(left[i]!==right[i])rows+='<div class="pair"><code>'+esc(left[i]??'—')+'</code><code>'+esc(right[i]??'—')+'</code></div>'
 }
 layer='diff'
 sheet('核對'+syncNames[key],'<div class="pair"><b>此裝置</b><b>雲端</b></div>'+rows+'<p class="info">選擇會套用至整份'+syncNames[key]+'資料，另一版本的差異會被取代。</p>'+errorSlot,btn('remote:'+key,'保留雲端','secondary')+btn('local:'+key,'提交本機版本','primary'),true)
 }catch{failForm('請連線後再核對。')}
}
document.addEventListener('pending-sync',()=>{
 const status=$('#syncState')
 if(status)status.textContent=syncLabel()
})
function backupPage(){
 return '<h2>資料備份</h2><p class="info">檔案包含私人資料，請妥善保管。還原前會先核對各項數量，不會自動提交。</p>'+btn('export','下載備份','line')+btn('import','選擇備份檔案','line')+'<input type="file" hidden style="display:none" id="backupFile" accept=".json">'+errorSlot
}
function exportCopy(){
 const url=URL.createObjectURL(new Blob([backupPayload()],{type:'application/json'}))
 const a=document.createElement('a');a.href=url;a.download='PersonalOS-'+date(now())+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000)
}
function validateCopy(raw){
 const {version,data}=JSON.parse(raw)
 if(version!==6)throw Error()
 const clean={}
 for(const k of ['cash','loans','memos','prefs']){
 if(data[k]===null){clean[k]=null;continue}
 if(typeof data[k]!=='string'||new TextEncoder().encode(data[k]).length>1048000)throw Error()
 const x=JSON.parse(data[k],(name,v)=>{
 if(['__proto__','constructor','prototype'].includes(name)||typeof v==='string'&&!['text','title','name'].includes(name)&&/[<>"']/.test(v))throw Error()
 return v
 })
 const qty=q=>Array.isArray(q)&&q.length===13&&q.every(n=>Number.isSafeInteger(n)&&n>=0)
 if(k==='cash'&&(!x.boxes.length||!x.boxes.every(b=>typeof b.name==='string'&&qty(b.q)&&Number.isSafeInteger(b.goal))||!x.log.every(e=>qty(e.before)&&qty(e.after)&&x.boxes[e.src]&&[0,1,2,3].includes(e.op))||!Number.isSafeInteger(x.goal)))throw Error()
 if(k==='loans'&&(!x.people.every(p=>typeof p.name==='string')||!x.events.every(e=>x.people[e.person]&&Number.isSafeInteger(e.amount))||!x.plans.every(p=>Number.isSafeInteger(p.rate)&&p.rate>0&&/^\d{4}-\d\d$/.test(p.from))))throw Error()
 if(k==='memos'&&!x.items.every(m=>typeof m.text==='string'))throw Error()
 if(k==='prefs'&&![...x.order,...x.quick,...(x.recent||[])].every(i=>Number.isInteger(i)&&shortcuts[i]))throw Error()
 if(k==='loans'){
 for(const e of x.events){
 if(!Number.isSafeInteger(e.at)||!['lend','receive'].includes(e.type)||e.amount<1)throw Error()
 if(e.type==='lend'&&(!Number.isSafeInteger(e.paid)||e.paid<0||e.paid>e.amount||!/^[0-9a-f-]{36}$/i.test(e.id)))throw Error()
 }
 for(const p of x.plans){
 if(!/^(19|20)\d\d-(0[1-9]|1[012])$/.test(p.from)||!x.people[p.person]||!Array.isArray(p.payments))throw Error()
 for(const tx of p.payments)if(!Number.isSafeInteger(tx.amount)||tx.amount<1||planDue(p,tx.month)<0)throw Error()
 }
 }
 if(k==='cash'){
 if(!x.boxes[x.last]||!Number.isSafeInteger(x.created))throw Error()
 for(const e of x.log)if(!Number.isSafeInteger(e.at)||!Array.isArray(e.delta)||e.delta.length!==13||e.delta.some((n,i)=>!Number.isSafeInteger(n)||e.before[i]+n!==e.after[i])||e.op===3&&(!x.boxes[e.dst]||!qty(e.destBefore)||!qty(e.destAfter)))throw Error()
 if(x.draft&&(!qty(x.draft.q)||!x.boxes[x.draft.src]))throw Error()
 }
 clean[k]=data[k]
 }
 return clean
}
document.addEventListener('change',async e=>{
 if(e.target.id!=='backupFile'||!e.target.files.length)return
 try{
 const file=e.target.files[0]
 if(file.size>9000000)throw Error()
 restoreData=validateCopy(await file.text())
 const counts=[x=>x.log.length,x=>x.events.length,x=>x.items.length,x=>x.quick.length]
 const current=[db,L(),modules.memos,pref()]
 layer='restore'
 sheet('匯入前核對','<small>現有 → 還原後</small>'+Object.values(restoreData).map((v,i)=>line(['現金紀錄','借還紀錄','備忘','捷徑'][i],v===null?'保留現有':counts[i](current[i])+' → '+counts[i](JSON.parse(v)))).join('')+'<p class="info">確認後將下載目前備份，再以檔案取代相應資料。</p>'+errorSlot,btn('finish','取消','secondary')+btn('restore','確認還原','primary'))
 }catch{failForm('無法核對備份格式，未有改動資料。')}
})
function preferencesPage(){
 return '<h2>展示</h2>'+toggle('privateDisplay','預設遮罩',pref().privateDisplay)+toggle('awake','保持屏幕常亮',pref().awake)+toggle('biometric','解開遮罩時驗證裝置',!!localStorage.getItem('pos6-credential'))+'<small id="bioMsg" role="status"></small><h2>借還款</h2>'+toggle('remind','顯示訂閱提醒',pref().remind!==false)+btn('pushDevice',localStorage.posPush==='on'?'停用本機訂閱推送':'啟用本機訂閱推送','line')+'<small id="pushStatus" role="status">只提醒有訂閱款項待核對</small><h2>備忘</h2>'+toggle('completed','顯示已完成',pref().completed!==false)
}
let wake
async function manageWake(){
 if(wake){await wake.release().catch(()=>{});wake=null}
 if(sub==='display'&&pref().awake&&navigator.wakeLock&&!document.hidden){
 try{wake=await navigator.wakeLock.request('screen')}catch{}
 }
}
document.addEventListener('visibilitychange',manageWake)
const randomBytes=()=>crypto.getRandomValues(new Uint8Array(32))
const credentialKey='pos6-credential'
async function deviceCheck(){
 const key=localStorage.getItem(credentialKey)
 if(!key)return false
 try{
 const credential=await navigator.credentials.get({publicKey:{challenge:randomBytes(),userVerification:'required',allowCredentials:[{type:'public-key',id:Uint8Array.from(atob(key),c=>c.charCodeAt(0))}],timeout:45000}})
 return !!credential&&!!(new Uint8Array(credential.response.authenticatorData)[32]&4)
 }catch{return false}
}
async function configureDevice(){
 try{
 if(localStorage.getItem(credentialKey)){
 if(!await deviceCheck())throw Error()
 localStorage.removeItem(credentialKey)
 }else{
 if(!await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable())throw Error()
 const c=await navigator.credentials.create({publicKey:{challenge:randomBytes(),rp:{name:'PersonalOS'},user:{id:randomBytes(),name:'PersonalOS',displayName:'裝置私隱遮罩'},pubKeyCredParams:[{alg:-7,type:'public-key'},{alg:-257,type:'public-key'}],authenticatorSelection:{authenticatorAttachment:'platform',userVerification:'required'},timeout:45000}})
 localStorage.setItem(credentialKey,btoa(String.fromCharCode(...new Uint8Array(c.rawId))))
 }
 render()
 }catch{if($('#bioMsg'))$('#bioMsg').textContent='此裝置未能完成驗證。請檢查裝置鎖及瀏覽器支援。'}
}
function pressSwitch(e){
 const button=e.target.closest('[role=switch]')
 if(!button)return
 const start=e.clientX
 function done(end){
 if(Math.abs(end.clientX-start)>18){
 pressed=true
 if((end.clientX>start)!==(button.getAttribute('aria-checked')==='true'))act(button.dataset.act)
 }
 document.removeEventListener('pointerup',done)
 document.removeEventListener('pointercancel',abort)
 }
 function abort(){document.removeEventListener('pointerup',done)}
 document.addEventListener('pointerup',done)
 document.addEventListener('pointercancel',abort,{once:true})
}
document.addEventListener('pointerdown',pressSwitch)
function settingsPage(){
 if(sub==='preferences')return preferencesPage()
 if(sub==='backup')return backupPage()
 if(sub==='appearance')return '<h2>主題</h2>'+buttons(['跟隨系統','淺色','深色'],['system','light','dark'].indexOf(pref().theme),'theme')+toggle('still','減少動態效果',pref().still)+'<h2>主題顏色</h2>'+['松綠','海藍','葡萄紫'].map((x,i)=>line(x,pref().accent===['#096754','#1d60cd','#7844bf'][i]?'✓':'','accent:'+i)).join('')
 if(sub==='security')return '<h2>Google 登入</h2>'+line('存取權限','只限擁有人')+line('網絡',navigator.onLine?'已連線':'離線')+btn('logout','登出','line')
 if(sub==='cashset')return '<h2>大額提示門檻（HK$）</h2><input id="limit" inputmode="decimal" value="'+(db.limit||50000)/100+'"><small id="err"></small>'+btn('limit','儲存','line')+btn('goal:-1','總儲蓄目標','line')
 return '<h2>帳戶</h2><section class="panel">'+line('登入與安全','Google','open:security')+'</section><h2>個人化</h2><section class="panel">'+line('外觀與動態','','open:appearance')+toggle('dark','深色模式',isDark())+toggle('system','跟隨系統',pref().theme==='system')+line('首頁與捷徑','','open:layout')+'</section><h2>功能</h2><section class="panel">'+line('現金管理','','open:cashset')+line('展示、借還與備忘','','open:preferences')+line('備份及還原','','open:backup')+'</section>'
}
function extra(){
 if(sub==='layout')return layout()
 if(sub==='library')return tiles(shortcuts.map((_,i)=>i))
 if(sub==='search')return '<input id="find" aria-label="搜尋" placeholder="搜尋功能、人物、備忘或保管箱"><section id="matches">'+results('')+'</section>'
 if(['clock','weather','display'].includes(sub))return displayPage()
 if(sub==='person')return personPage()
 return settingsPage()
}
function results(q){
 const match=s=>s.toLowerCase().includes(q.trim().toLowerCase())
 return [...shortcuts.map(([x,_,cmd])=>[x,'功能',cmd]),...db.boxes.map((b,i)=>[b.name,'保管箱','vault:'+i]),...modules.loans.people.map((x,i)=>[x.name,'借還','person:'+i]),...modules.memos.items.map((x,i)=>[x.text,'備忘','note:'+i])].filter(([x])=>match(x)).map(([x,k,c])=>line(esc(x),k,c)).join('')||'<small>找不到結果</small>'
}
document.addEventListener('input',e=>{if(e.target.id==='find')$('#matches').innerHTML=results(e.target.value)})
let sorting
document.addEventListener('dragstart',e=>{sorting=e.target.closest('.sort')?.dataset.sort})
document.addEventListener('dragover',e=>{if(sorting)e.preventDefault()})
function reorder(dest){
 if(!dest||!sorting)return
 const [key,i]=sorting.split('-'),[k,j]=dest.split('-')
 if(key!==k||i===j)return
 const arr=pref()[key];arr.splice(+j,0,arr.splice(+i,1)[0]);syncPref()
}
document.addEventListener('drop',e=>{e.preventDefault();reorder(e.target.closest('.sort')?.dataset.sort);sorting=null})
function syncPref(){render();return put('prefs')}
function more(a,arg,i){
 const p=pref()
 switch(a){
 case 'vault':tab=1;stockBox=i;return go(1)
 case 'toggle':
 if(arg==='biometric')return configureDevice()
 if(['completed','remind'].includes(arg))p[arg]=p[arg]===false
 else if(arg==='dark')p.theme=isDark()?'light':'dark'
 else if(arg==='system')p.theme=p.theme==='system'?(isDark()?'dark':'light'):'system'
 else p[arg]=!p[arg]
 break
 case 'theme':if(pref().theme===['system','light','dark'][i])return;return switchView('main .tabs .on',()=>{p.theme=['system','light','dark'][i];syncPref()})
 case 'accent':p.accent=['#096754','#1d60cd','#7844bf'][i];break
 case 'up':case 'remove':case 'add':{
 const [key,n]=arg.split('-'),arr=p[key]
 if(a==='up')arr.splice(n-1,0,arr.splice(+n,1)[0])
 else if(a==='add'){arr.push(+n);close()}
 else arr.splice(+n,1)
 break}
 case 'addTile':layer='layout';return sheet('加入入口',shortcuts.map(([x],n)=>p[arg].includes(n)?'':btn('add:'+arg+'-'+n,x,'line')).join('')||'已加入全部入口')
 case 'resetTiles':p.order=[0,1,2,3,4,5];p.quick=[6,7,8];break
 default:return moduleAction(a,arg,i)
 }
 syncPref()
}
darkMode.addEventListener('change',()=>{if(db&&!dlg.open)render()})
const L=()=>modules.loans
const debt=x=>x.amount-x.paid
const debts=i=>L().events.filter(x=>x.person===i&&x.type==='lend')
const remaining=i=>debts(i).reduce((s,x)=>s+debt(x),0)
const outstanding=()=>L().people.reduce((s,_,i)=>s+remaining(i),0)
const failForm=msg=>{$('#formErr').textContent=msg}
const errorSlot='<small class="error" id="formErr" role="alert"></small>'
const field=(id,label,value='')=>'<label><small>'+label+'</small><input maxlength="80" id="'+id+'" value="'+esc(value)+'"></label>'
const options=(names,cmd)=>'<div class="picks">'+names.map((x,i)=>btn(cmd+':'+i,esc(x),'secondary')).join('')+'</div>'
const val=id=>$('#'+id).value.trim()
const cents=s=>/^\d{1,8}(\.\d{1,2})?$/.test(s)?Math.round(+s*100):0
const ledgerRows=(records)=>records.map(x=>line(personName(x.person)+' · '+esc(x.title)+'<small>'+time(x.at)+'</small>','<span style="color:var(--'+(x.type==='lend'?'out':'in')+')">'+money(x.amount)+'</span>','person:'+x.person)).join('')
function loanChart(events){
 const rows=new Map()
 for(const x of events){
 const key=monthKey(x.at)
 const pair=rows.get(key)||[0,0]
 pair[x.type==='lend'?0:1]+=x.amount;rows.set(key,pair)
 }
 const max=Math.max(1,...[...rows.values()].flat())
 const planRows=L().plans.map((p,i)=>line(esc(p.title)+' · '+personName(p.person),money(planDue(p,monthKey())),'subscription:'+i)).join('')
 return '<h2>每月借還</h2>'+[...rows].sort(([a],[b])=>b.localeCompare(a)).map(([m,pair])=>'<h3>'+m+'</h3>'+pair.map((n,j)=>line(j?'收回':'借出',money(n))+track(n/max*100).replace('var(--t)',j?'var(--in)':'var(--out)')).join('')).join('')+'<h2>本月訂閱尚欠</h2>'+planRows
}
function goalHistory(i,g){
 const snapshots=db.log.filter(e=>i===-1||[e.src,e.dst].includes(i))
 return '<h3>儲蓄進度 · 按目前目標</h3>'+snapshots.map(e=>{const v=at(e.at,i);return line(time(e.at),money(v)+(g?'　'+(100*v/g).toFixed(1)+'%':''))}).join('')
}
function minPieces(q,value){
 const first=solve(q,value)
 if(!first)return null
 let best=first,count=first.reduce((s,x)=>s+x,0)
 const work=zero(),rest=zero()
 for(let i=12;i>=0;i--)rest[i]=(rest[i+1]||0)+q[i]*hkd[i]
 function next(i,left,used){
 if(!left){if(used<count){count=used;best=work.slice(0,i).concat(zero().slice(i))}return}
 if(i>=13||left>rest[i]||used+Math.ceil(left/hkd[i])>=count)return
 const low=Math.max(0,Math.ceil((left-(rest[i+1]||0))/hkd[i]))
 for(let n=Math.min(q[i],Math.floor(left/hkd[i]));n>=low;n--){
 const remain=left-n*hkd[i]
 if(remain&&i<12&&used+n+Math.ceil(remain/hkd[i+1])>=count)break
 work[i]=n;next(i+1,remain,used+n)
 }
 }
 next(0,value,0)
 return best
}
let dragTile
document.addEventListener('pointerdown',e=>{
 const row=e.target.closest('.sort')
 if(!row||e.target.closest('button')||e.pointerType==='mouse')return
 dragTile={row,y:e.clientY}
 sorting=row.dataset.sort
 row.setPointerCapture(e.pointerId)
})
document.addEventListener('pointermove',e=>{
 if(!dragTile)return
 const {row,y}=dragTile
 row.style.translate='0 '+(e.clientY-y)+'px';row.classList.add('lifting')
})
function releaseTile(e){
 if(!dragTile)return
 const {row}=dragTile
 row.style.translate='';row.classList.remove('lifting');dragTile=null
 if(e.type==='pointerup')reorder(document.elementFromPoint(e.clientX,e.clientY)?.closest('.sort')?.dataset.sort)
 sorting=null
}
document.addEventListener('pointerup',releaseTile)
document.addEventListener('pointercancel',releaseTile)
function loanSummary(records){
 const lent=records.filter(x=>x.type==='lend').reduce((s,x)=>s+x.amount,0)
 const paid=records.filter(x=>x.type==='receive').reduce((s,x)=>s+x.amount,0)
 return line('累計借出',money(lent))+line('累計收回',money(paid))
}
function loans(){
 const l=L(),v=outstanding()
 const rows=l.people.map((x,i)=>line(personName(i),money(remaining(i)),'person:'+i)).join('')
 const overview='<h2>尚未還款</h2>'+unpaid()+'<h2>最近往來</h2>'+ledgerRows(l.events.slice(0,5))
 const chart=loanSummary(l.events)+loanChart(l.events)+'<h2>尚欠分布</h2>'+listPeople().map(([x,i,n])=>line(personName(i),money(n),'person:'+i)+track(100*n/v)).join('')
 return (l.draft?btn('resumeLoan','繼續借還款草稿','line'):'')+buttons(['總覽','人物','紀錄','分析'],loanTab,'loantab')+'<div class="columns"><section class="hero"><small>尚未收回</small><b class="big">'+money(v)+'</b><div class="flex">'+btn('lend','借出','primary red')+btn('receive','收款','primary green')+'</div>'+line('聚餐夾錢','平均分配','split')+line('訂閱管理',l.plans.length+' 項','plans')+'</section><section>'+([overview,rows,ledgerRows(l.events),chart][loanTab]||'<small>暫無紀錄</small>')+'</section></div>'
}
function personPage(){
 const l=L(),events=l.events.filter(x=>x.person===person)
 return '<h2>'+personName(person)+'</h2><small>尚欠</small><strong class="big">'+money(remaining(person))+'</strong>'+loanSummary(events)+'<div class="flex">'+btn('lend:'+person,'新增借出','primary red')+btn('receive:'+person,'收款','primary green')+'</div><h2>逐筆還款進度</h2>'+debts(person).map(x=>line(esc(x.title)+'<small>'+time(x.at)+' · 原額 '+money(x.amount)+'</small>',money(debt(x)))+track(100*x.paid/x.amount)+'<small>已還 '+(x.paid/x.amount*100).toFixed(1)+'%</small>'+events.flatMap(y=>(y.parts||[]).filter(p=>p.id===x.id).map(p=>line(time(y.at),money(p.amount)))).join('')).join('')+'<h2>往來時間線</h2>'+ledgerRows(events)
}
let form,proposal,draftTimer,noteIndex=-1
function saveForm(){
 clearTimeout(draftTimer)
 if(!dlg.open)return
 if(layer==='loan'){
 form.name=$('#who')?.value
 form.title=$('#reason')?.value||''
 L().draft=structuredClone(form)
 draftTimer=setTimeout(()=>put('loans'),600)
 }
 if(layer==='note'){
 modules.memos.draft={text:$('#memo').value,id:modules.memos.items[noteIndex]?.at}
 draftTimer=setTimeout(()=>put('memos'),600)
 }
}
document.addEventListener('input',e=>{if(['memo','who','reason'].includes(e.target.id))saveForm()})

function loanDate(){
 const t=new Date((form.at||now())+28800000)
 const y=t.getUTCFullYear(),m=t.getUTCMonth(),n=t.getUTCDate()
 const offset=(new Date(Date.UTC(y,m,1)).getUTCDay()+6)%7
 const days=new Date(Date.UTC(y,m+1,0)).getUTCDate()
 layer='loanDate'
 sheet('香港日期與時間','<div class="flex">'+btn('monthJump:-1','上月','link')+'<b>'+y+'年 '+(m+1)+'月</b>'+btn('monthJump:1','下月','link')+'</div><div class="calendar">'+[...'一二三四五六日'].map(x=>'<small>'+x+'</small>').join('')+'<span></span>'.repeat(offset)+Array.from({length:days},(_,j)=>btn('dayPick:'+(j+1),j+1,j+1===n?'chosen':'')).join('')+'</div><div class="flex">'+btn('minutes:-60','−時','link')+btn('minutes:-1','−分','link')+'<b>'+time(t.getTime()-28800000).slice(11)+'</b>'+btn('minutes:1','＋分','link')+btn('minutes:60','＋時','link')+'</div>',btn('nowDate','自動時間','secondary')+btn('acceptDate','完成','primary'))
}
function loanForm(type,id){
 layer='loan'
 const l=L(),out=type==='lend'
 const recent=[...new Set([...l.events.map(x=>x.person),...l.people.map((_,i)=>i)])].filter(i=>out||remaining(i))
 const pick=recent.map(i=>btn('choose:'+i,personName(i)+'　'+money(remaining(i)),'secondary')).join('')
 const who=form.name??(form.id===undefined?'':l.people[form.id].name)
 sheet(out?'新增借出':'指定還款','<small>'+(out?'最近往來':'尚未還款')+'</small><div class="picks">'+pick+'</div>'+(out?field('who','姓名或暱稱',who):'<h2>'+esc(who||'請選擇還款人')+'</h2>')+
 (!out?debts(form.id).filter(debt).map(x=>line(esc(x.title)+'<small>'+time(x.at)+'</small>',(form.ids.includes(x.id)?'第 '+(form.ids.indexOf(x.id)+1)+' 筆　':'')+money(debt(x)),'allocate:'+x.id)).join(''):'')+
 '<div class="amount" id="num">'+esc(form.sum||'0')+'</div>'+options([50,100,200,500],'preset')+'<div class="pad">'+[1,2,3,4,5,6,7,8,9,'.',0,'⌫'].map(k=>btn('key:'+k,k)).join('')+'</div>'+btn('expand','更多選項','link')+'<div id="moreLoan" hidden>'+field('reason','備註',form.title)+line('香港時間',form.at?time(form.at):'自動','loanDate')+'</div>'+errorSlot,btn('checkLoan','核對','primary '+(out?'red':'green')))
}
function lendEvent(id,n,title,at=now()){return {type:'lend',person:id,amount:n,paid:0,title,at,id:crypto.randomUUID()}}
let reviseProposal
function previewLoan(next,title,body){
 const previousLayer=layer
 const fields=[...dlg.querySelectorAll('input')].map(el=>[el.id,el.value])
 const index=previousLayer==='subscription'?Number(dlg.querySelector('[data-act^="pay:"]').dataset.act.split(':')[1]):-1
 const month=monthOffset
 reviseProposal=()=>{
 if(form)return loanForm(form.type)
 if(previousLayer==='subscription'){monthOffset=month;subscription(index)}
 else splitForm(previousLayer==='plan')
 for(const [id,value] of fields)$('#'+id).value=value
 }

 proposal=next;layer='loanreview'
 sheet('核對'+title,body+errorSlot,btn('revise','返回','secondary')+btn('saveLoan','確認'+title,'primary'))
}
function checkLoan(){
 const n=cents(form.sum),next=structuredClone(L()),out=form.type==='lend'
 delete next.draft;form.name=$('#who')?.value
 if(form.at>now())return failForm('交易時間不可遲於現在')
 if(!n)return failForm('請輸入有效金額')
 let id=form.id
 form.title=val('reason')
 if(out){
 const who=val('who')
 if(!who)return failForm('請輸入姓名')
 if(next.people[id]?.name!==who){
 if(next.people.some(x=>x.name===who))return failForm('已有同名人物，請選取現有人物或加入暱稱。')
 id=next.people.push({name:who})-1
 }
 next.events.unshift(lendEvent(id,n,form.title||'借出',form.at||now()))
 }else{
 if(id===undefined||!form.ids.length)return failForm('按扣減次序選擇借款')
 let left=n
 const parts=[]
 for(const key of form.ids){
 const x=next.events.find(y=>y.id===key&&y.person===id)
 if(x&&form.at&&form.at<x.at)return failForm('還款日期早於借出日期')
 if(!x)return failForm('借款已更新，請重新選擇')
 const amount=Math.min(left,debt(x))
 if(amount)parts.push({id:key,amount,at:x.at})
 x.paid+=amount;left-=amount
 }
 if(left)return failForm('金額超過所選借款尚欠總額')
 next.events.unshift({type:'receive',person:id,amount:n,title:form.title||'收款',parts,at:form.at||now()})
 }
 const title=out?'借出':'收款'
 previewLoan(next,title,'<h2>'+esc(next.people[id].name)+'</h2><div class="amount">'+money(n)+'</div>'+line('香港時間',time(next.events[0].at))+line('尚欠',money(remaining(id))+' → '+money(remaining(id)+(out?n:-n)))+(next.events[0].parts||[]).map(p=>line(time(p.at),money(p.amount))).join(''))
}
function splitForm(plan){
 layer=plan?'plan':'split'
 sheet(plan?'新增每月訂閱':'聚餐夾錢',field('members','朋友姓名，以逗號分隔，不包括自己')+field('price',plan?'每人每月 HK$':'總額 HK$（包括自己）')+(plan?field('service','訂閱名稱')+field('due','每月提醒日（1–31）','1'):'')+errorSlot,btn(plan?'checkPlan':'checkSplit','核對','primary'))
}
const monthKey=(at=now())=>date(at).slice(0,7)
function planDue(p,month){
 return p.rate-p.payments.filter(x=>x.month===month).reduce((s,x)=>s+x.amount,0)
}
function plans(){
 layer='plans'
 sheet('每月訂閱',L().plans.map((p,i)=>line(esc(p.title)+' · '+personName(p.person)+'<small>每月 '+p.due+' 日　'+money(p.rate)+'</small>',money(planDue(p,monthKey())),'subscription:'+i)).join('')||'未有訂閱',btn('plan','新增訂閱','primary'))
}
let monthOffset=0
function selectedMonth(){const m=new Date(monthKey()+'-01T00:00:00Z');m.setUTCMonth(m.getUTCMonth()+monthOffset);return m.toISOString().slice(0,7)}
function subscription(i){
 const p=L().plans[i],month=selectedMonth()
 layer='subscription'
 sheet(esc(p.title)+' · '+personName(p.person),'<div class="flex">'+btn('earlier:'+i,'上月','link')+month+btn('later:'+i,'下月','link')+'</div>'+line('尚欠',money(planDue(p,month)))+field('fee','收款 HK$（多付自動抵扣往後月份）')+p.payments.map(x=>line(x.month+' '+(x.waive?'豁免':'實收'),money(x.amount))).join('')+errorSlot,btn('waive:'+i,'豁免','secondary')+btn('pay:'+i,'核對收款','primary'))
}
function notes(){
 const items=modules.memos.items
 return btn('note','＋ 快速備忘','primary')+btn('allnotes','全部備忘','link')+(modules.memos.draft?btn('resumeNote','繼續備忘草稿','line'):'')+(pref().completed===false?['待辦']:['待辦','已完成']).map((t,j)=>'<h2>'+t+'</h2>'+items.map((x,i)=>!!x.done===!!j?'<div class="flex">'+btn('done:'+i,x.done?'✓':'○','round')+line(esc(x.text),x.done?'還原前可編輯':'','note:'+i)+'</div>':'').join('')).join('')
}
async function moduleAction(a,arg,i){
 switch(a){
 case 'pending':return pendingChanges().length?syncPanel():openPage('security')
 case 'diff':return diff(arg)
 case 'local':case 'remote':
 if(layer!=='diff')return
 busy=true
 try{await reconcile(arg,comparison.version,a==='local');close();if(a==='remote'&&comparison.remote===null)location.reload()}catch{failForm('資料已更新，請重新核對。')}finally{busy=false}
 return
 case 'forget':case 'retain':clearTimeout(draftTimer);if(a==='forget')delete modules[arg].draft;await put(arg);return close()
 case 'export':try{exportCopy()}catch{failForm('請等待同步完成')}return
 case 'import':return $('#backupFile').click()
 case 'restore':
 if(layer!=='restore'||!restoreData)return
 busy=true
 try{exportCopy();await restorePayload(restoreData);location.reload()}catch{failForm('還原未完成，請核對同步狀態。')}finally{busy=false}return
 case 'loantab':if(loanTab===i)return;return switchView('main .tabs .on',()=>{loanTab=i;render()})
 case 'person':if(sub==='person')return;person=i;return openPage('person')
 case 'resumeLoan':form=structuredClone(L().draft);return loanForm(form.type)
 case 'lend':case 'receive':form={type:a,id:arg===undefined?undefined:i,ids:[],sum:'',title:''};return loanForm(a)
 case 'choose':form.name=undefined;form.id=i;form.ids=[];return loanForm(form.type)
 case 'allocate':if(form.ids.includes(arg))form.ids.splice(form.ids.indexOf(arg),1);else form.ids.push(arg);return loanForm(form.type)
 case 'preset':form.sum=String([50,100,200,500][i]);$('#num').textContent=form.sum;saveForm();return
 case 'key':if(arg==='⌫')form.sum=form.sum.slice(0,-1);else if(/^\d{0,8}(\.\d{0,2})?$/.test(form.sum+arg))form.sum+=arg;$('#num').textContent=form.sum||'0';saveForm();return
 case 'loanDate':saveForm();return loanDate()
 case 'monthJump':case 'dayPick':case 'minutes':{
 const t=new Date((form.at||now())+28800000)
 if(a==='minutes')t.setUTCMinutes(t.getUTCMinutes()+i)
 else if(a==='dayPick')t.setUTCDate(i)
 else t.setUTCMonth(t.getUTCMonth()+i,1)
 form.at=t.getTime()-28800000;return loanDate()}
 case 'nowDate':delete form.at
 case 'acceptDate':loanForm(form.type);$('#moreLoan').hidden=false;return saveForm()
 case 'expand':$('#moreLoan').hidden=!$('#moreLoan').hidden;return
 case 'checkLoan':return checkLoan()
 case 'revise':return reviseProposal()
 case 'saveLoan':{
 if(layer!=='loanreview')return
 busy=true;dlg.inert=true
 clearTimeout(draftTimer);const ok=await put('loans',proposal)
 busy=false;dlg.inert=false
 if(!ok)return
 modules.loans=proposal;proposal=null;close();return}
 case 'split':case 'plan':form=null;return splitForm(a==='plan')
 case 'checkPlan':case 'checkSplit':{
 const names=val('members').split(/[,，、]/).map(x=>x.trim()).filter(Boolean),n=cents(val('price')),plan=a==='checkPlan'
 if(!names.length||new Set(names).size!==names.length||n<names.length+1)return failForm('請核對姓名、重複成員及金額')
 if(plan&&(!val('service')||!/^([1-9]|[12]\d|3[01])$/.test(val('due'))))return failForm('請核對名稱及提醒日')
 const next=structuredClone(L()),count=names.length+1
 const share=j=>Math.floor(n/count)+(j<n%count?1:0)
 let body=plan?'':line('自己',money(share(0)))
 names.forEach((name,j)=>{
 let id=next.people.findIndex(x=>x.name===name)
 if(id<0)id=next.people.push({name})-1
 if(plan)next.plans.push({title:val('service'),rate:n,due:+val('due'),person:id,from:monthKey(),payments:[]})
 else next.events.unshift(lendEvent(id,share(j+1),'聚餐代付'))
 body+=line(esc(name),money(plan?n:share(j+1)))
 })
 return previewLoan(next,plan?'訂閱':'夾錢',body)}
 case 'plans':form=null;return plans()
 case 'subscription':form=null;monthOffset=0;return subscription(i)
 case 'earlier':case 'later':monthOffset+=a==='later'?1:-1;return subscription(i)
 case 'waive':case 'pay':{
 const next=structuredClone(L()),p=next.plans[i],waive=a==='waive'
 let n=waive?planDue(p,selectedMonth()):cents(val('fee'))
 if(!n||selectedMonth()<p.from||n>p.rate*600)return failForm('請核對月份及金額')
 let body=''
 const startMonth=monthOffset
 while(n){
 const month=selectedMonth(),amount=Math.min(n,planDue(p,month))
 if(amount){p.payments.unshift({month,amount,waive,at:now()});body+=line(month,money(amount));n-=amount}
 monthOffset++
 }
 monthOffset=startMonth
 return previewLoan(next,waive?'豁免':'訂閱收款',body)}
 case 'allnotes':layer='allnotes';return sheet('全部備忘',modules.memos.items.map((m,j)=>line(esc(m.text),m.done?'已完成':'待辦','note:'+j)).join('')||'未有備忘',btn('finish','完成','primary'))
 case 'resumeNote':{
 const draft=modules.memos.draft
 const idx=modules.memos.items.findIndex(x=>x.at===draft.id)
 moduleAction('note','',idx);$('#memo').value=draft.text;return}
 case 'note':noteIndex=Number.isInteger(i)?i:-1;layer='note';return sheet('備忘錄','<textarea maxlength="4000" id="memo" placeholder="寫低一件事…">'+esc(modules.memos.items[i]?.text||'')+'</textarea>'+errorSlot,btn('storeNote:'+(Number.isInteger(i)?i:-1),'儲存','primary'))
 case 'storeNote':case 'done':{
 const m=structuredClone(modules.memos)
 if(a==='done')m.items[i].done=m.items[i].done?0:now()
 else{
 const text=val('memo');if(!text)return failForm('請輸入內容')
 clearTimeout(draftTimer);delete m.draft
 if(i<0)m.items.unshift({text,at:now(),done:0})
 else m.items[i].text=text
 }
 busy=true;const ok=await put('memos',m);busy=false
 if(ok){modules.memos=m;close()}return}
 default:return displayAction(a,arg,i)
 }
}
let weatherText='天氣暫缺',elapsed=0,running=0,laps=[],hidden=false
function watch(){const t=elapsed+(running?performance.now()-running:0);return [Math.floor(t/60000),Math.floor(t/1000)%60,Math.floor(t/10)%100].map(x=>String(x).padStart(2,'0')).join(':')}
function tick(){
 for(const x of document.querySelectorAll('.clock'))x.textContent=time(now()).slice(11)+':'+String(new Date().getSeconds()).padStart(2,'0')
 const sw=$('#watch');if(sw)sw.textContent=watch()
}
async function weather(){
 try{
 const r=await fetch('https://data.weather.gov.hk/weatherAPI/opendata/weather.php?dataType=rhrread&lang=tc',{cache:'no-store'})
 const data=await r.json(),v=data.temperature.data.find(x=>x.place==='香港天文台')?.value,t=Date.parse(data.temperature.recordTime),code=Number(data.icon?.[0])
 if(!Number.isFinite(v)||!t)throw Error()
 weatherText=(Number.isInteger(code)&&code>=50&&code<=93?'<img width="32" height="32" alt="香港天文台天氣圖示" src="weather-'+code+'.png">':'')+v+'°C <small>香港天文台 '+time(t)+'</small>'
 }catch{weatherText='香港天文台資料暫缺'}
 for(const el of document.querySelectorAll('.weather'))el.innerHTML=weatherText
}
function reminders(){
 if(pref().remind===false)return ''
 return L().plans.map((p,i)=>{
 let due=0
 for(let m=p.from;m<=monthKey();){
 due+=planDue(p,m)
 const t=new Date(m+'-01T00:00:00Z');t.setUTCMonth(t.getUTCMonth()+1);m=t.toISOString().slice(0,7)
 }
 return due?line(esc(p.title)+' · '+personName(p.person)+'<small>每月 '+p.due+' 日</small>',money(due),'subscription:'+i):''
 }).join('')
}
function displayPage(){
 if(sub==='weather')return '<div class="hero weather">'+weatherText+'</div>'+btn('refresh','更新觀測資料','primary')
 const clock='<div class="clock">'+time(now()).slice(11)+'</div><small>'+date(now())+' 香港</small>'
 if(sub==='clock')return clock+'<h2>秒錶</h2><strong class="big" id="watch">'+watch()+'</strong><div class="flex">'+btn('reset','重設','secondary')+btn('watch',running?'暫停':'開始','primary')+btn('lap','分段','secondary')+'</div>'+laps.map((x,i)=>line('第 '+(i+1)+' 段',x)).join('')
 return '<div class="columns standby"><section>'+clock+btn('open:weather','<span class="weather">'+weatherText+'</span>','line')+btn('mask',hidden?'顯示資料':'私隱遮罩','line')+btn('full','全螢幕','line')+btn('quick','快捷操作','line')+'</section><section>'+(hidden?'已隱藏私人資料':'<h2>今日待辦</h2>'+todo()+'<h2>尚未還款</h2>'+unpaid()+reminders())+'</section></div>'+btn('exit','退出展示','primary leave')
}
async function displayAction(a,arg,i){
 switch(a){
 case 'watch':if(running){elapsed+=performance.now()-running;running=0}else running=performance.now();break
 case 'reset':elapsed=running=0;laps=[];break
 case 'lap':laps.push(watch());break
 case 'mask':if(hidden&&localStorage.getItem(credentialKey)&&!await deviceCheck())return;hidden=!hidden;break
 case 'full':if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen?.().catch(()=>{});return
 case 'exit':if(document.fullscreenElement)document.exitFullscreen();return backPage()
 case 'refresh':return weather()
 }
 render()
}
setInterval(tick,100)
function put(key,data=modules[key]){return writeModule(key,data)}
function cashBody(){
 const all=total(),parts=units.map((_,j)=>db.boxes.reduce((s,b)=>s+sum(b.q.map((q,i)=>groupOf(i)===j?q:0)),0))
 const audit=db.log.find(e=>e.op===2)
 const ops='<div class="ops">'+cashOps.map((o,i)=>'<button data-act="op:'+i+'" style="--tone:'+tones[i]+'"><i>'+(i===3?I('arrow-up-right')+I('arrow-down-left'):I(opIcons[i]))+'</i>'+o+'</button>').join('')+'</div>'
 const overview='<div class="hero"><small>全部現金 · HKD</small><strong class="big"><span>HK$</span> '+money(all).slice(4)+'</strong>'+btn('tab:3','較上週末　'+money(all-at(boundaryWeek()))+I('chevron-right'),'link')+'</div>'+ops+(db.draft?btn('resume','繼續'+cashOps[db.draft.op]+'草稿 · '+name(db.draft.src)+I('chevron-right'),'link'):'')+'<h2>我的保管箱'+btn('new',I('plus')+'新增','link')+'</h2><div class="panel">'+db.boxes.map((_,i)=>goal(i)).join('')+'</div></section><section><h2>貨幣分布'+btn('tab:1','查看庫存 ›','link')+'</h2><div class="track">'+parts.map((v,i)=>'<i style="background:'+palettes[i]+';width:'+(all?100*v/all:0)+'%"></i>').join('')+'</div><div class="divide">'+parts.map((v,i)=>'<span>'+dot(i)+units[i]+' '+(v&&100*v/all<0.1?'低於 0.1':(all?100*v/all:0).toFixed(1))+'%</span>').join('')+'</div>'+line('上次盤點',audit?Math.floor((now()-audit.at)/day)+' 日前':'未盤點',audit?'detail:'+db.log.indexOf(audit):'')+goal(-1)+'<h2>最近紀錄'+btn('tab:2','全部 ›','link')+'</h2>'+history(3)
 const box=db.boxes[stockBox]
 const stock='<h2>選擇保管箱</h2>'+db.boxes.map((b,i)=>line((i===stockBox?'✓　':'')+name(i),money(sum(b.q)),'box:'+i)).join('')+ops+'</section><section><h2>'+name(stockBox)+'</h2>'+buttons(units,cat,'cat')+'<div class="denoms">'+box.q.map((v,i)=>groupOf(i)===cat?'<div class="line"><i class="unit">'+currencyIcon(i)+'</i><span>'+labelOf(i)+'<small>'+v+(i<6?' 張':' 枚')+'</small></span><b>'+money(v*hkd[i])+'</b></div>':'').join('')+'</div>'
 return '<div class="cashSub">'+buttons(['總覽','庫存','紀錄','分析'],tab,'tab')+'</div><div class="columns"><section>'+[overview,stock,'<h2>交易紀錄</h2>'+history(),analysis()][tab]+'</section></div>'
}
function boundaryWeek(){const p=period;period=0;const t=boundary();period=p;return t}
function sheet(title,body,foot='',wide=false){
 dlg.style.setProperty('--tone',d&&['edit','review','done','keypad','smart'].includes(layer)?tones[d.op]:'var(--t)')
 dlg.className=wide?'wide':''
 dlg.innerHTML='<header><h1>'+title+'</h1><button aria-label="關閉" data-act="close">'+I('x')+'</button></header><div class="content">'+body+'</div>'+(foot?'<footer>'+foot+'</footer>':'')
 const stepChanged=dlg.open && dlg.dataset.step!==layer
 dlg.dataset.step=layer
 if(!dlg.open)dlg.showModal()
 else if(stepChanged)dlg.querySelector('.content').classList.add('step-in')
}
function close(){cameraOff();photo=null;candidates=[];dlg.close();layer='';render()}
function begin(op,src){
 d={op,src,dst:src?0:1,q:op===2?db.boxes[src].q.slice():zero(),cat:0}
 if(op===1||op===3)d.cat=groupOf(Math.max(0,db.boxes[src].q.findIndex(Boolean)))
 warning='';stack=[];edit()
}
const limited=()=>d.op===1||d.op===3
const delta=()=>d.q.map((q,i)=>d.op===2?q-db.boxes[d.src].q[i]:limited()?-q:q)
const amount=()=>d.op===2?sum(delta()):sum(d.q)
function draft(){db.draft=structuredClone(d);save()}
function edit(){
 cameraOff()
 layer='edit'
 const b=db.boxes[d.src],audit=d.op===2
 const picker='<section>'+(d.adjusts?'<small>核對目前庫存 · 調整 '+time(d.adjusts)+' 紀錄</small>':'')+(d.op===0?btn('scan','相機點算','link'):'')+'<small>'+(d.op===3?'來源保管箱':'保管箱')+'</small>'+line(name(d.src),money(sum(b.q)),'pick:0')+(d.op===3?'<h3>轉入保管箱</h3>'+line(name(d.dst),money(sum(db.boxes[d.dst].q)),'pick:1'):'')+(d.op===1?btn('smart',I('coins')+'智能配搭','link'):'')+(audit?'<div class="info">未改動嘅面額沿用帳面數量。</div>':'')+ '<div class="flex"><small>點面額加一 · 點數量用鍵盤</small>'+btn('undo','撤銷','link')+'</div></section>'
 sheet(cashOps[d.op],picker+'<section>'+buttons(units,d.cat,'category')+'<div id="rows"></div></section>','<div><small>'+(audit?'盤點差額':'合計')+'</small><b id="amount"></b></div>'+btn('review','核對'+cashOps[d.op],'primary'),true)
 update()
}
function update(rows=$('#rows'),category=d.cat){
 const b=db.boxes[d.src],audit=d.op===2
 const preview=!rows.isConnected
 d.q.forEach((q,i)=>{
 if(groupOf(i)!==category||limited()&&!b.q[i])return
 let r=rows.querySelector('#r'+i)
 if(!r){
 r=document.createElement('div');r.id='r'+i;r.className='count'
 r.innerHTML=btn('plus:'+i,'<i>'+currencyIcon(i)+'</i><span>'+labelOf(i)+'<small></small></span>')+btn('minus:'+i,'−','step')+btn('qty:'+i,'','qty')+btn('plus:'+i,'＋','step')
 rows.append(r)
 r.querySelectorAll('button').forEach((x,j)=>x.setAttribute('aria-label',labelOf(i)+['加一','減一','輸入數量','增加'][j]))
 }
 r.querySelector('small').textContent=(audit?'帳面 ':limited()?'餘下 ':'庫存 ')+(limited()?b.q[i]-q:b.q[i])+(i<6?' 張':' 枚')+(audit&&q!==b.q[i]?'　差 '+(q-b.q[i]):'')
 r.querySelector('.qty').textContent=q
 r.children[1].disabled=q===0
 r.children[3].disabled=q>=maxQty(i)
 })
 if(!rows.children.length)rows.textContent='呢個分類未有庫存'
 if(preview)return
 $('#amount').textContent=money(amount())
 $('[data-act=review]').disabled=!audit&&!sum(d.q)
 $('[data-act=undo]').disabled=!stack.length
}
const maxQty=i=>limited()?db.boxes[d.src].q[i]:9999
function change(i,n){
 if(n<0||n>maxQty(i)||n===d.q[i])return
 stack.push(d.q.slice());d.q[i]=n;draft();update()
 const el=$('#r'+i+' .qty');el.classList.remove('pop');void el.offsetWidth;el.classList.add('pop')
}
function keypad(i){
 target=i;layer='keypad';digit=''
 const mode=i<0
 sheet(mode?'智能提取':labelOf(i),'<small>'+(mode?'輸入需要提取嘅港幣金額':'輸入數量 · 最多 '+maxQty(i))+'</small><div class="amount">0</div><div class="pad">'+[1,2,3,4,5,6,7,8,9,mode?'.':'清除',0,'⌫'].map(v=>btn('digit:'+v,v)).join('')+'</div><small id="err" class="error"></small>',btn('edit','返回','secondary')+btn('enter',mode?'計算配搭':'套用','primary'))
}
function solve(q,value,reverse=false){
 if(value>sum(q))return null
 const order=hkd.map((_,i)=>i);if(reverse)order.reverse()
 const memo=new Set(),out=zero()
 function fill(j,n){
 if(!n){for(let k=j;k<13;k++)out[order[k]]=0;return true}
 if(j===13||memo.has(j+':'+n))return false
 const available=order.slice(j).reduce((s,i)=>s+q[i]*hkd[i],0)
 if(n>available)return false
 const i=order[j]
 const least=Math.max(0,Math.ceil((n-available+q[i]*hkd[i])/hkd[i]))
 for(let m=Math.min(q[i],Math.floor(n/hkd[i]));m>=least;m--){
 if(reverse&&j<12&&(n-m*hkd[i])%hkd[order[j+1]]&&hkd[order[j+1]]%hkd[i]===0&&hkd.slice(0,i).every(v=>v%hkd[order[j+1]]===0))continue
 out[i]=m
 if(fill(j+1,n-m*hkd[i]))return true
 }
 memo.add(j+':'+n);return false
 }
 return fill(0,value)?out:null
}
function description(q){return q.map((v,i)=>v?labelOf(i)+' × '+v:'').filter(Boolean).join('、')}
let proposals=[]
function smart(v){
 layer='smart'
 const q=db.boxes[d.src].q
 proposals=[]
 function offer(p){if(p&&!proposals.some(x=>String(x)===String(p)))proposals.push(p)}
 offer(minPieces(q,v));const smallFirst=solve(q,v,true);offer(smallFirst)
 if(proposals[0])proposals[0].forEach((n,i)=>{if(n&&proposals.length<4){const copy=q.slice();copy[i]=n-1;offer(solve(copy,v))}})
 proposals.sort((a,b)=>a.reduce((s,n)=>s+n,0)-b.reduce((s,n)=>s+n,0))
 let content=proposals.map((p,j)=>btn('use:'+j,'<span>'+(j===0?'最少張枚':String(p)===String(smallFirst)?'細面額優先':'方案 '+(j+1))+' · '+p.reduce((s,n)=>s+n,0)+' 張／枚<small>'+description(p)+'</small></span>'+I('chevron-right'),'line')).join('')
 if(!content){
 content='<div class="info">'+(sum(q)<v?'本箱餘額不足，尚差 '+money(v-sum(q)):'面額未能湊足。缺少或不足嘅面額：'+hkd.map((a,i)=>a<=v&&q[i]<Math.floor(v/a)?labelOf(i):'').filter(Boolean).join('、'))+'</div>'
 for(const [i,b] of db.boxes.entries()){
 if(i===d.src)continue
 const p=solve(q.map((n,j)=>n+b.q[j]),v)
 if(p){const a=p.map((n,j)=>Math.min(n,q[j])),other=p.map((n,j)=>n-a[j])
 content+='<h3>可分箱提取 · 請逐箱記錄</h3>'+line(name(d.src),money(sum(a)))+'<small>'+description(a)+'</small>'+line(name(i),money(sum(other)))+'<small>'+description(other)+'</small>';break}
 }
 }
 sheet('智能提取','<div class="amount">'+money(v)+'</div>'+content,btn('edit','手動選擇','secondary')+btn('smart','重新輸入','primary'))
}
function detail(e){
 return (e.adjusts?'<p class="info">調整原紀錄　'+time(e.adjusts)+'</p>':'')+'<small>'+time(e.at)+'</small>'+line(name(e.src),money(sum(e.before))+' → '+money(sum(e.after)))+(e.op===3?line(name(e.dst),money(sum(e.destBefore))+' → '+money(sum(e.destAfter)))+'<p class="info">轉移不改變全部現金總額。</p>':'')+'<h3>'+(e.op===2?'帳面 → 實點':'面額明細')+'</h3>'+e.delta.map((v,i)=>!v?'':line(labelOf(i),e.op===2?e.before[i]+' → '+e.after[i]+'（'+(v>0?'+':'')+v+'）':Math.abs(v)+(i<6?' 張':' 枚'))).join('')+(e.delta.every(v=>!v)?'所有面額相符':'')
}
function event(){
 const before=db.boxes[d.src].q.slice(),diff=delta()
 const e={adjusts:d.adjusts,op:d.op,src:d.src,delta:diff,before,after:before.map((n,i)=>n+diff[i]),at:now()}
 if(d.op===3){e.dst=d.dst;e.destBefore=db.boxes[d.dst].q.slice();e.destAfter=e.destBefore.map((n,i)=>n-diff[i])}
 return e
}
function review(){
 layer='review'
 const e=event()
 sheet('核對'+cashOps[d.op],'<div class="center"><h2 style="display:block">'+name(d.src)+(d.op===3?' → '+name(d.dst):'')+'</h2><div class="amount">'+money(amount())+'</div></div>'+detail(e)+(Math.abs(amount())>=(db.limit||50000)?'<p class="info">已達大額門檻，請再核對箱名及金額。</p>':''),btn('edit','返回修改','secondary')+btn('commit','確認'+cashOps[d.op],'primary'))
}
async function commit(){
 if(layer!=='review')return
 const e=event(),value=amount()
 if(e.after.some(n=>n<0)||e.src===e.dst||e.op===3&&e.destAfter.some(n=>n<0))return
 db.boxes[e.src].q=e.after.slice()
 if(e.op===3)db.boxes[e.dst].q=e.destAfter.slice()
 db.log.unshift(e);db.last=e.src;db.draft=null;busy=true;dlg.inert=true
 const ok=await save()
 busy=false;dlg.inert=false
 if(!ok)return
 render()
 layer='done'
 sheet(pendingChanges().includes('cash')?'等待核對':cashOps[e.op]+'完成','<div class="center"><i class="badge">'+(pendingChanges().includes('cash')?'…':'✓')+'</i><strong class="big">'+money(value)+'</strong><small>'+(pendingChanges().includes('cash')?'仍未提交，請保留頁面並連線核對。':'已記入雲端帳簿')+'</small></div>'+line(name(e.src),money(sum(e.after)))+(e.op===3?line(name(e.dst),money(sum(e.destAfter))):'')+line('全部現金',money(total())),btn('again','再記一筆','secondary')+btn('finish','完成','primary'))
}
const ranges=[30,90,99999]
function estimate(i,range){
 const b=db.boxes[i],v=b?sum(b.q):total(),g=b?b.goal:db.goal,progress=g?100*v/g:0
 const start=Math.max(now()-range*day,b?.created||db.created),base=at(start,i),gain=v-base
 const duration=(g-v)*(now()-start)/gain
 const eta=!g?'未設目標':v>=g?'已達標':gain>0&&duration<day*36500?date(now()+duration):'暫時未能估算'
 return '<div class="estimate">'+line('預計達標',eta)+'<small>按期間結餘變化估算 · 起點 '+money(base)+'</small></div>'
}
function goalForm(i){
 layer='goal';goalBox=i
 const b=db.boxes[i],v=b?sum(b.q):total(),g=b?b.goal:db.goal,progress=g?100*v/g:0
 sheet(b?name(i):'總儲蓄目標','<small>現有 '+money(v)+'　·　'+progress.toFixed(1)+'%</small>'+track(progress)+buttons(['30 日','90 日','全部'],range===30?0:range===90?1:2,'range')+estimate(i,range)+ (b?'<h3>名稱</h3><input id="boxname" maxlength="18" value="'+name(i)+'">'+colorsUI(b.color):'')+'<h3>目標金額（HK$）</h3><input id="goal" inputmode="decimal" value="'+g/100+'"><small class="error" id="err"></small>'+goalHistory(i,g),btn('saveGoal','儲存設定','primary'))
}
function colorsUI(c){return '<div class="flex">'+palettes.map((p,i)=>btn('color:'+i,'<i style="background:'+p+';width:26px;height:26px;border-radius:50%;color:white">'+(i===c?'✓':'')+'</i>')).join('')+'</div>'}
function dismiss(){if(busy)return
 if(layer==='loanreview')return reviseProposal()
 if((layer==='loan'&&L().draft)||(layer==='note'&&modules.memos.draft)){
 const key=layer==='loan'?'loans':'memos'
 layer='unsaved'
 return sheet('保留未儲存內容？','草稿可在另一部裝置繼續。',btn('forget:'+key,'放棄','secondary')+btn('retain:'+key,'保留草稿','primary'))
 }
 if(layer==='loanDate')return loanForm(form.type)
 if(['scan','camera','identify'].includes(layer)){cameraOff();photo=null;candidates=[];return edit()}
 if(['keypad','smart','pick','review','abandon'].includes(layer))return edit()
 if(layer==='edit'&&db.draft){
 layer='abandon';sheet('保留今次點算？','<p class="info">草稿未入帳，可稍後繼續。</p>'+btn('edit','繼續輸入','link'),btn('discard','放棄草稿','secondary')+btn('keep','保留草稿','primary'));return
 }
 close()
}
function start(i){begin(i,tab===1?stockBox:db.last)}
let nextOp=0
function switchView(selector,change){
 const old=$(selector)
 const pos=old.getBoundingClientRect().left
 const focus=old.parentElement.contains(document.activeElement)
 const scroll=dlg.open?dlg.querySelector('.content').scrollTop:0
 change()
 const target=$(selector)
 if(dlg.open)dlg.querySelector('.content').scrollTop=scroll
 if(focus)target.focus({preventScroll:true})
 const distance=pos-target.getBoundingClientRect().left
 if(!distance)return
 target.style.setProperty('--travel',distance+'px')
 target.parentElement.parentElement.style.setProperty('--shift',-Math.sign(distance)*20+'px')
 target.classList.add('slide-choice')
}
function act(command){if(busy||!db)return
 const [a,arg]=command.split(':'),i=+arg
 switch(a){
 default:return more(a,arg,i)
 case 'pushDevice':{
 const status=$('#pushStatus'),button=document.querySelector('[data-act="pushDevice"]')
 button.disabled=true
 status.textContent='正在核對通知權限…'
 const enable=localStorage.posPush!=='on'
 return import('./cloud.js?v=6').then(m=>m.devicePush(enable)).then(()=>{
 button.textContent=enable?'停用本機訂閱推送':'啟用本機訂閱推送'
 status.textContent=enable?'本機已啟用':'本機已停用'
 }).catch(()=>status.textContent='未能更改，請核對網絡及瀏覽器通知權限').finally(()=>button.disabled=false)
 }
 case 'logout':return logout()
 case 'tab':{
 const direction=Math.sign(i-tab)
 if(!direction)return;switchView(".cashSub .on",()=>{tab=i;render()});scrollTo(0,0)
 if(direction){
  const pane=main.querySelector('.columns')
  pane.style.setProperty('--shift',direction*12+'px')
  pane.classList.add('page-in')
  main.querySelector('.cashSub .on').classList.add('selected')
 }
 return
 }
 case 'box':stockBox=i;cat=0;break
 case 'cat':if(cat===i)return;return switchView('.columns .tabs .on',()=>{cat=i;render()})
 case 'analysisBox':analysisBox=i;break
 case 'table':table=!table;break
 case 'period':if(period===i)return;return switchView('.columns .tabs .on',()=>{period=i;render()})
 case 'page':return go(i)
 case 'scan':return scanStart()
 case 'snap':return snapPhoto()
 case 'identify':layer='identify';return sheet('物件 '+(i+1),hkd.map((_,j)=>btn('identifyAs:'+i+'-'+j,labelOf(j),'line')).join('')+btn('skip:'+i,'略過','line'))
 case 'skip':return calibrate(i,-2)
 case 'identifyAs':return calibrate(...arg.split('-').map(Number))
 case 'acceptScan':{
 if(!candidates.length||candidates.some(x=>x.index===-1))return failForm('請逐項選擇面額或略過')
 const q=d.q.slice()
 for(const x of candidates)if(x.index>=0)q[x.index]++
 if(q.some(n=>n>9999))return failForm('超出可輸入數量')
 stack.push(d.q.slice());d.q=q;draft();photo=null;candidates=[];return edit()}
 case 'quick':return quick()
 case 'fast':close();return act('op:'+i)
 case 'settings':return openPage('settings')
 case 'open':return openPage(arg)
 case 'back':return backPage()
 case 'limit':case 'saveGoal':{
 const raw=$(a==='limit'?'#limit':'#goal').value.trim(),v=Math.round(+raw*100)
 if(!/^\d{1,9}(\.\d{1,2})?$/.test(raw)||(!v&&a==='limit')){$('#err').textContent='請輸入有效金額';return}
 if(a==='limit')db.limit=v
 else if(goalBox<0)db.goal=v
 else{
 const title=$('#boxname').value.trim()
 if(!title||db.boxes.some((b,j)=>j!==goalBox&&b.name===title)){$('#err').textContent='請輸入未使用嘅名稱';return}
 db.boxes[goalBox]={...db.boxes[goalBox],name:title,goal:v,color:[...dlg.querySelectorAll('[data-act^="color"]')].findIndex(x=>x.textContent==='✓'),q:db.boxes[goalBox]?.q||zero(),created:db.boxes[goalBox]?.created||(goalBox>=db.boxes.length?now():db.created)}
 }
 save();return close()}
 case 'goal':return goalForm(i)
 case 'range':{
 if(range===ranges[i])return
 const bar=dlg.querySelector('.tabs'),old=bar.querySelector('.on'),target=bar.children[i]
 range=ranges[i]
 old.classList.remove('on','slide-choice');old.setAttribute('aria-pressed','false')
 target.style.setProperty('--travel',(old.offsetLeft-target.offsetLeft)+'px')
 target.classList.add('on','slide-choice');target.setAttribute('aria-pressed','true')
 dlg.querySelector('.estimate').outerHTML=estimate(goalBox,range)
 return}
 case 'new':goalBox=db.boxes.length;layer='new';return sheet('新增保管箱','<h3>名稱</h3><input id="boxname" maxlength="18" placeholder="例如：儲蓄箱">'+colorsUI(0)+'<h3>目標金額（HK$）</h3><input id="goal" inputmode="decimal" value="0"><small class="error" id="err"></small>',btn('saveGoal','新增','primary'))
 case 'color':dlg.querySelectorAll('[data-act^="color"] i').forEach((el,j)=>el.textContent=i===j?'✓':'');return
 case 'op':if(db.draft){nextOp=i;layer='choice';return sheet('已有點算草稿','<p class="info">'+name(db.draft.src)+' · '+cashOps[db.draft.op]+'</p>',btn('replace','放棄並新開','secondary')+btn('resume','繼續草稿','primary'))}return start(i)
 case 'replace':db.draft=null;save();return start(nextOp)
 case 'resume':d=structuredClone(db.draft);stack=[];return edit()
 case 'category':if(d.cat===i)return;return switchView('dialog .tabs .on',()=>{d.cat=i;if(db.draft)draft();edit()})
 case 'pick':layer='pick';return sheet(i?'轉入保管箱':'選擇保管箱',db.boxes.map((b,j)=>i&&j===d.src?'':line(name(j),money(sum(b.q)),(i?'dest:':'src:')+j)).join(''))
 case 'dest':d.dst=i;draft();return edit()
 case 'src':if(i===d.src)return edit()
 if(db.draft){layer='pick';return sheet('切換保管箱？','<p class="info">逐箱分開記錄。切換會清除今次未入帳數量。</p>',btn('edit','返回','secondary')+btn('switch:'+i,'清除並切換','primary'))}
 case 'switch':db.draft=null;save();return begin(d.op,i)
 case 'plus':return change(i,d.q[i]+1)
 case 'minus':return change(i,d.q[i]-1)
 case 'undo':if(stack.length){d.q=stack.pop();draft();update()}return
 case 'qty':return keypad(i)
 case 'smart':return keypad(-1)
 case 'digit':{
 if(arg==='⌫')digit=digit.slice(0,-1)
 else if(arg==='清除')digit=''
 else if((target<0?/^\d{0,8}(\.\d{0,2})?$/:/^\d{0,4}$/).test(digit+arg))digit+=arg
 $('.amount').textContent=digit||'0';return}
 case 'enter':if(!digit||!Number.isFinite(+digit)||(target<0?+digit<=0||Math.round(+digit*100)%10:+digit>maxQty(target))){$('#err').textContent='請檢查數量或金額，港幣最小單位為一毫';return}
 if(target<0)return smart(Math.round(+digit*100))
 edit();return change(target,+digit)
 case 'use':stack.push(d.q.slice());d.q=proposals[i].slice();d.cat=groupOf(d.q.findIndex(Boolean));draft();return edit()
 case 'review':return review()
 case 'commit':return commit()
 case 'adjust':{
 const entry=db.log[i]
 if(db.draft)return sheet('已有點算草稿','請先完成或放棄現有草稿。',btn('resume','繼續草稿','primary'))
 begin(2,entry.src);d.adjusts=entry.at
 return edit()}
 case 'detail':layer='detail';return sheet(cashOps[db.log[i].op]+'紀錄',detail(db.log[i]),btn('adjust:'+i,'新增調整','secondary')+btn('finish','完成','primary'))
 case 'edit':return edit()
 case 'again':return start(d.op)
 case 'discard':db.draft=null;save()
 case 'finish':case 'keep':return close()
 case 'close':return dismiss()
 }
 render()
}
dlg.oncancel=e=>{e.preventDefault();dismiss()}

let timer,repeat,pressed=false,point
const reduced={get matches(){return pref().still||matchMedia('(prefers-reduced-motion: reduce)').matches}}
function stop(){clearTimeout(timer);clearInterval(repeat)}
function gesture(target){
 const tabs=target.closest('.tabs')
 if(dlg.open){
  if(layer==='goal'&&target.closest('.tabs,.estimate'))return ['range',ranges.indexOf(range),3,$('.estimate'),$('dialog .tabs')]
  if(layer!=='edit'||!target.closest('#rows,.tabs'))return
  if(target.closest('.step,.qty'))return
  return ['category',d.cat,3,$('#rows'),$('dialog .tabs')]
 }
 if(!main.querySelector('nav')||target.closest('.picks'))return
 if(page===2&&tabs)return ['loantab',loanTab,4,$('.columns'),tabs]
 if(page===1&&target.closest('.cashSub'))return ['tab',tab,4,$('.columns'),$('.cashSub .tabs')]
 if(page===1&&tab===1&&(tabs||target.closest('.denoms')))return ['cat',cat,3,$('.denoms'),$('.columns .tabs')]
 if(page===1&&tab===3&&tabs)return ['period',period,3,$('.columns'),$('.columns .tabs')]
 return ['page',page,4,$('.screen'),$('nav')]
}
// Build just the neighbouring view off-screen without touching a draft or saving.
function neighbor(g,index){
 if(g.kind==='range'){const tmp=document.createElement('div');tmp.innerHTML=estimate(goalBox,ranges[index]);return tmp.firstChild}
 if(g.kind==='category'){
  const rows=document.createElement('div')
  update(rows,index)
  return rows
 }
 const holder=document.createElement('div'),old=[tab,cat,period,page,loanTab]
 try{
  if(g.kind==='page')page=index
  else if(g.kind==='loantab')loanTab=index
  else if(g.kind==='tab')tab=index
  else if(g.kind==='cat')cat=index
  else period=index
  render(holder)
  return holder.querySelector(g.kind==='page'?'.screen':g.kind==='cat'?'.denoms':'.columns')
 }finally{[tab,cat,period,page,loanTab]=old}
}
function move(g,x){
 const dir=-Math.sign(x),next=g.index+dir
 const valid=next>=0&&next<g.count&&dir!==0
 if(g.dir!==dir){
  g.preview?.remove()
  g.dir=dir;g.preview=null
  if(valid&&!reduced.matches){
   const clone=neighbor(g,next)
   clone.inert=true
   clone.setAttribute('aria-hidden','true')
   clone.querySelectorAll('[id]').forEach(n=>n.removeAttribute('id'))
   clone.classList.add('preview')
   g.preview=clone
   g.frame.append(clone)
  }
 }
 g.dx=valid?Math.max(-g.width,Math.min(g.width,x)):x*.14
 g.next=valid?next:g.index
 if(reduced.matches)return
 g.view.style.translate=g.dx+'px'
 if(g.preview)g.preview.style.translate=(g.dx+dir*g.width)+'px'
 g.indicator.style.setProperty('--drag',(-g.dx/g.width*g.pitch*(g.kind==='page'&&g.index+g.next===3?2:1))+'px')
}
function finish(g,commit){
 if(!g.frame)return
 const go=commit&&g.next!==g.index&&g.view.isConnected
 const offset=g.dx+(go?g.dir*g.width:0)
 const travel=-offset/g.width*g.pitch*(g.kind==='page'&&g.index+g.next===3?2:1)
 g.indicator.classList.remove('dragging')
 g.indicator.style.removeProperty('--drag')
 g.view.style.translate=''
 g.frame.replaceWith(g.view)
 if(!g.view.isConnected)return
 if(go)act(g.kind+':'+g.next)
 if(reduced.matches)return
 const view=go?$(g.kind==='range'?'.estimate':g.kind==='page'?'.screen':g.kind==='cat'?'.denoms':g.kind==='category'?'#rows':'.columns'):g.view
 const indicator=go?$(g.kind==='page'?'nav .on':g.kind==='loantab'?'main .tabs .on':g.kind==='tab'?'.cashSub .on':['category','range'].includes(g.kind)?'dialog .tabs .on':'.columns .tabs .on'):g.indicator
 if(!view||!indicator)return
 indicator.classList.remove('slide-choice')
 indicator.style.setProperty('--travel',travel+'px')
 void indicator.offsetWidth
 indicator.classList.add('slide-choice')
 view.classList.remove('page-in')
 view.classList.add('settling')
 view.animate([{translate:offset+'px'},{translate:'0px'}],{duration:205,easing:'cubic-bezier(.2,.8,.3,1)'})
}
function cancelDrag(){
 stop()
 const g=point;point=null
 if(g){pressed=true;finish(g,false)}
}
document.addEventListener('pointerdown',e=>{
 if(point)cancelDrag()
 if(e.target.closest('.sort')&&!e.target.closest('button'))return
 if(!e.isPrimary||e.button!==0||busy||!db||e.target.closest('input,.entry'))return
 pressed=false
 const b=e.target.closest('[data-act]')
 point={id:e.pointerId,x:e.clientX,y:e.clientY,b,start:e.timeStamp,route:gesture(e.target)}
 if(b?.dataset.act==='exit')timer=setTimeout(()=>{pressed=true;act('exit')},600)
 if(!b&&!page&&!sub&&!dlg.open)timer=setTimeout(()=>{pressed=true;openPage('layout')},600)
 if(b?.dataset.act.startsWith('plus:'))timer=setTimeout(()=>{pressed=true;act(b.dataset.act);repeat=setInterval(()=>act(b.dataset.act),160)},460)
})
document.addEventListener('pointermove',e=>{
 const g=point
 if(!g||g.id!==e.pointerId||g.vertical||pressed&&!g.frame)return
 const x=e.clientX-g.x,y=e.clientY-g.y
 if(!g.frame){
  if(Math.max(Math.abs(x),Math.abs(y))<8)return
  stop()
  if(Math.abs(x)<Math.abs(y)*1.2){g.vertical=true;return}
  if(!g.route)return
  const [kind,index,count,view,bar]=g.route
  if(!view?.isConnected||!bar?.isConnected)return cancelDrag()
  const frame=document.createElement('div'),indicator=bar.querySelector('.on')
  frame.className='swipe-frame'
  const pitch=bar.children[1].getBoundingClientRect().left-bar.children[0].getBoundingClientRect().left
  Object.assign(g,{kind,index,count,view,frame,indicator,pitch,width:view.offsetWidth||1})
  pressed=true
  document.body.setPointerCapture(e.pointerId)
  view.before(frame);frame.append(view)
  indicator.classList.add('dragging')
  g.speed=0
 }
 if(e.timeStamp-(g.lastTime??g.start)>=12){
  g.speed=(x-(g.lastX||0))/(e.timeStamp-(g.lastTime??g.start))
  g.lastX=x;g.lastTime=e.timeStamp
 }
 move(g,x)
})
document.addEventListener('pointercancel',cancelDrag)
window.addEventListener('blur',cancelDrag)
window.addEventListener('resize',cancelDrag)
document.addEventListener('pointerup',e=>{
 const g=point
 if(!g||g.id!==e.pointerId)return
 stop();point=null
 const x=e.clientX-g.x,y=e.clientY-g.y
 if(g.frame){
  move(g,x)
  const fast=e.timeStamp-g.lastTime<90&&g.speed*Math.sign(x)>.45
  finish(g,Math.abs(x)>Math.min(110,g.width*.25)||fast&&Math.abs(x)>28)
  return
 }
 if(pressed)return
 if(['edit','loan','note'].includes(layer)&&g.y<dlg.getBoundingClientRect().top+65&&y>85){pressed=true;dismiss()}
 else if(Math.abs(x)>50&&Math.abs(y)<32&&g.b?.dataset.act.startsWith('plus:')){
  pressed=true;act((x<0?'minus:':'plus:')+g.b.dataset.act.split(':')[1])
 }
})
document.addEventListener('click',e=>{if(pressed&&e.detail){pressed=false;return}const b=e.target.closest('[data-act]');if(b){
 const k=shortcuts.findIndex(x=>x[2]===b.dataset.act)
 if(k>=0&&!sub&&!dlg.open&&page===0){
 pref().recent=[k,...(pref().recent||[]).filter(n=>n!==k)].slice(0,4);put('prefs')
 }
 act(b.dataset.act)
}})
// Scan separated, flat objects on a dark, uniform mat. No remote processing.
// HKMA notes and coins leaflets, see integration/coverage.md.
function classifyHKD(pixels,w,h){
 const seen=new Uint8Array(w*h),queue=new Int32Array(w*h),items=[]
 const bright=i=>Math.max(pixels[i*4],pixels[i*4+1],pixels[i*4+2])>103
 for(let i=0;i<w*h;i++){
 if(seen[i]||!bright(i))continue
 let n=1,x0=w,y0=h,x1=0,y1=0,r=0,g=0,b=0
 queue[0]=i;seen[i]=1
 for(let k=0;k<n;k++){
 const j=queue[k],x=j%w,y=Math.floor(j/w)
 x0=Math.min(x,x0);x1=Math.max(x,x1);y0=Math.min(y,y0);y1=Math.max(y,y1)
 r+=pixels[j*4];g+=pixels[j*4+1];b+=pixels[j*4+2]
 for(const t of [j-1,j+1,j-w,j+w]){
 if(t<0||t>=w*h||seen[t]||Math.abs(t%w-x)>1||!bright(t))continue
 queue[n++]=t;seen[t]=1
 }
 }
 const a=x1-x0+1,c=y1-y0+1,ratio=Math.max(a,c)/Math.min(a,c),density=n/(a*c)
 if(Math.min(a,c)<14||density<.46||x0===0||y0===0||x1===w-1||y1===h-1)continue
 let index=-1
 if(ratio>1.48&&ratio<2.65&&density>.62){
 const red=(r-g)/n,blue=(b-g)/n
 if(red>8&&blue>-8)index=blue>red?5:2
 else if(red>3&&blue<-8)index=red/(-blue)<.75?0:1
 else if(blue>6)index=4
 else if(red<-5&&blue<-3)index=3
 }
 items.push({index,x:x0,y:y0,w:a,h:c,coin:ratio<1.17&&density<.88,gold:(r-b)/n>25})
 }
 return items.slice(0,80)
}
let candidates=[],stream=null,photo=null
function cameraOff(){stream?.getTracks().forEach(t=>t.stop());stream=null}
async function scanStart(){
 layer='camera'
 sheet('相機點算','<p class="info">使用深色素面，平放及分開每張紙幣與硬幣。保持鏡頭平行。硬幣請先放一枚已知面額作比例參考。影像只在裝置處理。</p><video playsinline muted autoplay></video>'+errorSlot,btn('edit','返回','secondary')+btn('snap','拍攝','primary'))
 try{
 const s=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false})
 if(layer!=='camera'||!dlg.open){s.getTracks().forEach(t=>t.stop());return}
 stream=s;dlg.querySelector('video').srcObject=s
 }catch{if(layer==='camera')failForm('無法使用相機，請核對權限或返回手動點算。')}
}
function snapPhoto(){
 const v=dlg.querySelector('video')
 if(!v.videoWidth)return failForm('相機未就緒')
 photo=document.createElement('canvas')
 const w=photo.width=Math.min(960,v.videoWidth),h=photo.height=Math.round(w*v.videoHeight/v.videoWidth)
 const ctx=photo.getContext('2d')
 ctx.drawImage(v,0,0,w,h)
 cameraOff()
 candidates=classifyHKD(ctx.getImageData(0,0,w,h).data,w,h)
 ctx.font='bold 22px sans-serif';ctx.fillStyle='#ffe082';ctx.strokeStyle='#073a31';ctx.lineWidth=3
 candidates.forEach(({x,y,w,h},i)=>{ctx.strokeRect(x,y,w,h);ctx.strokeText(i+1,x+3,y+21);ctx.fillText(i+1,x+3,y+21)})
 scanReview()
}
function scanReview(){
 layer='scan'
 sheet('逐項覆核','<div id="photo"></div><small>光線及角度會影響結果。請修正錯誤、排除雜物並手動補回漏項。確認首枚硬幣後會推算其他硬幣。</small>'+candidates.map((x,i)=>line('物件 '+(i+1),x.index>=0?labelOf(x.index):x.index===-2?'略過':'待選擇','identify:'+i)).join('')+errorSlot,btn('scan','重拍','secondary')+btn('acceptScan','加入點算','primary'))
 $('#photo').append(photo)
 if(!candidates.length)failForm('未辨識到分開嘅物件，請重新拍攝。')
}
function calibrate(i,index){
 const ref=candidates[i]
 ref.index=index;ref.manual=true
 if(ref.coin&&index>=6){
 const factor=(ref.w+ref.h)/diam[index-6]
 for(const x of candidates){
 if(!x.coin||x.manual)continue
 const d=(x.w+x.h)/factor
 const ranks=diam.map((v,j)=>({i:j+6,err:Math.abs(v-d)+(x.gold!==(j>=4)&&j!==0?2:0)})).sort((a,b)=>a.err-b.err)
 x.index=ranks[0].err<1.2?ranks[0].i:-1
 }
 }
 scanReview()
}

document.addEventListener("visibilitychange",()=>{if(document.hidden)cameraOff()})
let initialized=false
connect((state,other)=>{
 if(other)Object.assign(modules,other)
 if(!initialized){initialized=true;weather();setInterval(weather,600000)}

 if(state!==undefined)db=state??{boxes:['主要保管箱','臨時保管箱'].map((name,color)=>({name,color,q:zero(),goal:0})),goal:0,last:0,draft:null,created:now(),log:[]}
 if(state!==undefined)d=db.draft
 render()
})
if(location.protocol==='https:'&&'serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js')
