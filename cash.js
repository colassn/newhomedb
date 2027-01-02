const $=s=>document.querySelector(s),main=$('main'),dlg=$('dialog'),I=k=>icons[k]
const tones=['var(--in)','var(--out)','var(--audit)','var(--move)'],opIcons=['arrow-down-left','arrow-up-right','list-checks','arrow-down-left']
const formatHKD=new Intl.NumberFormat("en-HK",{minimumFractionDigits:2})
const zero=()=>hkd.map(()=>0),sum=q=>q.reduce((s,n,i)=>s+n*hkd[i],0),money=v=>(v<0?'− ':'')+'HK$ '+formatHKD.format(Math.abs(v)/100),esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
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
 if(i>=0){
  const tone=palettes[db.boxes[i].color]||'var(--t)'
  return `<div class="boxEntry"><button class="vaultRow" data-act="boxView:${i}" style="--vault:${tone}">
   <span class="vaultTop"><span class="vaultName">${boxIcon(i)}${name(i)}</span><b>${money(v)}</b></span>
   <small class="vaultMeta"><span>${g?'目標 '+money(g):'未設目標'}</span>${g?'<span>'+p.toFixed(1)+'%</span>':''}</small>
   ${g?'<span class="track"><i style="width:'+Math.min(100,p)+'%"></i></span>':''}
   ${I('chevron-right')}
  </button><button class="boxEdit" data-act="goal:${i}" aria-label="編輯${name(i)}">${mark31('edit')}</button></div>`
 }
 return '<button class="line" data-act="goal:'+i+'">'+(i<0?I('vault'):dot(db.boxes[i].color))+'<span>'+(i<0?'總儲蓄目標':name(i))+'<small>'+(g?'目標 '+money(g):'未設目標')+'</small></span><b>'+(i<0?p.toFixed(1)+'%':money(v))+(g?track(p):'')+'</b>'+I('chevron-right')+'</button>'
}
function at(t,i=-1){
 // The log is newest first. For each box use the last snapshot on or before t.
 const states=new Map(),initial=new Map()
 for(const e of db.log){
  if(e.at>t){
   initial.set(e.src,e.before)
   if(e.op===3)initial.set(e.dst,e.destBefore)
  }else{
   if(!states.has(e.src))states.set(e.src,e.after)
   if(e.op===3&&!states.has(e.dst))states.set(e.dst,e.destAfter)
   if(i>=0?states.has(i):states.size===db.boxes.length)break
  }
 }
 return db.boxes.reduce((s,b,j)=>i!==-1&&j!==i||t<(b.created||db.created)?s:s+sum(states.get(j)||initial.get(j)||b.q),0)
}
let cashRowsShown=40
function cashHistory(limit,box=ledgerBox,op=ledgerOp,range=ledgerPeriod){
 const prior=period;period=range-1
 const cutoff=range?boundary():-Infinity;period=prior
 const rows=[]
 let count=0,inflow=0,outflow=0
 for(const [i,e] of db.log.entries()){
  if(limit===undefined){
   if(e.at<=cutoff)break
   if((box!==-1&&e.src!==box&&!(e.op===3&&e.dst===box))||(op!==-1&&op!==e.op))continue
  }
  count++
  const n=sum(e.delta)
  if(e.op===0)inflow+=n
  if(e.op===1)outflow-=n
  if(count>(limit??cashRowsShown))continue
  const label=cashOps[e.op]+' · '+name(e.src)+(e.op===3?' → '+name(e.dst):'')
  rows.push(activityRow('detail:'+i,e.op===3?'swap':opIcons[e.op],['greenInk','redInk','purpleInk','blueInk'][e.op],label,time(e.at),
   e.counted?'差額 '+money(sum(e.counted)-sum(e.before)):e.op===3?'↔ '+money(-n):(n>0?'＋ ':'')+money(n)))
  if(limit&&rows.length===limit)break
 }
 if(limit||!count)return rows.join('')
 const extra=count-rows.length
 return '<div class="historyHead"><b>'+count+' 筆</b>'+((op===-1||op<=1)?'<span>收入 '+money(inflow)+'</span><span>支出 '+money(outflow)+'</span>':'')+'</div>'+
  rows.join('')+(extra?btn('nextCashRows','更多紀錄 · 還有 '+extra+' 筆','line link'):'')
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
let page=0,sub='',person=-1,loanTab=0
// Keep numeric page IDs used by existing shortcuts, links and saved positions.
const pages=['PersonalOS','現金與保管箱','借還款','備忘錄','更多']
const secondary={activity:'近期活動',itemsHome:'物品',itemFind:'找物品',itemTake:'取用',itemBack:'歸位',itemCheck:'盤點',itemMore:'更多',itemPlaces:'位置管理',itemTags:'實體標籤',itemSync:'同步狀態',inventory:'快速登記',audit:'操作紀錄',boxLog:'保管箱紀錄',boxView:'保管箱詳情',sync:'備忘同步',preferences:'功能與私隱',backup:'備份及還原',settings:'設定',appearance:'外觀與動態',security:'帳戶與安全',cashset:'現金設定',library:'功能庫',clock:'時鐘與秒錶',display:'展示模式',weather:'香港天氣',person:'個人明細',layout:'首頁配置',search:'搜尋'}
const modules={loans:{people:[],events:[],plans:[]},memos:{items:[]},prefs:{order:[0,1,2,3,4,5],quick:[7,9,6,8],theme:'system'}}
const pref=()=>modules.prefs
const darkMode=matchMedia('(prefers-color-scheme:dark)')
const isDark=()=>((sub==='display'&&pref().displaySystem!==false)||pref().theme==='system')?darkMode.matches:pref().theme==='dark'
function visualGroups(root){
 for(const el of root.querySelectorAll('.screen .line,.screen .progressLoan,.screen .loanTableRow,.screen .boxEntry')){
  if(el.closest('#inventoryPanel,.standby,header,.columns,.memoDesk,.settings31,.settingsPage')||(el.matches('.line')&&!el.previousElementSibling?.matches('.line')&&!el.nextElementSibling?.matches('.line')&&!el.closest('#peopleRows,#deviceList')))continue
  el.classList.add('visualCell')
  if(!el.querySelector('svg:not(.lucide-chevron-right),i')&&!el.matches('.boxEntry,.progressLoan')){
   const mark=document.createElement('i')
   mark.setAttribute('aria-hidden','true')
   mark.innerHTML=mark31(el.closest('#deviceList')?'settings-2':el.closest('.loanBody,#peopleRows')?'hand-coins':el.closest('.settings31')?'settings-2':el.dataset.act?.startsWith('open:')?'layout-grid':'wallet')
   el.prepend(mark)
  }
 }
}
function render(root=main){
 if(root===main&&calendarDay!==date(now())&&!dlg.open)calendarDay=date(now())
 if(root===main&&(page!==3||sub))clearUndo312()
 if(!db)return
 if(root===main){
 document.documentElement.classList.toggle('dark',isDark())
 document.documentElement.classList.toggle('snow5',!!pref().paper5)
 document.documentElement.classList.toggle('still',!!pref().still)
 document.documentElement.style.fontSize=['100%','115%','130%'][pref().typeScale]||''
 document.documentElement.classList.toggle('largeText',pref().typeScale>0)
 document.documentElement.style.setProperty('--t',pref().accent&&!isDark()?pref().accent:'')
 }
 if(guestMode()){
  page=3
  root.innerHTML='<div class="screen">'+(sub==='sync'?syncHeader()+syncPage():memoHomeHeader()+notes())+'</div>'
  visualGroups(root)
  if(root===main){syncHistory();updateDevices()}
  return
 }
 const previous=root===main&&root.querySelector('.cashTotal strong,.balance,.big')?.textContent
 let content
 if(sub)content=extra()
 else if(page===0)content=home()
 else if(page===3)content=notes()
 else if(page===4)content=toolsPage()
 else content=financeHeader()+(page===1?cashBody():loans())
 const header=whiteHeader()
 const switches=root===main?captureSwitches():null
 root.innerHTML='<div class="screen">'+header+content+'</div>'+(sub?'':dock())
 visualGroups(root)
 if(sub==='cashset')preparePadFields(root)
 const figure=root.querySelector('.cashTotal strong,.balance,.big')
 if(previous&&figure&&previous!==figure.textContent&&!reduced.matches&&!pref().still)figure.animate([{translate:'0 5px',opacity:.65},{translate:'0px',opacity:1}],{duration:165})
 if(root===main){
  restoreSwitches(switches);homeSize();syncHistory();updateDevices()
  if(sub==='preferences')showDeviceStatus()
  scheduleClock();versions5.schedule()
  if(sub==='display'||sub==='weather'||!sub&&page===0)fetchWarnings()
  if(sub==='backup')versions5.list()
  if(!sub&&!page&&$('.screen .hi5 b'))$('.screen .hi5 b').innerHTML=hello5()
 }
}
let trail=[],positions=[0,0,0,0,0]
function openPage(key){
 if(maskedDisplay())return
 if(key==='clock'){showWatch31=true;key='display';if(sub==='display')return render()}
 else if(key==='display')showWatch31=false
 if(sub===key)return
 if(key==='activity')activityLimit=30
 if(dlg.open&&layer==='quick'){
  // Replace the panel with a page in the same history slot.
  dlg.close();layer='';returnControl=null
 }else if(dlg.open)close()
 trail.push([sub,scrollY,$('#find')?.value,lastControl]);sub=key;if(key==="display")hidden=!!pref().privateDisplay;updatePrivacy();manageWake();render();scrollTo(0,0);$('.screen').classList.add('page-in')
}
function backPage(){
 if(maskedDisplay())return leaveMask(true)
 if(sub==='display'&&document.fullscreenElement)document.exitFullscreen().catch(()=>{})
 const [key,y,q,trigger]=trail.pop()||['',0]
 sub=key;if(key==="display")hidden=!!pref().privateDisplay;updatePrivacy();manageWake();render();if(key==='search'&&q){$('#find').value=q;$('#matches').innerHTML=results(q)}scrollTo(0,y)
 if(trigger)main.querySelector('[data-act="'+CSS.escape(trigger)+'"]')?.focus({preventScroll:true})
}
function go(i,top=false){
 if(maskedDisplay()||guestMode()||!Number.isInteger(i)||!pages[i])return
 if(dlg.open)close()
 if(!sub&&page===i){if(top){render();scrollTo(0,0)}return}
 if(sub==='display'){
  if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})
  manageWake(false)
 }
 positions[page]=scrollY
 const old=page
 const change=()=>{page=i;if(i===1||i===2)financePage=i;sub='';trail=[];render()}
 if(!sub)switchView('nav .on',change);else change()
 scrollTo(0,top?0:positions[i]);$('.screen').style.setProperty('--shift',Math.sign(i-old)*18+'px');$('.screen').classList.add('page-in')
}

const shortcuts=[
 ['現金管理','wallet','page:1'],['借還款','hand-coins','page:2'],['備忘錄','notebook-pen','page:3'],['展示模式','monitor','open:display'],['展示秒錶','calendar-days','open:clock'],['香港天氣','monitor','open:weather'],['收入','arrow-down-left','fast:0'],['借出','hand-coins','lend'],['快速備忘','notebook-pen','note'],['支出','arrow-up-right','fast:1'],['收款','coins','receive'],['盤點','list-checks','fast:2'],['轉移','banknote','fast:3'],['搜尋','layout-grid','open:search'],['設定','settings-2','settings'],
 ['物品','box','open:itemsHome'],['操作紀錄','clock-3','itemHistory'],['新增物品','box','newItem'],['訂閱','repeat','plans'],['近期活動','clock-3','open:activity'],['現金走勢','chart-no-axes-combined','trendOverview']]
function tiles(ids){
 return '<div class="ops'+(pref().iconsOnly?' tileIconOnly':'')+'">'+ids.filter(i=>shortcuts[i]).map(i=>{
  const [title,icon,cmd]=shortcuts[i]
  return '<button aria-label="'+title+'" data-act="'+cmd+'" style="--tone:var(--'+shortcutTone(i)+')"><i>'+mark31(icon)+'</i>'+(pref().iconsOnly?'':title)+'</button>'
 }).join('')+'</div>'
}
// Compute each person's position once per list, including partially repaid entries.
function loanPositions(){
 const sums=L().people.map((p,id)=>({p,id,due:0,open:0,latest:0,earliest:Infinity}))
 for(const e of L().events){
  const item=sums[e.person]
  item.latest=Math.max(item.latest,e.at)
  if(e.type==='lend'&&debt(e)>0){
   item.open++;item.due+=debt(e);item.earliest=Math.min(item.earliest,e.at)
  }
 }
 return sums
}
const listPeople=()=>loanPositions().filter(x=>x.due>0).map(x=>[x.p,x.id,x.due])
const personName=i=>esc(modules.loans.people[i].name)
function todo(){return modules.memos.items.map((x,i)=>x.done||x.general?'':line(esc(x.text),'待辦','note:'+i)).join('')||'<small>今日沒有待辦</small>'}
function toggle(key,label,on){
 return '<button class="line" role="switch" aria-checked="'+!!on+'" data-act="toggle:'+key+'">'+label+'<i class="switch"></i></button>'
}
function layout(){
 const section=(key,title)=>{
  const rows=tileOrder(key).map((id,i)=>{
   const sort=key+'-'+i
   const label=esc(shortcuts[id]?.[0]||'未支援的捷徑')
   const up=i?btn('up:'+sort,'上移','link'):''
   return '<div draggable="true" class="flex sort" data-sort="'+sort+'"><span>'+label+'</span>'+
    '<div class="flex">'+up+btn('remove:'+sort,'移除','link')+'</div></div>'
  })
  return '<h2>'+title+'</h2><section class="panel">'+rows.join('')+btn('addTile:'+key,'＋ 加入','link')+'</section>'
 }
 return '<p class="layoutHint">首頁依序顯示前四個捷徑。其餘捷徑和常用功能保留在「更多」的功能庫。</p>'+
  toggle('iconsOnly','只顯示圖示',pref().iconsOnly)+section('quick','首頁捷徑')+section('order','功能庫常用功能')+btn('resetTiles','還原預設','line')
}
let restoreData,restoreBaseline,restoreLegacy=false
function forgetRestore(){restoreData=restoreBaseline=null;restoreLegacy=false}
const syncNames={cash:'現金',loans:'借還款',memos:'備忘',prefs:'個人設定'}
function syncLabel(){return net?net.syncStatus():localSyncStatus()}
function syncPanel(){
 layer='pending'
 const owner=net?.currentRole()==='owner'
 const details=pendingChanges().map(k=>{
  const reason=net?.pendingReason(k)
  const note=reason==='size'?'資料超過可提交大小。請先保留副本，未有改動雲端。':reason==='resource-exhausted'?'服務額度不足，稍後再核對。':''
  return line(syncNames[k]+(note?'<small>'+note+'</small>':''),'核對','diff:'+k)+(owner?btn('saveStaged:'+k,'下載'+syncNames[k]+'待送副本','link'):'')
 }).join('')
 const hint=owner?'<small>副本含私人資料，只供核對，不能直接當備份還原。</small>':''
 sheet('待核對變更','<p class="info">'+(temporary()?'裝置未能儲存，請勿關閉或重新載入。':'待核對內容已暫存於此裝置。')+'連線後選擇要保留的版本。</p>'+details+hint+errorSlot)
}
let comparison,reviewRequest=0
async function diff(key){
 const request=++reviewRequest,source=dlg.querySelector('.content')
 const active=()=>request===reviewRequest&&dlg.open&&source===dlg.querySelector('.content')
 try{
 const next=await inspectChange(key)
 if(!active())return
 comparison=next
 if(comparison.memo)return memoComparison(comparison)
 if(comparison.ledger)return ledgerComparison(key,comparison)
 const {local,remote}=comparison
 const left=JSON.stringify(local,null,2).split('\n'),right=JSON.stringify(remote,null,2).split('\n')
 let rows=''
 for(let i=0;i<Math.max(left.length,right.length);i++){
 if(left[i]!==right[i])rows+='<div class="pair"><code>'+esc(left[i]??'—')+'</code><code>'+esc(right[i]??'—')+'</code></div>'
 }
 layer='diff'
 sheet('核對'+syncNames[key],'<div class="pair"><b>此裝置</b><b>雲端</b></div>'+rows+'<p class="info">選擇會套用至整份'+syncNames[key]+'資料，另一版本的差異會被取代。</p>'+errorSlot,btn('remote:'+key,'保留雲端','secondary')+btn('local:'+key,'提交本機版本','primary'),true)
 }catch(error){if(active())failForm(error.code==='resource-exhausted'?'服務額度不足，請稍後重試。':'請連線後再核對。')}
}
document.addEventListener('pending-sync',()=>{
 const status=$('#syncState')
 if(status)status.textContent=syncLabel()
})
function backupPage(){
 return '<h2>資料備份</h2><p class="info">檔案包含私人資料，請妥善保管。還原前會先核對各項數量，不會自動提交。</p>'+btn('export','下載備份','line')+btn('import','選擇備份檔案','line')+'<input type="file" hidden style="display:none" id="backupFile" accept=".json">'+errorSlot+historyControls5()
}
function exportCopy(raw=backupPayload()){
 const url=URL.createObjectURL(new Blob([raw],{type:'application/json'}))
 const a=document.createElement('a');a.href=url;a.download='PersonalOS-'+date(now())+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000)
}
function validateCopy(raw){
 const {version,data,created,source}=JSON.parse(raw)
 const timestamp=n=>Number.isSafeInteger(n)&&n>0&&n<8640000000000000-28800000
 if(version!==6||!timestamp(created)||!data||Object.keys(data).some(k=>!['cash','loans','memos','prefs'].includes(k)))throw Error()
 if((net&&!net.lab&&source!==undefined&&source!=='owner')||(net?.lab&&source!=='emulator')||(!net&&source!==undefined&&source!=='local-example'))throw Error('scope')
 if(Object.values(data).every(x=>x===null))throw Error()
 const clean={}
 for(const k of ['cash','loans','memos','prefs']){
 if(data[k]===null){clean[k]=null;continue}
 if(typeof data[k]!=='string'||new TextEncoder().encode(data[k]).length>=1048000)throw Error()
 const x=JSON.parse(data[k],(name,v)=>{
 if(['__proto__','constructor','prototype'].includes(name)||typeof v==='string'&&!['text','title','name','summary','boxname','planTitle','members','service'].includes(name)&&/[<>"']/.test(v))throw Error()
 return v
 })
 const qty=q=>Array.isArray(q)&&q.length===13&&q.every(n=>Number.isSafeInteger(n)&&n>=0)&&Number.isSafeInteger(sum(q))
 const checkedIds=rows=>{
  const ids=rows.filter(e=>e.id!==undefined).map(e=>e.id)
  if(ids.some(id=>typeof id!=='string'||!id)||ids.length!==new Set(ids).size)throw Error()
 }
 const checkedInputs=obj=>{
  if(obj===undefined)return
  if(!obj||Array.isArray(obj)||typeof obj!=='object'||Object.values(obj).some(fields=>!fields||Array.isArray(fields)||typeof fields!=='object'||Object.values(fields).some(v=>typeof v!=='string')))throw Error()
 }
 if(k==='cash'&&(!x.boxes.length||!x.boxes.every(b=>typeof b.name==='string'&&qty(b.q)&&Number.isSafeInteger(b.goal))||!x.log.every(e=>qty(e.before)&&qty(e.after)&&x.boxes[e.src]&&[0,1,2,3].includes(e.op))||!Number.isSafeInteger(x.goal)))throw Error()
 if(k==='loans'&&(!x.people.every(p=>typeof p.name==='string')||!x.events.every(e=>x.people[e.person]&&Number.isSafeInteger(e.amount))||!x.plans.every(p=>Number.isSafeInteger(p.rate)&&p.rate>0&&/^\d{4}-\d\d$/.test(p.from))))throw Error()
 if(k==='memos'){
  MemoModel.check(x)
  const existing=new Map(modules.memos.items.map(m=>[MemoModel.key(m),m]))
  x.items=x.items.flatMap(m=>{
   const latest=existing.get(MemoModel.key(m))
   if(m.done&&m.done<=now()-day)return latest?[latest]:[]
   if(net&&!net.lab&&!latest&&(source===undefined||created<now()-day))return []
   if(latest?.done>created)return [latest]
   return [m]
  })
  if(x.draft?.itemId?!x.items.some(m=>m.id===x.draft.itemId):x.draft?.id!=null&&!x.items.some(m=>m.at===x.draft.id))delete x.draft
  data[k]=JSON.stringify(x)
 }
 if(k==='prefs'){
  if(x.links5!=null&&(!Array.isArray(x.links5)||x.links5.some(r=>!r||typeof r.key!=='string'||typeof r.name!=='string'||!['box','person','item','page'].includes(r.kind)||r.anchor!=null&&typeof r.anchor!=='string')))throw Error()
  if(x.nickname5!=null&&(typeof x.nickname5!=='string'||x.nickname5.length>18))throw Error()
  if(x.frequency5!=null&&(!Array.isArray(x.frequency5)||x.frequency5.some(n=>!Number.isInteger(n)||n<0||n>255)))throw Error()
 }
 if(k==='prefs')for(const key of ['quick4','order4','recent4']){
  if(x[key]!==undefined&&(!Array.isArray(x[key])||!x[key].every(i=>Number.isInteger(i)&&shortcuts[i])))throw Error()
 }
 if(k==='prefs'&&(x.typeScale!==undefined&&![0,1,2].includes(x.typeScale)||!Array.isArray(x.order)||!Array.isArray(x.quick)||![...x.order,...x.quick,...(x.recent||[])].every(i=>Number.isInteger(i)&&shortcuts[i])||x.accent&&!/^#[a-f0-9]{6}$/i.test(x.accent)))throw Error()
 if(k==='loans'){
 checkedIds(x.events)
 if(x.people.some(p=>!p.name.trim())||!Number.isSafeInteger(x.events.reduce((n,e)=>n+e.amount,0)))throw Error()
 for(const d of [x.planDraft,x.splitDraft])if(d&&(!Array.isArray(d.names)||!d.names.every(n=>typeof n==='string')||!d.values||!Object.values(d.values).every(v=>typeof v==='string')))throw Error()
 const loans=new Map(x.events.filter(e=>e.type==='lend').map(e=>[e.id,e])),paid=new Map()
 if(loans.size!==x.events.filter(e=>e.type==='lend').length)throw Error()
 if(x.draft&&(!['lend','receive'].includes(x.draft.type)||!Array.isArray(x.draft.ids)||x.draft.ids.some(id=>!loans.has(id))||x.draft.at!=null&&!timestamp(x.draft.at)))throw Error()
 for(const e of x.events){
 if(!timestamp(e.at)||!Number.isInteger(e.person)||!['lend','receive'].includes(e.type)||e.amount<1)throw Error()
 if(e.type==='lend'&&(!Number.isSafeInteger(e.paid)||e.paid<0||e.paid>e.amount||!/^[0-9a-f-]{36}$/i.test(e.id)))throw Error()
 }
 for(const event of x.events.filter(e=>e.type==='receive')){
  if(!Array.isArray(event.parts)||new Set(event.parts.map(part=>part.id)).size!==event.parts.length||event.parts.reduce((s,p)=>s+p.amount,0)!==event.amount)throw Error()
  for(const part of event.parts){
   const loan=loans.get(part.id)
   if(!loan||loan.person!==event.person||!Number.isSafeInteger(part.amount)||part.amount<=0||event.at<loan.at)throw Error()
   paid.set(part.id,(paid.get(part.id)||0)+part.amount)
  }
 }
 for(const [id,loan] of loans)if((paid.get(id)||0)!==loan.paid)throw Error()
 for(const p of x.plans){
 checkedInputs(p.inputDrafts)
 if(!Number.isInteger(p.person)||!Number.isSafeInteger(p.rate*2400))throw Error()
 if(typeof p.title!=='string'||!p.title.trim()||!Number.isInteger(p.due)||p.due<1||p.due>31||!/^(19|20)\d\d-(0[1-9]|1[012])$/.test(p.from)||!x.people[p.person]||!Array.isArray(p.payments))throw Error()
 if(p.until&&(!validMonth(p.until)||p.until<p.from))throw Error()
 if(p.rates&&(!Array.isArray(p.rates)||p.rates.some((r,i)=>!validMonth(r.month)||r.month<p.from||!Number.isSafeInteger(r.rate)||!Number.isSafeInteger(r.rate*2400)||r.rate<1||i>0&&r.month<=p.rates[i-1].month)))throw Error()
 if(p.history&&(!Array.isArray(p.history)||p.history.some(x=>!timestamp(x.at)||typeof x.summary!=='string')))throw Error()
 if(p.changes!==undefined&&(!Array.isArray(p.changes)||p.changes.some(v=>!timestamp(v.at)||!timestamp(v.originalTime)||!validMonth(v.month)||v.month<p.from||!Number.isSafeInteger(v.before)||v.before<=0||!Number.isSafeInteger(v.after)||v.after<0||typeof v.waive!=='boolean')))throw Error()
 const monthly=new Map()
 for(const tx of p.payments){
  if(!timestamp(tx.at)||!validMonth(tx.month)||tx.month<p.from||!Number.isSafeInteger(tx.amount)||tx.amount<1||tx.waive!=null&&typeof tx.waive!=='boolean')throw Error()
  monthly.set(tx.month,(monthly.get(tx.month)||0)+tx.amount)
 }
 for(const [m,n] of monthly)if(n>subscriptionRate(p,m))throw Error()
 }
 }
 if(k==='cash'){
 checkedIds(x.log)
 checkedInputs(x.inputDrafts)
 if(!Number.isInteger(x.last)||!x.boxes[x.last]||!timestamp(x.created)||x.goal<0||!Number.isSafeInteger(x.boxes.reduce((s,b)=>s+sum(b.q),0)))throw Error()
 if(x.boxes.some(b=>!b.name.trim()||b.symbol!=null&&(!Number.isInteger(b.symbol)||!boxMarks[b.symbol])||b.goal<0||!Number.isInteger(b.color)||!palettes[b.color]||b.created!==undefined&&!timestamp(b.created)))throw Error()
 if(x.limit!=null&&(!Number.isSafeInteger(x.limit)||x.limit<=0))throw Error()
 for(const e of x.log)if(!Number.isSafeInteger(e.at)||!Array.isArray(e.delta)||e.delta.length!==13||e.delta.some((n,i)=>!Number.isSafeInteger(n)||e.before[i]+n!==e.after[i])||e.op===3&&(!x.boxes[e.dst]||!qty(e.destBefore)||!qty(e.destAfter)))throw Error()
 // Walk backwards from current inventory. The opening balances need not be zero.
 const balance=x.boxes.map(b=>b.q)
 let latest=Infinity
 function rewindBox(id,after,before){
  if(!balance[id].every((n,i)=>n===after[i]))throw Error()
  balance[id]=before
 }
 for(const e of x.log){
  if(!timestamp(e.at)||!Number.isInteger(e.src)||e.op===0&&e.delta.some(n=>n<0)||[1,3].includes(e.op)&&e.delta.some(n=>n>0))throw Error()
  if(e.at>latest||e.adjusts!=null&&!timestamp(e.adjusts))throw Error()
  if(e.counted!=null&&(e.op!==2||!qty(e.counted)||e.delta.some(Boolean)))throw Error()
  latest=e.at
  rewindBox(e.src,e.after,e.before)
  if(e.op===3&&(e.src===e.dst||!Number.isInteger(e.dst)||!e.delta.every((n,i)=>e.destBefore[i]-n===e.destAfter[i])))throw Error()
  if(e.op===3)rewindBox(e.dst,e.destAfter,e.destBefore)
 }
 if(x.draft){
  const d=x.draft
  if(!qty(d.q)||!Number.isInteger(d.src)||!x.boxes[d.src]||![0,1,2,3].includes(d.op)||![0,1,2].includes(d.cat))throw Error()
  if(d.op===3&&(d.dst===d.src||!Number.isInteger(d.dst)||!x.boxes[d.dst]))throw Error()
  if(d.at!=null&&!timestamp(d.at)||d.adjusts!=null&&!timestamp(d.adjusts))throw Error()
  for(const [id,q] of Object.entries(d.parts||{}))if(!/^(0|[1-9]\d*)$/.test(id)||!x.boxes[id]||!qty(q))throw Error()
 }
 }
 clean[k]=data[k]
 }
 return clean
}
document.addEventListener('change',async e=>{
 if(e.target.id!=='backupFile'||!e.target.files.length)return
 const picker=e.target
 forgetRestore()
 try{
 const file=e.target.files[0];e.target.value=""
 if(file.size>9000000)throw Error()
 const raw=await file.text()
 if(!picker.isConnected||!db||dlg.open||sub!=='backup')return
 previewRestore5(raw)
 }catch(error){forgetRestore();failForm(error.message==='scope'?'備份來源不符，不會混合本機、測試及正式資料。':'無法核對備份格式或帳目，未有改動資料。')}
})
function previewRestore5(raw){
 forgetRestore()
 restoreData=validateCopy(raw)
 const payload=JSON.parse(raw)
 restoreLegacy=payload.source===undefined
 const filtered=payload.data.memos&&JSON.parse(payload.data.memos).items.length-JSON.parse(restoreData.memos).items.length
 const counts=[x=>x.log.length,x=>x.events.length,x=>x.items.length,x=>(x.quick4||x.quick).length]
 const current=[db,L(),modules.memos,pref()]
 const legacy=restoreLegacy?'<p class="info">舊版 v6 備份沒有來源標記。只可選擇自己從同一帳簿下載的檔案，如未能確認請取消。</p>':''
 const effects=Object.values(restoreData).map((v,i)=>line(['現金紀錄','借還紀錄','備忘','捷徑'][i],v===null?'保留現有':counts[i](current[i])+' → '+counts[i](JSON.parse(v)))).join('')
 const cash=restoreData.cash&&JSON.parse(restoreData.cash)
 const loans=restoreData.loans&&JSON.parse(restoreData.loans)
 const summary=(cash?line('庫存總額',money(total())+' → '+money(cash.boxes.reduce((n,b)=>n+sum(b.q),0))):'')+(loans?line('每月訂閱',L().plans.length+' → '+loans.plans.length):'')
 layer='restore'
 sheet('匯入前核對','<small>備份於 '+time(payload.created)+' · 現有 → 還原後</small>'+legacy+(filtered?'<p>已略過 '+filtered+' 項過期或無法確認的舊備忘。</p>':'')+effects+summary+'<p class="info">先下載目前帳簿。下一步確認後才會取代資料。</p>'+errorSlot,btn('finish','取消','secondary')+btn('restore','下載目前備份','primary'))
}
function prepareRestore(){
 if(layer!=='restore'||!restoreData)return
 try{
  const raw=backupPayload()
  restoreBaseline=JSON.stringify(JSON.parse(raw).data)
  exportCopy(raw)
  layer='confirmRestore'
  const targets=Object.values(restoreData).map((v,i)=>v===null?'':['現金','借還及訂閱','備忘','設定及捷徑'][i]).filter(Boolean)
  sheet('確認還原','<p>將取代'+targets.join('、')+'。請先確認目前備份已成功下載及妥善保存。</p>'+(restoreLegacy?'<p class="info">此檔案沒有來源標記。確認還原即代表你已核對來自同一帳簿。</p>':'')+btn('export','重新下載目前備份','link')+errorSlot,btn('finish','取消','secondary')+btn('applyRestore','已保存，還原','primary'))
 }catch{failForm('未能下載目前備份，請先核對同步狀態。')}
}
function preferencesPage(){
 return '<h2>展示</h2>'+toggle('privateDisplay','預設遮罩',pref().privateDisplay)+toggle('displaySystem','展示時跟隨系統深淺色',pref().displaySystem!==false)+toggle('awake','保持屏幕常亮',pref().awake)+toggle('biometric','解開遮罩時驗證裝置',!!localStorage.getItem('pos-white-credential'))+'<small id="bioMsg" role="status"></small><h2>借還款</h2>'+toggle('remind','顯示訂閱提醒',pref().remind!==false)+pushPreference()+'<h2>備忘</h2>'+toggle('completed','顯示已完成',pref().completed!==false)
}
let wake, wakeVersion=0
function wakeLabel(){return !pref().awake?'':wake&&!wake.released?'保持屏幕常亮中':'此裝置未能保持屏幕常亮'}
function wakeState(){if($('#wakeMsg'))$('#wakeMsg').textContent=wakeLabel()}
async function manageWake(allow=true){
 const version=++wakeVersion,old=wake;wake=null
 if(old)await old.release().catch(()=>{})
 if(version!==wakeVersion)return
 if(allow&&sub==='display'&&pref().awake&&navigator.wakeLock&&!document.hidden){
  try{
   const lock=await navigator.wakeLock.request('screen')
   if(version!==wakeVersion){await lock.release();return}
   wake=lock
   lock.addEventListener('release',wakeState,{once:true})
  }catch{}
 }
 wakeState()
}
document.addEventListener('visibilitychange',manageWake)
function captureSwitches(){
 const list=main.querySelectorAll('[role=switch]')
 if(!list.length)return null
 return new Map([...list].map(button=>{
  const track=button.querySelector('.switch')
  const position=parseFloat(getComputedStyle(track,'::before').translate)||0
  return [button.dataset.act,{position,checked:button.getAttribute('aria-checked'),focused:button===document.activeElement}]
 }))
}
function restoreSwitches(previous){
 if(!previous)return
 for(const button of main.querySelectorAll('[role=switch]')){
  const before=previous.get(button.dataset.act)
  if(!before)continue
  if(before.focused)button.focus({preventScroll:true})
  if(reduced.matches||button.getAttribute('aria-checked')===before.checked)continue
  const track=button.querySelector('.switch')
  track.classList.add('tracking')
  track.style.setProperty('--thumb',before.position+'px')
  void track.offsetWidth
  track.classList.remove('tracking')
  track.style.removeProperty('--thumb')
 }
}
let draggingSwitch
function finishSwitch(e){
 const g=draggingSwitch
 if(!g||e.pointerId!=null&&g.id!==e.pointerId)return
 draggingSwitch=null
 if(!g.dragged)return
 pressed=true
 if(g.button.isConnected&&e.type==='pointerup'&&!g.cancelled&&Math.abs(e.clientY-g.y)<30&&Math.abs(e.clientX-g.x)>11){
  const on=e.clientX>g.x
  if(on!==g.on)act(g.button.dataset.act)
 }
 g.track.classList.remove('tracking')
 g.track.style.removeProperty('--thumb')
}
document.addEventListener('pointerdown',e=>{
 const button=e.target.closest('[role=switch]')
 if(!button||!e.isPrimary||e.button!==0||button.disabled||busy)return
 draggingSwitch={id:e.pointerId,x:e.clientX,y:e.clientY,button,track:button.querySelector('.switch'),on:button.getAttribute('aria-checked')==='true'}
})
document.addEventListener('pointermove',e=>{
 const g=draggingSwitch
 if(!g||e.pointerId!==g.id||g.cancelled)return
 const dx=e.clientX-g.x,dy=e.clientY-g.y
 if(Math.abs(dy)>Math.max(8,Math.abs(dx))){g.cancelled=true;return}
 if(!g.dragged&&Math.abs(dx)<5)return
 if(!g.button.isConnected)return
 if(!g.dragged)g.button.setPointerCapture(e.pointerId)
 g.dragged=true
 if(reduced.matches)return
 g.track.classList.add('tracking')
 g.track.style.setProperty('--thumb',Math.max(0,Math.min(20,(g.on?20:0)+dx))+'px')
})
document.addEventListener('pointerup',finishSwitch)
document.addEventListener('pointercancel',finishSwitch)
window.addEventListener('blur',finishSwitch)
function settingsPage(){
 if(sub==='audit'||sub==='inventory'||sub.startsWith('item'))return inventoryView(sub)
 if(sub==='preferences')return preferencesPage()
 if(sub==='backup')return backupPage()
 if(sub==='sync')return syncPage()
 if(sub==='appearance')return '<h2>主題</h2>'+buttons(['跟隨系統','淺色','深色'],['system','light','dark'].indexOf(pref().theme),'theme')+toggle('still','減少動態效果',pref().still)+'<h2>文字大小</h2>'+buttons(['標準','大','特大'],pref().typeScale||0,'typeScale')+'<h2>淺色背景</h2>'+buttons(['米白','純白'],pref().paper5?1:0,'paper5')+'<h2>主題顏色</h2>'+['松綠','海藍','葡萄紫'].map((x,i)=>line(x,pref().accent===['#096754','#1d60cd','#7844bf'][i]?'✓':'','accent:'+i)).join('')
 if(sub==='security')return privateSettings()+line('本機裝置驗證',localStorage.getItem(credentialKey)?'已設定':'選用','open:preferences')+btn('lock5',mark31('shield')+'顯示隱私時鐘','line')
 if(sub==='cashset')return '<h2>大額提示門檻（HK$）</h2><input aria-label="大額提示門檻（港幣）" id="limit" inputmode="decimal" value="'+(db.limit||50000)/100+'"><small id="err"></small>'+btn('limit','儲存','line')+btn('goal:-1','總儲蓄目標','line')
 return settings31()+btn('open:itemsHome','物品','line')+btn('open:audit','操作紀錄','line')
}
function extra(){
 if(sub==='boxLog')return boxLog312()
 if(sub==='boxView')return vaultPage()
 if(sub==='layout')return '<div class="arrange5">'+arrange5()+layout()+'</div>'
 if(sub==='library')return libraryPage()
 if(sub==='activity')return activityPage()
 if(sub==='search')return '<input id="find" aria-label="搜尋" placeholder="搜尋功能、人物、備忘或保管箱">'+btn('findItem5',mark31('box')+'用關鍵字找物品及位置','line')+'<section id="matches">'+results('')+'</section>'
 if(['clock','weather','display'].includes(sub))return displayPage()
 if(sub==='person')return personPage()
 return settingsPage()
}
function results(q){
 const match=s=>s.toLowerCase().includes(q.trim().toLowerCase())
 return [...shortcuts.map(([x,_,cmd])=>[x,'功能',cmd]),...db.boxes.map((b,i)=>[b.name,'保管箱','vault:'+i]),...modules.loans.people.map((x,i)=>[x.name,'借還','person:'+i]),...modules.memos.items.map((x,i)=>[x.text,'備忘','note:'+i,metaWords5(x)])].filter(([x,,,terms])=>match(terms||x)).map(([x,k,c])=>line(esc(x),k,c)).join('')||'<small>找不到結果</small>'
}
document.addEventListener('input',e=>{if(e.target.id==='find')$('#matches').innerHTML=results(e.target.value)})
let sorting
document.addEventListener('dragstart',e=>{sorting=e.target.closest('.sort')?.dataset.sort})
document.addEventListener('dragover',e=>{if(sorting)e.preventDefault()})
function reorder(dest){
 if(!dest||!sorting)return
 const [key,i]=sorting.split('-'),[k,j]=dest.split('-')
 if(key!==k||i===j)return
 const arr=tileOrder(key);arr.splice(+j,0,arr.splice(+i,1)[0]);saveTileOrder(key,arr);syncPref()
}
document.addEventListener('drop',e=>{e.preventDefault();reorder(e.target.closest('.sort')?.dataset.sort);sorting=null})
function syncPref(){render();return put('prefs')}
function more(a,arg,i){
 const p=pref()
 switch(a){
 case 'vault':case 'boxView':if(!db.boxes[i])return;box31=i;unit31=span31=0;return openPage('boxView')
 case 'toggle':
 if(arg==='biometric')return configureDevice()
 if(['completed','remind','displaySystem'].includes(arg))p[arg]=p[arg]===false
 else if(arg==='dark')p.theme=isDark()?'light':'dark'
 else if(arg==='system')p.theme=p.theme==='system'?(isDark()?'dark':'light'):'system'
 else p[arg]=!p[arg]
 break
 case 'theme':if(pref().theme===['system','light','dark'][i])return;return switchView('main .tabs .on',()=>{p.theme=['system','light','dark'][i];syncPref()})
 case 'typeScale':if(i!==(p.typeScale||0)){p.typeScale=i;return syncPref()}return
 case 'accent':p.accent=['#096754','#1d60cd','#7844bf'][i];break
 case 'up':case 'remove':case 'add':{
 const [key,n]=arg.split('-'),arr=tileOrder(key)
 if(a==='up')arr.splice(n-1,0,arr.splice(+n,1)[0])
 else if(a==='add'){if(!shortcuts[n]||arr.includes(+n))return;arr.push(+n)}
 else arr.splice(+n,1)
 saveTileOrder(key,arr)
 if(a==='add')close()
 break}
 case 'addTile':{
  const ids=tileOrder(arg)
  layer='layout'
  return sheet('加入入口',shortcuts.map(([x],n)=>ids.includes(n)?'':btn('add:'+arg+'-'+n,x,'line')).join('')||'已加入全部入口')
 }
 case 'resetTiles':p.iconsOnly=false;delete p.homeBlocks;delete p.dockOrder;saveTileOrder('order',[0,1,2,3,4,5]);saveTileOrder('quick',[6,9,7,8]);break
 default:return moduleAction(a,arg,i)
 }
 syncPref()
}
darkMode.addEventListener('change',()=>{if(db&&!dlg.open)render()})
const L=()=>modules.loans
const debt=x=>x.amount-x.paid
const debts=i=>L().events.filter(x=>x.person===i&&x.type==='lend')
const remaining=i=>debts(i).reduce((s,x)=>s+debt(x),0)
const outstanding=()=>L().events.reduce((s,e)=>e.type==='lend'?s+debt(e):s,0)
const failForm=msg=>{
 const err=$('dialog[open] #formErr')||$('#formErr')
 if(err){err.textContent=msg;err.scrollIntoView({block:'nearest'})}
}
function resetError(){
 for(const el of document.querySelectorAll('dialog[open] #formErr,dialog[open] #err'))el.textContent=''
}
document.addEventListener('input',e=>{
 if(dlg.contains(e.target))resetError()
 if(e.target.id==='limit'&&$('#err'))$('#err').textContent=''
})
const errorSlot='<small class="error" id="formErr" role="alert"></small>'
const field=(id,label,value='')=>'<label><small>'+label+'</small><input maxlength="80" id="'+id+'" value="'+esc(value)+'"></label>'
const options=(names,cmd)=>'<div class="picks">'+names.map((x,i)=>btn(cmd+':'+i,esc(x),'secondary')).join('')+'</div>'
const val=id=>$('#'+id).value.trim()
const cents=s=>/^\d{1,8}(\.\d{1,2})?$/.test(s)?Math.round(+s*100):0
function goalHistory(i,g){
 const rows=cashSnapshotSeries(i,db.boxes[i]?.created||db.created)
 return '<h3>儲蓄進度 · 按目前目標</h3>'+rows.map(({t,v})=>line(time(t),money(v)+(g?'　'+(100*v/g).toFixed(1)+'%':''))).join('')
}
function minPieces(q,value){
 const first=solve(q,value)
 if(!first)return null
 let best=first,count=first.reduce((s,x)=>s+x,0)
 const work=zero(),rest=zero()
 for(let i=12;i>=0;i--)rest[i]=(rest[i+1]||0)+q[i]*hkd[i]
 // Fill the remaining value fractionally with the largest available notes.
 // Rounding that piece count up is a lower bound, even with missing denominations.
 function lower(i,left){
  let pieces=0
  while(left&&i<hkd.length){
   if(q[i]*hkd[i]>=left)return pieces+Math.ceil(left/hkd[i])
   left-=q[i]*hkd[i];pieces+=q[i];i++
  }
  return left?Infinity:pieces
 }
 function next(i,left,used){
  if(!left){if(used<count){count=used;best=work.slice(0,i).concat(zero().slice(i))}return}
  if(i>=13||left>rest[i]||used+lower(i,left)>=count)return
  const low=Math.max(0,Math.ceil((left-(rest[i+1]||0))/hkd[i]))
  for(let n=Math.min(q[i],Math.floor(left/hkd[i]));n>=low;n--){
   const remain=left-n*hkd[i]
   if(used+n+lower(i+1,remain)>=count)break
   work[i]=n;next(i+1,remain,used+n)
  }
 }
 next(0,value,0)
 return best
}
let dragTile
document.addEventListener('pointerdown',e=>{
 const row=e.target.closest('.sort')
 if(!row||!e.isPrimary||e.target.closest('button')||e.pointerType==='mouse')return
 dragTile={row,y:e.clientY,id:e.pointerId}
 sorting=row.dataset.sort
 row.setPointerCapture(e.pointerId)
})
document.addEventListener('pointermove',e=>{
 if(!dragTile||e.pointerId!==dragTile.id)return
 const {row,y}=dragTile
 row.style.translate='0 '+(e.clientY-y)+'px';row.classList.add('lifting')
})
function releaseTile(e){
 if(!dragTile||e.pointerId!=null&&e.pointerId!==dragTile.id)return
 const {row}=dragTile
 row.style.translate='';row.classList.remove('lifting');dragTile=null
 if(e.type==='pointerup')reorder(document.elementFromPoint(e.clientX,e.clientY)?.closest('.sort')?.dataset.sort)
 sorting=null
}
document.addEventListener('pointerup',releaseTile)
document.addEventListener('pointercancel',releaseTile)
window.addEventListener('blur',releaseTile)
function loanSummary(records){
 const lent=records.filter(x=>x.type==='lend').reduce((s,x)=>s+x.amount,0)
 const paid=records.filter(x=>x.type==='receive').reduce((s,x)=>s+x.amount,0)
 return line('累計借出',money(lent))+line('累計收回',money(paid))
}
let form,proposal,draftTimer,noteIndex=-1
function saveForm(){
 clearTimeout(draftTimer)
 if(!dlg.open)return
 if(layer==='loan'){
 form.name=$('#who')?.value
 form.title=$('#reason')?.value||''
 L().draft=structuredClone(form)
 saveDraftModule('loans')
 }
 if(layer==='note'){
 modules.memos.draft={...meta5(),text:$('#memo').value,general:$('#kind31')?.getAttribute('aria-pressed')==='true',id:modules.memos.items[noteIndex]?.at,itemId:modules.memos.items[noteIndex]?.id}
 saveDraftModule('memos')
 }
}
document.addEventListener('input',e=>{if(e.target.id==='memo'&&$('#chars31'))$('#chars31').textContent=e.target.value.length+' / 4000';if(['memo','who','reason'].includes(e.target.id))saveForm()})

function loanDate(){
 const t=new Date((form.at||now())+28800000)
 const y=t.getUTCFullYear(),m=t.getUTCMonth(),n=t.getUTCDate()
 const offset=(new Date(Date.UTC(y,m,1)).getUTCDay()+6)%7
 const days=new Date(Date.UTC(y,m+1,0)).getUTCDate()
 layer='loanDate'
 sheet('香港日期與時間','<div class="flex">'+btn('monthJump:-1','上月','link')+'<b>'+y+'年 '+(m+1)+'月</b>'+btn('monthJump:1','下月','link')+'</div><div class="calendar">'+[...'一二三四五六日'].map(x=>'<small>'+x+'</small>').join('')+'<span></span>'.repeat(offset)+Array.from({length:days},(_,j)=>btn('dayPick:'+(j+1),j+1,j+1===n?'chosen':'')).join('')+'</div><div class="flex">'+btn('minutes:-60','−時','link')+btn('minutes:-1','−分','link')+'<b>'+time(t.getTime()-28800000).slice(11)+'</b>'+btn('minutes:1','＋分','link')+btn('minutes:60','＋時','link')+'</div>',btn('nowDate','自動時間','secondary')+btn('acceptDate','完成','primary'))
}
function loanForm(type){
 layer='loan'
 const out=type==='lend',who=form.name??L().people[form.id]?.name??''
 const pick='<div class="flex"><small>'+(out?'最近往來':'尚未還款')+'</small>'+(peopleForLoans(out).length>3?btn('loanFriends','全部朋友 ›','link'):'')+'</div><div class="loanWho" id="loanWho">'+loanFriends(out)+'</div>'
 const left='<section>'+pick+(out?field('who','姓名或暱稱',who):allocationList())+'</section>'
 const pad='<div class="amount" id="num" aria-live="polite" style="color:var(--'+(out?'out':'in')+')">'+esc(form.sum||'0')+'</div>'+options([50,100,200,500],'preset')+'<div class="pad">'+[1,2,3,4,5,6,7,8,9,'.',0,'⌫'].map(k=>btn('key:'+k,k)).join('')+'</div>'
 const more=btn('expand','更多選項','link')+'<div id="moreLoan" hidden>'+field('reason','備註',form.title)+line('香港時間',form.at?time(form.at):'自動','loanDate')+'</div>'
 sheet(out?'新增借出':'指定還款',left+'<section>'+pad+more+errorSlot+'</section>',btn('checkLoan','核對','primary '+(out?'red':'green')),true)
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
 if($('#picked'))friendPicker()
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
 next.events.unshift({id:crypto.randomUUID(),type:'receive',person:id,amount:n,title:form.title||'收款',parts,at:form.at||now()})
 }
 const title=out?'借出':'收款'
 const eventTime=next.events[0].at,allocations=next.events[0].parts||[]
 next.events.sort((a,b)=>b.at-a.at)
 previewLoan(next,title,'<h2>'+esc(next.people[id].name)+'</h2><div class="amount" style="color:var(--'+(out?'out':'in')+')">'+(out?'− ':'+ ')+money(n)+'</div>'+line('香港時間',time(eventTime))+line('尚欠',money(remaining(id))+' → '+money(remaining(id)+(out?n:-n)))+allocations.map((p,j)=>line((j+1)+' · '+esc(next.events.find(e=>e.id===p.id).title)+'<small>'+time(p.at)+'</small>',money(p.amount))).join(''))
}
const monthKey=(at=now())=>date(at).slice(0,7)
function planDue(p,month){
 return subscriptionRate(p,month)-p.payments.filter(x=>x.month===month).reduce((s,x)=>s+x.amount,0)
}
function cumulativeDue(p){
 return totalCharges(p,monthKey())-p.payments.filter(x=>x.month<=monthKey()).reduce((s,x)=>s+x.amount,0)
}
function plans(){
 layer='plans'
 sheet('每月訂閱',planList(),btn('plan',L().planDraft?'繼續新增訂閱':'新增訂閱','primary'))
}
let monthOffset=0
function selectedMonth(){const m=new Date(monthKey()+'-01T00:00:00Z');m.setUTCMonth(m.getUTCMonth()+monthOffset);return m.toISOString().slice(0,7)}
function subscription(i){
 const p=L().plans[i],month=selectedMonth()
 layer='subscription';editingPlan=i
 const waive=btn('waive:'+i,'豁免','secondary')
 sheet(esc(p.title)+' · '+personName(p.person),planDetail(i),!subscriptionRate(p,month)?btn('activeMonth:'+i,'查看有效月份','primary'):(planDue(p,month)?waive:'')+btn('pay:'+i,'核對收款','primary'))
 setSavedFields()
}
function notes(){return memoView()}
function allMemoRows(){
 return modules.memos.items.map((m,j)=>line(esc(m.text),m.done?'已完成':m.general?'一般備忘':'待辦','note:'+j)).join('')||'未有備忘'
}
async function moduleAction(a,arg,i){
 switch(a){
 case 'pending':return pendingChanges().length?syncPanel():openPage('sync')
 case 'sync':return syncAction(arg)
 case 'dropMemo':if(layer!=='diff')return;return sheet('放棄本機備忘變更？','會採用雲端版本，本機未提交嘅內容將會移除。'+errorSlot,btn('close','取消','secondary')+btn('discardMemo:memos','確認放棄','primary red'))
 case 'diff':return diff(arg)
 case 'saveStaged':
 if(layer!=='pending'||net?.currentRole()!=='owner')return
 try{return savePendingCopy(arg,net.stagedCopy(arg))}catch{return failForm('正在處理本機變更，請稍後重試。')}
 case 'exportPending':if(layer==='diff'&&comparison?.ledger)return savePendingCopy(arg);return
 case 'askRemote':if(layer!=='diff'||!comparison?.ledger)return
 return sheet('放棄此裝置的變更？','會移除未提交的'+syncNames[arg]+'變更，繼續使用雲端版本。'+errorSlot,btn('diff:'+arg,'返回核對','secondary')+btn('remote:'+arg,'確認放棄','primary red'))
 case 'discardMemo':case 'local':case 'remote':{
 if(layer!=='diff'||!comparison)return
 const original=comparison
 const ok=await submitChange(async()=>{
  await reconcile(arg,original.version,a==='discardMemo'?null:a==='local',original.expected)
  return true
 },error=>error?.message==='size'?'合併後的資料過大，尚未提交。請保留本機副本。':error?.code==='resource-exhausted'?'服務額度不足，未有提交，請稍後重試。':'資料已更新，請重新核對。')
 if(ok){close();if(a==='remote'&&original.remote===null)location.reload()}
 return}
 case 'continueEdit':if(arg==='memos')return act('resumeNote');return act('resumeLoan')
 case 'forget':case 'retain':clearTimeout(draftTimer);if(a==='forget')delete modules[arg].draft;await put(arg);return close()
 case 'export':try{exportCopy()}catch{failForm('請等待同步完成')}return
 case 'import':return $('#backupFile').click()
 case 'restore':return prepareRestore()
 case 'applyRestore':
 if(layer!=='confirmRestore'||!restoreData||!restoreBaseline)return
 if(await submitChange(async()=>{
  if(JSON.stringify(JSON.parse(backupPayload()).data)!==restoreBaseline)throw Error('changed')
  await restorePayload(restoreData)
  return true
 },()=> '資料或連線狀態有變。請取消，核對最新資料後再選擇備份。')){
  forgetRestore()
  location.reload()
 }
 return
 case 'personOrder':personOrder=1-personOrder;render();revealSelection($('#peopleRows'));$('[data-act=personOrder]')?.focus({preventScroll:true});return
 case 'peopleFilter':case 'entryFilter':case 'insightMode':return setLoanFilter(a,i)
 case 'entryMonths':return entryMonths()
 case 'entryMonth':entryLimit=40;entryMonth=arg;return close()
 case 'moreEntries':entryLimit+=40;return render()
 case 'morePerson':personLimit+=40;return render()
 case 'loanEntry':return loanEntry(i)
 case 'entryFriend':close();personLimit=40;person=i;return openPage('person')
 case 'repayEntry':return collectEntry(i)
 case 'loanWindow':return moveLoanWindow(i)
 case 'loantab':if(loanTab===i)return
 {const dir=i-loanTab
 switchView('.loanTabs .on',()=>{loanTab=i;render()});scrollTo(0,0)
 revealSelection($('.loanBody'),dir);return}
 case 'person':if(sub==='person')return;personLimit=40;person=i;return openPage('person')
 case 'restartLoan':{const [route,person]=arg.split('-');delete L().draft;clearTimeout(draftTimer);await put('loans');return act(route+(person?':'+person:''))}
 case 'resumeLoan':form=structuredClone(L().draft);return loanForm(form.type)
 case 'lend':case 'receive':if(L().draft){layer='recover';return sheet('未完成嘅借還草稿','你可以繼續輸入，或放棄草稿再開始。',btn('restartLoan:'+a+'-'+(arg??''),'放棄並重開','secondary')+btn('resumeLoan','繼續草稿','primary'))}form={type:a,id:arg===undefined?undefined:i,ids:[],sum:'',title:''}
 if(a==='receive'){
  const people=peopleForLoans(false)
  if(form.id===undefined&&people.length===1)form.id=people[0]
  const open=debts(form.id).filter(debt)
  if(open.length===1)form.ids=[open[0].id]
 }
 loanForm(a)
 if(a==='lend'&&arg===undefined)$('#who').focus({preventScroll:true})
 return
 case 'loanFriends':return allLoanFriends()
 case 'returnLoan':return loanForm(form.type)
 case 'fullDebt':form.sum=(allocated()/100).toFixed(2);$('#num').textContent=form.sum;return saveForm()
 case 'choose':form.name=undefined
 if(form.id!==i){
  const open=debts(i).filter(debt)
  form.ids=form.type==='receive'&&open.length===1?[open[0].id]:[]
 }
 form.id=i;loanForm(form.type);return saveForm()
 case 'allocate':{
 const y=$('.selectDebts').scrollTop
 if(form.ids.includes(arg))form.ids.splice(form.ids.indexOf(arg),1);else form.ids.push(arg)
 loanForm(form.type);$('.selectDebts').scrollTop=y
 dlg.querySelector('[data-act="allocate:'+arg+'"]')?.focus({preventScroll:true})
 return saveForm()}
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
 case 'acceptDate':if(datingCash){datingCash=false;d.at=form.at;draft();return edit()}loanForm(form.type);$('#moreLoan').hidden=false;return saveForm()
 case 'expand':$('#moreLoan').hidden=!$('#moreLoan').hidden;return
 case 'checkLoan':return checkLoan()
 case 'revise':return reviseProposal()
 case 'saveLoan':{
 if(layer!=='loanreview')return
 clearTimeout(draftTimer);const ok=await submitChange(()=>put('loans',proposal))
 if(!ok)return
 modules.loans=proposal;proposal=null;render();layer='done';sheet(pendingChanges().includes('loans')?'等待核對':'借還紀錄已儲存','<p>'+(pendingChanges().includes('loans')?'借還紀錄待核對，未提交。':'已更新借還帳簿。')+'現金庫存不變。</p>',btn('finish','完成','primary'));return}
 case 'readMonth':return readMonth(i)
 case 'periodStep':periodStep(i);return saveGroup()
 case 'friend':return chooseFriend(L().people[i].name)
 case 'newFriend':return chooseFriend(val('members'))
 case 'unpick':chosen.splice(i,1);friendPicker();return saveGroup()
 case 'split':case 'plan':case 'continueGroup':return openGroup(arg||a)
 case 'forgetGroup':delete L()[arg+'Draft'];put('loans');return close()
 case 'checkPlan':case 'checkSplit':{
 const pending=val('members')
 if(pending&&chosen.length)return failForm('請先加入搜尋中嘅朋友，或清空搜尋欄')
 const names=chosen.length?chosen.slice():pending.split(/[,，、]/).map(x=>x.trim()).filter(Boolean),n=cents(val('price')),plan=a==='checkPlan'
 if(!names.length||new Set(names).size!==names.length||n<(plan?1:names.length+1))return failForm('請核對姓名、重複成員及金額')
 if(plan&&(!/^(19|20)\d\d-(0[1-9]|1[012])$/.test(val('firstMonth'))||!val('service')||!/^([1-9]|[12]\d|3[01])$/.test(val('due'))))return failForm('請核對名稱、開始月份及提醒日')
 const next=structuredClone(L()),count=names.length+1
 delete next[layer+'Draft']
 const share=j=>Math.floor(n/count)+(j<n%count?1:0)
 if(plan&&L().plans.some(p=>names.includes(L().people[p.person].name)&&p.title.trim().toLowerCase()===val('service').toLowerCase()))return failForm('已有朋友訂閱同一服務，請核對成員')
 let body=plan?line('訂閱',esc(val('service')))+line('開始月份',val('firstMonth'))+line('提醒','每月 '+val('due')+' 日')+line(names.length+' 人每月合計',money(n*names.length)):line('自己',money(share(0)))
 names.forEach((name,j)=>{
 let id=next.people.findIndex(x=>x.name===name)
 if(id<0)id=next.people.push({name})-1
 if(plan)next.plans.push({title:val('service'),rate:n,due:+val('due'),person:id,from:val('firstMonth'),payments:[]})
 else next.events.unshift(lendEvent(id,share(j+1),'聚餐代付'))
 body+=line(esc(name),money(plan?n:share(j+1)))
 })
 return previewLoan(next,plan?'訂閱':'夾錢',body)}
 case 'filterPlan':return filterPlans(i)
 case 'firstDue':{
 const first=firstUnpaidMonth(L().plans[i]);if(first){monthOffset=monthNumber(first)-monthNumber(monthKey());return subscription(i)}return}
 case 'plans':form=null;return plans()
 case 'subscription':form=null;monthOffset=0;return subscription(i)
 case 'fixFee':return feeCorrection(arg)
 case 'activeMonth':{const p=L().plans[i];monthOffset=monthNumber(selectedMonth()<p.from?p.from:p.until)-monthNumber(monthKey());return subscription(i)}
 case 'addMembers':return addMembers(i)
 case 'planSettings':return planSettings(i)
 case 'checkTerms':return reviewTerms(i)
 case 'reviewFee':return reviewCorrection(arg)
 case 'returnPlan':return subscription(i)
 case 'currentMonth':return openPad($('[data-act="currentMonth:'+i+'"]'),i)
 case 'earlier':case 'later':{
  const n=monthNumber(selectedMonth())+(a==='later'?1:-1)
  if(!validMonth(monthFromNumber(n)))return
  monthOffset=n-monthNumber(monthKey());return subscription(i)}
 case 'waive':case 'pay':{
 const next=structuredClone(L()),p=next.plans[i],waive=a==='waive'
 let n=waive?planDue(p,selectedMonth()):cents(val('fee'))
 if(n<=0||!subscriptionRate(p,selectedMonth())||!Number.isSafeInteger(p.rate)||p.rate<=0)return failForm('請核對月份及金額')
 let body=line(esc(p.title),personName(p.person))+line(waive?'豁免合計':'收款合計',money(n))
 const startMonth=monthOffset
 if(!waive&&p.inputDrafts)delete p.inputDrafts[draftKey()]
 while(n){
 const month=selectedMonth(),amount=Math.min(n,planDue(p,month))
 if(!subscriptionRate(p,month)||monthOffset-startMonth>=600||amount<0){monthOffset=startMonth;return failForm('款項超出有效月份，請核對預繳金額或結束日期。')}
 if(amount){p.payments.unshift({month,amount,waive,at:now()});body+=line(month,money(amount));n-=amount}
 monthOffset++
 }
 monthOffset=startMonth
 body+=line('截至本月累計尚欠',money(cumulativeDue(p)))
 return previewLoan(next,waive?'豁免':'訂閱收款',body)}
 case 'returnFields':case 'clearFields':return resumeFields(a==='clearFields')
 case 'important5':importantOnly5=!importantOnly5;return chooseMemoGroup(memoGroup)
 case 'memoGroup':return chooseMemoGroup(i)
 case 'moreMemos':memoLimit+=50;$('#memoList').innerHTML=memoList();return
 case 'allnotes':layer='allnotes';return sheet('全部備忘',allMemoRows(),btn('finish','完成','primary'))
 case 'restartNote':clearTimeout(draftTimer);delete modules.memos.draft;await put('memos');return act('note'+(arg?':'+arg:''))
 case 'resumeNote':{layer='resumeMemo'
 const draft=modules.memos.draft
 const idx=modules.memos.items.findIndex(x=>draft.itemId?x.id===draft.itemId:x.at===draft.id)
 moduleAction('note','',idx);$('#memo').value=draft.text;$('#chars31').textContent=draft.text.length+' / 4000';if(draft.general!=null)setKind31(draft.general);return}
 case 'note':if(modules.memos.draft&&layer!=='resumeMemo'){layer='recover';return sheet('未完成嘅備忘','選擇要保留嘅內容。',btn('restartNote:'+(arg??''),'放棄並重開','secondary')+btn('resumeNote','繼續草稿','primary'))}
 noteIndex=Number.isInteger(i)?i:-1;const old5=layer==='resumeMemo'?modules.memos.draft:modules.memos.items[i];layer='note';sheet(noteIndex<0?'新增備忘':'編輯備忘','<div class="write31"><textarea maxlength="4000" aria-label="備忘內容" id="memo" placeholder="想記下什麼？">'+esc(modules.memos.items[i]?.text||'')+'</textarea>'+kindPicker312(!!modules.memos.items[i]?.general)+'<small id="chars31"></small></div>'+editMeta5(old5||{})+errorSlot,btn('storeNote:'+(Number.isInteger(i)?i:-1),'儲存','primary'));bindLinks5(i);return
 case 'kind31':{if(($('#kind31').getAttribute('aria-pressed')==='true')!==(i===1)){setKind31(i===1);saveForm()}return}
 case 'storeNote':case 'pin':case 'done':{
 if(a==='storeNote'&&layer!=='note')return
 const originalDone=a==='done'?modules.memos.items[i].done:0
 const m=structuredClone(modules.memos)
 if(a==='pin')m.items[i].pinned=!m.items[i].pinned
 else if(a==='done')m.items[i].done=m.items[i].done?0:now()
 else{
 const text=val('memo');if(!text)return failForm('請輸入內容')
 clearTimeout(draftTimer);delete m.draft
 if(i<0)m.items.unshift({id:crypto.randomUUID(),text,at:now(),done:0})
 else m.items[i].text=text
 const changed=m.items[Math.max(0,i)]
 changed.general=$('#kind31').getAttribute('aria-pressed')==='true'
 for(const key of ['folder','tags','important'])delete changed[key]
 Object.assign(changed,meta5())
 }
 const ok=await submitChange(()=>persistNote5(m,i,a))
 if(ok){
 if(a==='storeNote'&&i<0){memoGroup=0;memoFilter='';memoLimit=50;folder5='';importantOnly5=false}
 modules.memos=m;close()
 if(a==='pin'){
  const pin=$('[data-act="pin:'+i+'"]')
  pin?.focus({preventScroll:true})
  revealSelection(pin?.closest('.memoRow'))
 }
 if(a==='done')offerUndo312(m.items[i],originalDone);if(a==='storeNote')notifyMemoSaved()}return}
 default:return displayAction(a,arg,i)
 }
}
let elapsed=0,running=0,laps=[],hidden=false
function watch(){const t=elapsed+(running?performance.now()-running:0);return [Math.floor(t/60000),Math.floor(t/1000)%60,Math.floor(t/10)%100].map(x=>String(x).padStart(2,'0')).join(':')}
let calendarDay=date(now()),clockSecond,tickTimer
function tick(){
 if(!db||document.hidden)return
 const current=now(),second=Math.floor(current/1000)
 if(second!==clockSecond){
  clockSecond=second
  const today=date(current)
  if(calendarDay!==today&&!dlg.open&&!$('#inventoryPanel')&&!$('.swipe-frame')&&!document.activeElement?.matches('textarea,input')){
   calendarDay=today
   if(observed&&now()-observed.at>=day)paintWeather(null)
   render()
  }
  if(sub==='display'&&(hidden||!showWatch31))updateDial(current)
  if(sub==='weather'||(!sub&&page===0||sub==='display')&&second%60===0)fetchWarnings()
  if(!page&&!sub&&$('.hi5 b'))$('.hi5 b').innerHTML=hello5()
 }
 const sw=$('#watch');if(sw&&running)sw.textContent=watch()
}
document.addEventListener('visibilitychange',()=>{
 clearTimeout(tickTimer)
 clearInterval(weatherTimer)
 if(document.hidden||!db)return
 if(initialized&&!guestMode())weatherTimer=setInterval(weather,600000)
 clockSecond=undefined;tick();scheduleClock()
 if(!guestMode()&&(sub==='display'||sub==='weather'||!sub&&!page))fetchWarnings()
 if(!guestMode()&&(!observed||now()-observed.at>600000))weather()
})

async function displayAction(a,arg,i){
 switch(a){
 case 'hubLoans':return hubLoans()
 case 'hubBoxes':layer='hubBoxes';return sheet('保管箱結餘',db.boxes.map((b,i)=>line(boxIcon(i)+name(i),money(sum(b.q)),'boxView:'+i)).join('')+line('全部現金',money(total())),btn('finish','返回展示','secondary')+btn('page:1','現金管理','primary'))
 case 'watchToggle':showWatch31=!showWatch31;break
 case 'watch':if(running){elapsed+=performance.now()-running;running=0}else running=performance.now();break
 case 'reset':elapsed=running=0;laps=[];break
 case 'lap':laps.push(watch());break
 case 'mask':if(hidden)return leaveMask(false);hidden=true;updatePrivacy();break
 case 'full':try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{if($('#wakeMsg'))$('#wakeMsg').textContent='目前無法使用全螢幕。'}return
 case 'exit':return backPage()
 case 'refresh':return Promise.all([weather(),fetchWarnings(true)])
 }
 render()
}
// Only the foreground clock needs second ticks. Wake weather on minute boundaries.
function scheduleClock(){
 clearTimeout(tickTimer)
 if(!db||document.hidden)return
 const active=sub==='display',watching=active&&showWatch31&&!hidden&&running
 const midnight=day-((now()+28800000)%day)
 const ordinary=calendarDay===date(now())||$('#inventoryPanel')?midnight+20:2500
 const delay=watching?40:active?Math.max(30,1000-now()%1000):
  (sub==='weather'||!page&&!sub)?Math.min(ordinary,60000-now()%60000+20):ordinary
 tickTimer=setTimeout(()=>{tick();scheduleClock()},delay)
}
document.addEventListener('session-locked',()=>{
 clearTimeout(tickTimer);clearInterval(weatherTimer)
 elapsed=running=0;laps=[];showWatch31=false;initialized=false
})
let weatherTimer
function put(key,data=modules[key]){return writeModule(key,data)}
function cashBody(){
 const ops='<div class="ops actionLine">'+cashOps.map((o,i)=>'<button data-act="'+(tab===0&&i<2?'quickCash:':'op:')+i+'" style="--tone:'+tones[i]+'"><i>'+(i===3?mark31('swap'):I(opIcons[i]))+'</i>'+o+'</button>').join('')+'</div>'
 function overview(){
  const all=total(),parts=units.map(()=>0)
  for(const b of db.boxes)b.q.forEach((v,i)=>{parts[groupOf(i)]+=v*hkd[i]})
  const audit=db.log.findIndex(e=>e.op===2)
  const resume=db.draft?btn('resume','繼續'+cashOps[db.draft.op]+'草稿 · '+name(db.draft.src)+I('chevron-right'),'line link'):''
  return `${cashHeader32(all)}${ops}${resume}
  <h2>我的保管箱${btn('new',I('plus')+'新增','link')}</h2>
  <div class="vaultList">${db.boxes.map((_,i)=>goal(i)).join('')}</div>
  ${goal(-1)}</section><section>
  <h2>最近紀錄${btn('tab:2','全部紀錄'+I('chevron-right'),'link')}</h2>
  ${cashHistory(3)||'<p class="emptyLabel">暫無紀錄</p>'}
  ${quickCash32()}
  <h2>貨幣分布${btn('tab:1','查看庫存'+I('chevron-right'),'link')}</h2>
  <div class="track">${parts.map((v,i)=>'<i style="background:'+palettes[i]+';width:'+(all?100*v/all:0)+'%"></i>').join('')}</div>
  <div class="divide">${parts.map((v,i)=>'<span>'+dot(i)+units[i]+' '+(v&&100*v/all<0.1?'低於 0.1':(all?100*v/all:0).toFixed(1))+'%</span>').join('')}</div>
  ${line('上次盤點',audit>=0?time(db.log[audit].at):'未盤點',audit>=0?'detail:'+audit:'')}`
 }
 function stock(){
  const box=db.boxes[stockBox]
  return '<h2>選擇保管箱</h2>'+choose31(stockBox,'box')+ops+'</section><section><h2>'+name(stockBox)+btn('boxView:'+stockBox,'明細','link')+'</h2>'+loanValue(sum(box.q))+quantityShare(stockBox)+buttons(units,cat,'cat')+'<div class="denoms">'+box.q.map((v,i)=>groupOf(i)===cat?'<div class="line"><i class="unit">'+currencyIcon(i)+'</i><span>'+labelOf(i)+'<small>'+v+(i<6?' 張':' 枚')+'</small></span><b>'+money(v*hkd[i])+'</b></div>':'').join('')+'</div>'
 }
 const history=()=>'<h2>交易紀錄</h2>'+filterControls()+'</section><section>'+(cashHistory()||'<p class="emptyLabel">所選條件沒有交易</p>')
 const body=[overview,stock,history,cashSummary][tab]()
 return '<div class="cashSub">'+buttons(['總覽','庫存','紀錄','分析'],tab,'tab')+'</div><div class="columns cash32 tab'+tab+'"><section>'+body+'</section></div>'
}
function boundaryWeek(){const p=period;period=0;const t=boundary();period=p;return t}
function sheet(title,body,foot='',wide=false){
 clearUndo312()
 if(!dlg.open)returnControl=lastControl||document.activeElement?.dataset.act
 dlg.setAttribute('aria-labelledby','sheetTitle')
 dlg.style.setProperty('--tone',d&&['edit','review','done','keypad','smart'].includes(layer)?tones[d.op]:'var(--t)')
 dlg.className=wide?'wide':''
 dlg.innerHTML='<header><h1 id="sheetTitle">'+title+'</h1><button aria-label="關閉" data-act="close">'+I('x')+'</button></header><div class="content">'+body+'</div>'+(foot?'<footer>'+foot+'</footer>':'')
 const stepChanged=dlg.open && dlg.dataset.step!==layer
 dlg.dataset.step=layer
 preparePadFields(dlg)
 if(!dlg.open){dlg.showModal();syncHistory()}
 else if(stepChanged)dlg.querySelector('.content').classList.add('step-in')
 if(stepChanged&&['review','done','loan','loanreview','choice','recover','unsaved'].includes(layer)){
  const title=dlg.querySelector('h1')
  title.tabIndex=-1;title.focus({preventScroll:true})
 }
 if(layer==='note'){$('#memo').focus({preventScroll:true});$('#chars31').textContent=$('#memo').value.length+' / 4000'}
 if(layer==='amountEntry')$('#quickAmount').focus({preventScroll:true})
}
function close(){forgetRestore();comparison=null;net?.flushDrafts();stopInvite();dlg.close();layer='';render();restoreFocus()}
function begin(op,src,direct=false){
 if(op===3&&db.boxes.length<2){
  layer='secondBox'
  return sheet('需要兩個保管箱','請先新增另一個保管箱，再選擇要轉移的面額。',btn('close','取消','secondary')+btn('new','新增保管箱','primary'))
 }
 d={op,src,dst:src?0:1,q:zero(),cat:0,recordOnly:op===2}
 if(op===1||op===3)d.cat=groupOf(Math.max(0,db.boxes[src].q.findIndex(Boolean)))
 warning='';stack=[];edit()
}
const limited=()=>d.op===1||d.op===3
const delta=()=>d.q.map((q,i)=>d.op===2?q-db.boxes[d.src].q[i]:limited()?-q:q)
const amount=()=>d.op===0||d.op===1&&d.parts?cashBatch().reduce((v,e)=>v+Math.abs(sum(e.delta)),0):d.op===2?sum(delta()):sum(d.q)
function saveDraftModule(k){
 const value=k==='cash'?db:modules[k]
 if(net)return net.saveDraft(k,value)
 return put(k,value)
}
function draft(){db.draft=structuredClone(d);saveDraftModule('cash')}
function edit(){

 layer='edit'
 const b=db.boxes[d.src],audit=d.op===2
 const split=d.parts&&cashBatch().filter(e=>e.src!==d.src)
 const allocation=d.op===1&&split?.length?'<div class="alloc"><small>同批分箱 · 點選可修改</small>'+split.map(e=>line(name(e.src),money(Math.abs(sum(e.delta))),'src:'+e.src)).join('')+'</div>':''
 const source=line(['收入至','支出自','盤點','轉出自'][d.op]+' · '+name(d.src),money(sum(b.q)),'pick:0')
 const destination=d.op===3?line('轉入至 · '+name(d.dst),money(sum(db.boxes[d.dst].q)),'pick:1')+btn('swap51',mark31('swap')+' 對調保管箱','link'):''
 const tools=audit
  ? '<small>'+(d.adjusts?'調整原紀錄 · '+time(d.adjusts):'由零開始，未輸入的面額視為零。')+'</small>'+btn('audit51',d.recordOnly?'只記錄實數 · 不改庫存':'按實數更新庫存','audit51')
  : '<div class="flex">'+btn('fill51',I('coins')+' 自動配鈔','link')+(d.op===1?btn('smart','更多提取方案','link'):'')+'</div>'
 const picker='<section class="cash51">'+allocation+source+destination+tools+
  '<div class="flex">'+btn('cashDate',d.at?time(d.at):'香港時間 · 自動','link')+btn('undo','撤銷','link')+'</div>'+
  '<small id="status51" aria-live="polite"></small></section>'
 sheet(cashOps[d.op],picker+'<section>'+buttons(units,d.cat,'category')+'<div id="rows"></div></section>',
  '<div><small id="boxSubtotal"></small><small>'+(audit?'盤點差額':d.op===0?'整批合計':'合計')+'</small><b id="amount"></b></div>'+btn('review','核對'+cashOps[d.op],'primary'),true)
 if(audit)dlg.querySelector('.audit51').setAttribute('aria-pressed',String(!d.recordOnly))
 update()
}
function update(rows=$('#rows'),category=d.cat){
 const b=db.boxes[d.src],audit=d.op===2
 rows.classList.add('counts51')
 const preview=!rows.isConnected
 d.q.forEach((q,i)=>{
 if(groupOf(i)!==category)return
 let r=rows.querySelector('#r'+i)
 if(!r){
 r=document.createElement('div');r.id='r'+i;r.className='count'
 r.innerHTML=btn('plus:'+i,'<i>'+currencyIcon(i)+'</i><span>'+labelOf(i)+'<small></small></span>')+btn('minus:'+i,'−','step')+btn('qty:'+i,'','qty')+btn('plus:'+i,'＋','step')
 if(!audit)r.insertAdjacentHTML('beforeend',btn('lock51:'+i,'','lock51'))
 rows.append(r)
 r.querySelectorAll('button').forEach((x,j)=>x.setAttribute('aria-label',labelOf(i)+['加一','減一','輸入數量','增加'][j]))
 }
 r.querySelector('small').textContent=(audit?'帳面 ':limited()?'餘下 ':'庫存 ')+(limited()?b.q[i]-q:b.q[i])+(i<6?' 張':' 枚')+(audit&&q!==b.q[i]?'　差 '+(q-b.q[i]):'')
 r.querySelector('.qty').textContent=q
 r.children[0].disabled=q>=maxQty(i)
 r.children[1].disabled=q===0
 r.classList.toggle('selected51',q>0)
 if(!audit){
  const lock=r.children[4],on=!!d.locks?.[i]
  lock.setAttribute('aria-label',labelOf(i)+(on?'解除鎖定':'鎖定數量'))
  lock.setAttribute('aria-pressed',String(on))
  lock.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M7 10V7a5 5 0 0 1 10 0v'+(on?3:0)+'M12 14v3"/></svg>'
 }
 r.children[3].disabled=q>=maxQty(i)
 })
 if(!rows.children.length)rows.textContent='呢個分類未有庫存'
 if(preview)return
 $('#amount').textContent=money(amount())
 const gap=(d.goal51||0)-sum(d.q)
 $('#boxSubtotal').textContent=audit?'實數 '+money(sum(d.q)):d.goal51?(gap?(gap>0?'尚欠 ':'超出 ')+money(Math.abs(gap)):'金額吻合'):d.op===0?'本箱 '+money(sum(d.q)):''
 $('#status51').textContent=audit?'面額差異 '+delta().filter(Boolean).length+' 款':(d.goal51?'目標 '+money(d.goal51)+' · ':'')+'點面額加一，點數量修改'
 if(!audit&&d.goal51)$('#status51').innerHTML+=btn('free51','取消目標','link')

 if(d.op===0)dlg.querySelectorAll('.boxPicker31 button').forEach(el=>{
  const i=Number(el.dataset.act.split(':')[1])
  const n=sum(i===d.src?d.q:d.parts?.[i]||zero())
  let item=el.querySelector('.success')
  if(n&&!item){item=document.createElement('small');item.className='success';el.append(item)}
  if(item)item.textContent=n?'＋'+money(n):''
 })
 $('[data-act=review]').disabled=!audit&&(!amount()||!!d.goal51&&gap!==0)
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
 sheet(mode?(i===-2?'自動配鈔':'智能提取'):labelOf(i),'<small>'+(mode?(i===-2?'輸入本箱金額，保留已鎖定面額':'輸入需要提取嘅港幣金額'):'輸入數量 · 最多 '+maxQty(i))+'</small><div class="amount">0</div><div class="pad">'+[1,2,3,4,5,6,7,8,9,mode?'.':'清除',0,'⌫'].map(v=>btn('digit:'+v,v)).join('')+'</div><small id="err" class="error"></small>',btn('edit','返回','secondary')+btn('enter',mode?'計算配搭':'套用','primary'))
}
function solve(q,value,reverse=false){
 if(!Number.isSafeInteger(value)||value<0||value>sum(q))return null
 const order=hkd.map((_,i)=>i).filter(i=>q[i]>0)
 if(reverse)order.reverse()
 const memo=new Set(),out=zero()
 const gcd=(a,b)=>{while(b){const t=a%b;a=b;b=t}return a}
 const available=Array(order.length+1).fill(0),divisor=available.slice()
 for(let j=order.length-1;j>=0;j--){
  const i=order[j]
  available[j]=available[j+1]+q[i]*hkd[i]
  divisor[j]=gcd(divisor[j+1],hkd[i])
 }
 function fill(j,n){
  if(!n){for(let k=j;k<order.length;k++)out[order[k]]=0;return true}
  if(j===order.length||n>available[j]||n%divisor[j]||memo.has(j+':'+n))return false
  const i=order[j],unit=hkd[i],least=Math.max(0,Math.ceil((n-available[j+1])/unit))
  const next=divisor[j+1],step=next?next/gcd(next,unit):1
  let first=Math.min(q[i],Math.floor(n/unit))
  while(next&&first>=least&&(n-first*unit)%next)first--
  for(let m=first;m>=least;m-=step){
   out[i]=m
   if(fill(j+1,n-m*unit))return true
  }
  memo.add(j+':'+n);return false
 }
 return fill(0,value)?out:null
}
function description(q){return q.map((v,i)=>v?labelOf(i)+' × '+v:'').filter(Boolean).join('、')}
let proposals=[],sharedOffer=null
function fill51(value){
 const fixed=d.q.map((n,i)=>d.locks?.[i]?n:0)
 const available=hkd.map((_,i)=>d.locks?.[i]?0:maxQty(i))
 const left=value-sum(fixed)
 const result=left>=0&&minPieces(available,left)
 if(!result){$('#err').textContent=left<0?'已鎖定的金額高於目標':'無法剛好配足，請核對庫存或解除鎖定';return}
 stack.push(d.q.slice())
 d.q=result.map((n,i)=>n+fixed[i])
 d.goal51=value
 d.cat=groupOf(d.q.findIndex(Boolean))
 draft();edit()
}
function smart(v){
 layer='smart'
 const q=db.boxes[d.src].q
 proposals=[];sharedOffer=null
 function offer(p){if(p&&!proposals.some(x=>String(x)===String(p)))proposals.push(p)}
 offer(minPieces(q,v));const smallFirst=solve(q,v,true);offer(smallFirst)
 if(proposals[0])proposals[0].forEach((n,i)=>{if(n&&proposals.length<4){const copy=q.slice();copy[i]=n-1;offer(solve(copy,v))}})
 proposals.sort((a,b)=>a.reduce((s,n)=>s+n,0)-b.reduce((s,n)=>s+n,0))
 let content=proposals.map((p,j)=>btn('use:'+j,'<span>'+(j===0?'最少張枚':String(p)===String(smallFirst)?'細面額優先':'方案 '+(j+1))+' · '+p.reduce((s,n)=>s+n,0)+' 張／枚<small>'+description(p)+'</small></span>'+I('chevron-right'),'line')).join('')
 if(!content){
 let missing=v
 const near=q.map((count,i)=>{const n=Math.min(count,Math.floor(missing/hkd[i]));missing-=n*hkd[i];return n})
 const supplement=minPieces(hkd.map((c,i)=>i===6?0:Math.floor(missing/c)),missing)
 const hint=sum(q)<v?'本箱餘額不足，尚差 '+money(v-sum(q)):'本箱未能剛好湊足。例如提取 '+money(sum(near))+'，仍差 '+money(missing)+'，可補 '+description(supplement)+'。'
 content='<div class="info">'+hint+'</div>'
 for(const [i,b] of db.boxes.entries()){
 if(i===d.src)continue
 const p=minPieces(q.map((n,j)=>n+b.q[j]),v)
 if(p){const a=p.map((n,j)=>Math.min(n,q[j])),other=p.map((n,j)=>n-a[j])
 sharedOffer={src:d.src,other:i,a,second:other}
 content='<div class="info">'+name(d.src)+'未能剛好湊足。按以下配搭，仲差 '+money(sum(other))+'，可以由'+name(i)+'補上。</div>'
 content+='<h3>'+(sum(a)?'兩箱提取方案':'另一箱可提取')+'</h3>'+(sum(a)?line(name(d.src),money(sum(a)))+'<small>'+description(a)+'</small>':'')+line(name(i),money(sum(other)))+'<small>'+description(other)+'</small>'+btn('useShared',sum(a)?'採用兩箱方案':'改用'+name(i),'primary syncAction')+'<small>採用後仍需核對，未確認前不會扣減。</small>';break}
 }
 }
 sheet('智能提取','<div class="amount">'+money(v)+'</div>'+content,btn('edit','手動選擇','secondary')+btn('smart','重新輸入',sharedOffer?'secondary':'primary'))
}
function detail(e){
 if(e.op===2&&Array.isArray(e.counted)){
  const diff=sum(e.counted)-sum(e.before)
  return '<small>'+time(e.at)+'</small>'+line(name(e.src),'只記錄 · 庫存不變')+line('帳面',money(sum(e.before)))+line('實數',money(sum(e.counted)))+line(diff<0?'短少':diff?'多出':'金額吻合',money(Math.abs(diff)))+
   e.counted.map((v,i)=>line(labelOf(i),e.before[i]+' → '+v+(v!==e.before[i]?'（'+(v>e.before[i]?'+':'')+(v-e.before[i])+'）':''))).join('')
 }

 return (e.adjusts?'<p class="info">調整原紀錄　'+time(e.adjusts)+'</p>':'')+'<small>'+time(e.at)+'</small>'+line(name(e.src),money(sum(e.before))+' → '+money(sum(e.after)))+(e.op===3?line(name(e.dst),money(sum(e.destBefore))+' → '+money(sum(e.destAfter)))+'<p class="info">轉移不改變全部現金總額。</p>':'')+'<h3>'+(e.op===2?'帳面 → 實點':'面額明細')+'</h3>'+e.delta.map((v,i)=>!v?'':line(labelOf(i),e.op===2?e.before[i]+' → '+e.after[i]+'（'+(v>0?'+':'')+v+'）':Math.abs(v)+(i<6?' 張':' 枚'))).join('')+(e.delta.every(v=>!v)?'所有面額相符':'')
}
function cashEvent(){
 const before=db.boxes[d.src].q.slice(),diff=delta()
 const e={adjusts:d.adjusts,op:d.op,src:d.src,delta:diff,before,after:before.map((n,i)=>n+diff[i]),at:d.reviewTime}
 if(d.op===2&&d.recordOnly){e.counted=d.q.slice();e.delta=zero();e.after=before.slice()}
 if(d.op===3){e.dst=d.dst;e.destBefore=db.boxes[d.dst].q.slice();e.destAfter=e.destBefore.map((n,i)=>n-diff[i])}
 return e
}
function review(direct=false){
 layer='review'
 d.reviewTime=d.at||now()
 const list=entriesForReview(),problem=checkCashTime(list)
 if(problem)return sheet('請核對時間',problem,btn('edit','返回修改','primary'))
 sheet('核對'+cashOps[d.op],(d.op===2&&!d.recordOnly?'<p class="info">確認後將按實數更新庫存，未輸入的面額會歸零。</p>':'')+'<div class="center"><h2 style="display:block">'+list.map(e=>name(e.src)).join('、')+(d.op===3?' → '+name(d.dst):'')+'</h2><div class="amount">'+money(amount())+'</div></div>'+list.map(detail).join('')+(direct?btn('reviseAmount','更改金額','link'):'')+(Math.abs(amount())>=(db.limit||50000)?'<p class="info">已達大額門檻，請再核對箱名及金額。</p>':''),btn('edit',direct?'修改面額':'返回修改','secondary')+btn('commit',d.op===2?(d.recordOnly?'只儲存盤點':'確認更新庫存'):'確認'+cashOps[d.op],'primary'))
}
// A pending write must not change visible balances or leave the editor writable.
// The adapter returns true for either a confirmed save or a staged change.
function pendingUI(){
 const scope=dlg.open?dlg:main
 const action=dlg.open?dlg.querySelector('footer .primary'):main.querySelector('[data-act="limit"]')
 const controls=[...scope.querySelectorAll('button:enabled, input:enabled, textarea:enabled')]
 const label=action?.textContent
 const focused=document.activeElement
 scope.setAttribute('aria-busy','true')
 controls.forEach(el=>el.disabled=true)
 if(action){
  action.textContent='儲存中…'
  action.classList.add('submitting')
 }
 const status=document.createElement('small')
 status.className='submitStatus'
 status.setAttribute('role','status')
 status.textContent='正在儲存，請稍候。'
 scope.append(status)
 return ()=>{
  status.remove()
  scope.removeAttribute('aria-busy')
  controls.forEach(el=>el.disabled=false)
  if(action){action.textContent=label;action.classList.remove('submitting')}
  if(focused?.isConnected&&db&&focused!==document.body)focused.focus({preventScroll:true})
 }
}
async function submitChange(save,errorText){
 if(!db||busy)return false
 busy=true
 const scope=dlg.open?dlg:main
 const feedback=scope.querySelector('#formErr,#err')
 if(feedback)feedback.textContent=''
 const reset=pendingUI()
 let ok=false,problem
 try{ok=await save()}catch(error){problem=error}
 finally{reset();busy=false}
 if(!db)return false
 if(ok)return true
 const err=scope.querySelector('#formErr,#err')||document.createElement('small')
 if(!err.isConnected){err.id='formErr';(scope.querySelector('.content')||scope).append(err)}
 err.className='error';err.setAttribute('role','alert')
 err.textContent=errorText?.(problem)||'未能儲存。請保留此頁，核對連線及儲存空間後再試。'
 err.scrollIntoView({block:'nearest'})
 return false
}
async function commit(){
 if(layer!=='review'||busy)return
 const list=entriesForReview(),value=amount()
 if(!list.length||checkCashTime(list))return edit()
 const e=list[0]
 if(list.some(x=>!db.boxes[x.src]||x.after.some(n=>!Number.isSafeInteger(n)||n<0)||x.src===x.dst||x.op===3&&(!db.boxes[x.dst]||x.destAfter.some(n=>n<0)))){
  layer='editError';return sheet('庫存不足','請核對保管箱及各面額數量。',btn('edit','返回修改','primary'))
 }
 const next=structuredClone(db)
 for(const entry of list){entry.id=crypto.randomUUID();next.boxes[entry.src].q=entry.after.slice()}
 if(e.op===3)next.boxes[e.dst].q=e.destAfter.slice()
 next.log.unshift(...list);next.last=d.src;next.draft=null
 const ok=await submitChange(()=>write(next))
 if(!ok)return
 db=next;handBox=d.src
 render()
 layer='done'
 sheet(pendingChanges().includes('cash')?'等待核對':cashOps[e.op]+'完成','<div class="center"><i class="badge">'+(pendingChanges().includes('cash')?'…':'✓')+'</i><strong class="big">'+money(value)+'</strong><small>'+(pendingChanges().includes('cash')?'仍未提交，請保留頁面並連線核對。':(net?(net.lab?'已儲存至測試帳簿':'已儲存至私人帳簿'):'已儲存至本機試用帳簿'))+'</small></div>'+list.map(item=>line(name(item.src),money(sum(item.after)))).join('')+(e.op===3?line(name(e.dst),money(sum(e.destAfter))):'')+line('全部現金',money(total())),btn('again','再記一筆','secondary')+btn('finish','完成','primary'))
}
const ranges=[30,90,99999]
function estimate(i,range){
 const b=db.boxes[i],v=b?sum(b.q):total(),g=b?b.goal:db.goal,progress=g?100*v/g:0
 const start=Math.max(now()-range*day,b?.created||db.created),base=at(start,i),gain=v-base
 const duration=(g-v)*(now()-start)/gain
 const eta=!g?'未設目標':v>=g?'已達標':now()-start<day?'資料不足':gain>0&&duration<day*36500?date(now()+duration):'暫時未能估算'
 return '<div class="estimate">'+line('預計達標',eta)+'<small>按期間結餘變化估算 · 起點 '+money(base)+'</small></div>'
}
function goalForm(i){
 layer='goal';goalBox=i
 const saved=Number(fieldDraft()?.range);if(ranges.includes(saved))range=saved
 const b=db.boxes[i],v=b?sum(b.q):total(),g=b?b.goal:db.goal,progress=g?100*v/g:0
 sheet(b?name(i):'總儲蓄目標','<small>現有 '+money(v)+'　·　'+progress.toFixed(1)+'%</small>'+track(progress)+buttons(['30 日','90 日','全部'],range===30?0:range===90?1:2,'range')+estimate(i,range)+ (b?'<h3>名稱</h3><input aria-label="保管箱名稱" id="boxname" maxlength="18" value="'+name(i)+'">'+colorsUI(b.color)+iconForm(b,i):'')+'<h3>目標金額（HK$）</h3><input aria-label="目標金額（港幣）" id="goal" inputmode="decimal" value="'+g/100+'"><small class="error" id="err"></small>'+goalHistory(i,g),btn('saveGoal','儲存設定','primary'))
 setSavedFields()
}
function colorsUI(c){
 return '<div class="flex">'+palettes.map((p,i)=>'<button class="colorChoice" data-act="color:'+i+'" aria-label="'+['松綠','海藍','紫色','橙色','玫紅'][i]+'" aria-pressed="'+(i===c)+'"><i style="background:'+p+';width:26px;height:26px;border-radius:50%;color:white">'+(i===c?'✓':'')+'</i></button>').join('')+'</div>'
}
function dismiss(){if(busy)return
 if(layer==='itemDecision')return inventoryView.answer(false)
 if(activePad)return finishPad()
 if(promptFields())return
 if(layer==='fieldExit')return resumeFields(false)
 if(['plan','split'].includes(layer)&&L()[layer+'Draft']){
 const kind=layer;layer='groupExit'
 return sheet('保留未完成內容？','<p>已選朋友同金額未入帳。下次打開會自動恢復。</p>'+btn('continueGroup:'+kind,'繼續輸入','link'),btn('forgetGroup:'+kind,'放棄草稿','secondary')+btn('finish','保留草稿','primary'))
 }
 if(layer==='loanFriends')return loanForm(form.type)
 if(layer==='loanreview')return reviseProposal()
 if((layer==='loan'&&L().draft)||(layer==='note'&&modules.memos.draft)){
 const key=layer==='loan'?'loans':'memos'
 layer='unsaved'
 return sheet('保留未儲存內容？',btn('continueEdit:'+key,'繼續輸入','link')+'<small>'+(net?'已連線時，保留的草稿可以在已授權裝置接續。':'草稿保留於此瀏覽器。')+'</small>',btn('forget:'+key,'放棄','secondary')+btn('retain:'+key,'保留草稿','primary'))
 }
 if(layer==='loanDate'&&datingCash){datingCash=false;return edit()}
 if(layer==='loanDate')return loanForm(form.type)
 if(layer==='review'&&dlg.querySelector('[data-act=reviseAmount]'))return reviseAmount()
 if(['keypad','smart','pick','review','abandon','replan','editError'].includes(layer))return edit()
 if(layer==='edit'&&db.draft){
 layer='abandon';sheet('保留今次點算？','<p class="info">草稿未入帳，可稍後繼續。</p>'+btn('edit','繼續輸入','link'),btn('discard','放棄草稿','secondary')+btn('keep','保留草稿','primary'));return
 }
 close()
}
function start(i,direct=false){
 let src=sub==='boxView'?box31:page===1&&!sub&&tab===1?stockBox:(handBox??db.last)
 if(direct&&i===1){
  const valid=db.boxes.map((b,j)=>sum(b.q)>0?j:-1).filter(j=>j>=0)
  if(valid.length===1)src=valid[0]
 }
 begin(i,src,direct)
}
let nextOp=0,nextBill=null,nextDirect=false
function switchView(selector,change){
 const old=$(selector)
 if(!old)return change()
 const pos=old.getBoundingClientRect().left
 const focus=old.parentElement.contains(document.activeElement)
 const scroll=dlg.open?dlg.querySelector('.content').scrollTop:0
 change()
 const target=$(selector)
 if(!target)return
 if(dlg.open)dlg.querySelector('.content').scrollTop=scroll
 if(focus)target.focus({preventScroll:true})
 if(reduced.matches||pref().still)return
 const distance=pos-target.getBoundingClientRect().left
 if(!distance)return
 target.style.setProperty('--travel',distance+'px')
 target.parentElement.parentElement.style.setProperty('--shift',-Math.sign(distance)*20+'px')
 target.classList.add('slide-choice')
}
function act(command){if(busy||!db)return
 const [a,arg]=command.split(':'),i=+arg
 if(dlg.open&&['digit','key','preset','fullDebt','color','periodStep','unpick','friend','newFriend','allocate'].includes(a))resetError()
 if(maskedDisplay()&&!['mask','full','exit','back','refresh'].includes(a))return
 if(guestMode()&&!(a==='open'&&arg==='sync')&& !['memoGroup','important5','moreMemos','undo312','pending','sync','diff','local','remote','dropMemo','discardMemo','back','note','done','pin','kind31','allnotes','resumeNote','restartNote','storeNote','close','finish','forget','retain','continueEdit'].includes(a))return
 if(localActions5.has(a))return personalAction5(a,arg,i)
 switch(a){
 default:return more(a,arg,i)
 case 'nextCashRows':cashRowsShown+=40;return render()
 case 'boxLog':cashRowsShown=40;return openPage('boxLog')
 case 'logOp':cashRowsShown=40;logFilters312().op=i-1;return render()
 case 'logRange':cashRowsShown=40;logFilters312().range=i;return render()
 case 'trend32':if(i===trendPeriod32)return;trendPeriod32=i;$('.trend32').outerHTML=trend32();homeSize();$('[data-act="trend32:'+i+'"]')?.focus({preventScroll:true});return
 case 'select32':if(!db.boxes[i])return;handBox=i;stockBox=i;render();$('#cashSource')?.focus({preventScroll:true});return
 case 'refresh312':return refresh31()
 case 'undo312':return undoMemo312()
 case 'filterOp':cashRowsShown=40;ledgerOp=i-1;return render()
 case 'filterBox':cashRowsShown=40;ledgerBox=i;return render()
 case 'filterTime':cashRowsShown=40;ledgerPeriod=i;return render()
 case 'cashDate':datingCash=true;form={at:d.at};return loanDate()
 case 'pad':return padKey(arg)
 case 'inventory':tab=1;stockBox=handBox??db.last;return go(1,true)
 case 'financeCash':tab=0;return go(1,true)
 case 'financeLoans':loanTab=1;peopleQuery='';peopleFilter=1;return go(2,true)
 case 'maskHome':return toggleHomeMask()
 case 'toggleToday':return toggleToday()
 case 'moreActivity':return expandActivities()
 case 'trendOverview':layer='trendOverview';sheet('現金走勢',trend32());return homeSize()
 case 'approveItem':if(layer==='itemDecision')inventoryView.answer(true);return
 case 'newItem':return inventoryView.startNew()
 case 'itemHistory':return inventoryView.history()
 case 'amountPreset':resetError();$('#quickAmount').value=arg;$('#quickAmount').focus();return
 case 'reviseAmount':return reviseAmount()
 case 'checkAmount':return checkQuickAmount()
 case 'bill':if(db.draft){act('op:0');nextBill=i;return}start(0);return change(i,1)

 case 'tab':{
 const direction=Math.sign(i-tab)
 if(!direction)return;cashRowsShown=40;switchView(".cashSub .on",()=>{tab=i;render()});scrollTo(0,0)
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
 case 'firstRecord':case 'quick':return quick()
 case 'fast':return act((i<2?'quickCash:':'op:')+i)
 case 'update31':return checkVersion31()
 case 'settings':return openPage('settings')
 case 'open':return openPage(arg)
 case 'back':return backPage()
 case 'limit':case 'saveGoal':{
 const raw=$(a==='limit'?'#limit':'#goal').value.trim(),v=Math.round(+raw*100)
 if(!/^\d{1,9}(\.\d{1,2})?$/.test(raw)||(!v&&a==='limit')){$('#err').textContent='請輸入有效金額';return}
 const next=structuredClone(db)
 if(a==='limit')next.limit=v
 else if(goalBox<0)next.goal=v
 else{
 const title=$('#boxname').value.trim()
 if(!title||db.boxes.some((b,j)=>j!==goalBox&&b.name===title)){$('#err').textContent='請輸入未使用嘅名稱';return}
 next.boxes[goalBox]={...db.boxes[goalBox],name:title,goal:v,symbol:Number($('#symbol').value),color:[...dlg.querySelectorAll('[data-act^="color"]')].findIndex(x=>x.textContent==='✓'),q:db.boxes[goalBox]?.q||zero(),created:db.boxes[goalBox]?.created||(goalBox>=db.boxes.length?now():db.created)}
 }
 if(a==='saveGoal'&&next.inputDrafts)delete next.inputDrafts[draftKey()]
 return submitChange(()=>write(next)).then(ok=>{if(ok){db=next;close()}})}
 case 'boxUnit':unit31=i;return render()
 case 'boxSpan':span31=i;return render()
 case 'symbol':$('#symbol').value=i;syncSymbol();return recordFields()
 case 'feeMonth':if(layer!=='subscription'||!validMonth(arg))return;monthOffset=monthNumber(arg)-monthNumber(monthKey());return subscription(editingPlan)
 case 'goal':return goalForm(i)
 case 'range':{
 if(range===ranges[i])return
 const bar=dlg.querySelector('.tabs'),old=bar.querySelector('.on'),target=bar.children[i]
 range=ranges[i]
 old.classList.remove('on','slide-choice');old.setAttribute('aria-pressed','false')
 target.style.setProperty('--travel',(old.offsetLeft-target.offsetLeft)+'px')
 target.classList.add('on','slide-choice');target.setAttribute('aria-pressed','true')
 dlg.querySelector('.estimate').outerHTML=estimate(goalBox,range)
 if(fieldDraft())recordFields()
 return}
 case 'new':goalBox=db.boxes.length;layer='new';sheet('新增保管箱','<h3>名稱</h3><input aria-label="保管箱名稱" id="boxname" maxlength="18" placeholder="例如：儲蓄箱">'+colorsUI(0)+iconForm(null,goalBox)+'<h3>目標金額（HK$）</h3><input aria-label="目標金額（港幣）" id="goal" inputmode="decimal" value="0"><small class="error" id="err"></small>',btn('saveGoal','新增','primary'));return setSavedFields()
 case 'color':paintColor(i);return recordFields()
 case 'quickCash':case 'op':nextDirect=a==='quickCash';nextBill=null;if(db.draft){nextOp=i;layer='choice';return sheet('已有點算草稿','<p class="info">'+name(db.draft.src)+' · '+cashOps[db.draft.op]+'</p>',btn('replace','放棄並新開','secondary')+btn('resume','繼續草稿','primary'))}return start(i,nextDirect)
 case 'replace':db.draft=null;save();start(nextOp,nextDirect);if(nextBill!==null){change(nextBill,1);nextBill=null}return
 case 'resume':d=structuredClone(db.draft);stack=[];return edit()
 case 'audit51':d.recordOnly=!d.recordOnly;draft();return edit()
 case 'swap51':
  if(d.q.some(Boolean)||d.locks?.some(Boolean)){
   layer='pick';return sheet('對調保管箱？','對調後會清除已選面額及鎖定。',btn('edit','返回','secondary')+btn('swapConfirm51','對調','primary'))
  }
  return act('swapConfirm51')
 case 'swapConfirm51':{
  const {src,dst,at}=d
  d={op:3,src:dst,dst:src,q:zero(),cat:0}
  if(at)d.at=at
  stack=[];draft();return edit()
 }
 case 'lock51':d.locks??=zero();d.locks[i]=Number(!d.locks[i]);draft();return update()
 case 'free51':delete d.goal51;draft();return update()
 case 'fill51':return keypad(-2)
 case 'category':if(d.cat===i)return;return switchView('dialog .tabs .on',()=>{d.cat=i;if(db.draft)draft();edit()})
 case 'pick':layer='pick';return sheet(i?'轉入保管箱':'選擇保管箱',choose31(i?d.dst:d.src,i?'dest':'src',i?d.src:-1))
 case 'dest':if(!db.boxes[i]||i===d.src)return;if(i===d.dst)return edit();d.dst=i;if(db.draft||amount())draft();return edit()
 case 'src':if(!db.boxes[i])return;if(i===d.src)return layer==='edit'?undefined:edit();if(d.op===0||d.op===1&&d.parts){delete d.locks;delete d.goal51;switchCashBox(i);if(d.op===1){d.cat=groupOf(Math.max(0,db.boxes[i].q.findIndex(Boolean)));draft();edit()}return}
 if(db.draft){layer='pick';return sheet('切換保管箱？','<p class="info">原箱「'+name(d.src)+'」 · '+money(amount())+'<br>切換至「'+name(i)+'」將清除上述未入帳數量。</p>',btn('edit','返回','secondary')+btn('switch:'+i,'清除並切換','primary'))}
 return begin(d.op,i)
 case 'switch':db.draft=null;save();return begin(d.op,i)
 case 'plus':return change(i,d.q[i]+1)
 case 'minus':return change(i,d.q[i]-1)
 case 'undo':if(stack.length){delete d.goal51;d.q=stack.pop();draft();update()}return
 case 'qty':return keypad(i)
 case 'smart':if(d.locks?.some(Boolean))return keypad(-2);if(d.parts&&cashBatch().some(e=>e.src!==d.src)){
  layer='replan';return sheet('重新計算提取方案？','重新計算會取代已選嘅分箱數量。',btn('edit','保留方案','secondary')+btn('freshSmart','重新計算','primary'))
 }
 return keypad(-1)
 case 'freshSmart':delete d.goal51;delete d.parts;d.q=zero();stack=[];draft();return keypad(-1)
 case 'digit':{
 if(arg==='⌫')digit=digit.slice(0,-1)
 else if(arg==='清除')digit=target>=0?'0':''
 else if((target<0?/^\d{0,8}(\.\d{0,2})?$/:/^\d{0,4}$/).test(digit+arg))digit+=arg
 $('.amount').textContent=digit||'0';return}
 case 'enter':if(!digit||!Number.isFinite(+digit)||(target<0?+digit<=0||Math.round(+digit*100)%10:+digit>maxQty(target))){$('#err').textContent='請檢查數量或金額，港幣最小單位為一毫';return}
 if(target===-2)return fill51(Math.round(+digit*100))
 if(target<0)return smart(Math.round(+digit*100))
 edit();return change(target,+digit)
 case 'useShared':{
 delete d.goal51
 const offer=sharedOffer
 if(!offer||layer!=='smart'||d.src!==offer.src)return
 d.parts={[offer.src]:offer.a,[offer.other]:offer.second}
 if(!sum(offer.a))d.src=offer.other
 d.q=d.parts[d.src].slice();d.cat=groupOf(d.q.findIndex(Boolean));stack=[];sharedOffer=null;draft();return edit()
 }
 case 'use':delete d.goal51;stack.push(d.q.slice());d.q=proposals[i].slice();d.cat=groupOf(d.q.findIndex(Boolean));draft();return edit()
 case 'review':return review()
 case 'commit':return commit()
 case 'adjust':{
 const entry=db.log[i]
 if(db.draft)return sheet('已有點算草稿','請先完成或放棄現有草稿。',btn('resume','繼續草稿','primary'))
 begin(2,entry.src);d.adjusts=entry.at;d.recordOnly=false;d.q=db.boxes[d.src].q.slice()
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
 if(sub==='boxView'&& !dlg.open &&target.closest('.denoms,.boxDetail section:first-child .tabs'))return ['boxUnit',unit31,3,$('.denoms'),$('.columns .tabs')]
 if(target.closest('.trend32 .tabs,.boxPicker31,.memoRow,.plotArea,.loanFilters,.loanWindow'))return
 const tabs=target.closest('.tabs')
 if(dlg.open){
  if(layer==='goal'&&target.closest('.tabs,.estimate'))return ['range',ranges.indexOf(range),3,$('.estimate'),$('dialog .tabs')]
  if(layer!=='edit'||!target.closest('#rows,.tabs'))return
  if(target.closest('.step,.qty'))return
  return ['category',d.cat,3,$('#rows'),$('dialog .tabs')]
 }
 if(!main.querySelector('nav')||target.closest('.picks,select,input,textarea'))return
 if(page===2&&tabs?.matches('.loanTabs'))return ['loantab',loanTab,4,$('.columns'),tabs]
 if(page===1&&target.closest('.cashSub'))return ['tab',tab,4,$('.columns'),$('.cashSub .tabs')]
 if(page===1&&tab===1&&(tabs||target.closest('.denoms')))return ['cat',cat,3,$('.denoms'),$('.columns .tabs')]
 if(page===1&&tab===3&&tabs)return ['period',period,3,$('.columns'),$('.columns .tabs')]
 return ['page',dockPages().indexOf(page),4,$('.screen'),$('nav')]
}
// Build just the neighbouring view off-screen without touching a draft or saving.
function neighbor(g,index){
 if(g.kind==='boxUnit'){const old=unit31,tmp=document.createElement('div');try{unit31=index;tmp.innerHTML=vaultPage();return tmp.querySelector('.denoms')}finally{unit31=old}}
 if(g.kind==='range'){const tmp=document.createElement('div');tmp.innerHTML=estimate(goalBox,ranges[index]);return tmp.firstChild}
 if(g.kind==='category'){
  const rows=document.createElement('div')
  update(rows,index)
  return rows
 }
 const holder=document.createElement('div'),old=[tab,cat,period,page,loanTab]
 try{
  if(g.kind==='page')page=dockPages()[index]
  else if(g.kind==='loantab')loanTab=index
  else if(g.kind==='tab')tab=index
  else if(g.kind==='cat')cat=index
  else period=index
  render(holder)
  return holder.querySelector(g.kind==='page'?'.screen':['cat','boxUnit'].includes(g.kind)?'.denoms':'.columns')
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
 queueMicrotask(()=>document.dispatchEvent(new Event('transition-ready')))
 const go=commit&&g.next!==g.index&&g.view.isConnected
 const offset=g.dx+(go?g.dir*g.width:0)
 const travel=-offset/g.width*g.pitch*(g.kind==='page'&&g.index+g.next===3?2:1)
 g.indicator.classList.remove('dragging')
 g.indicator.style.removeProperty('--drag')
 g.view.style.translate=''
 g.frame.replaceWith(g.view)
 if(!g.view.isConnected)return
 if(go)act(g.kind+':'+(g.kind==='page'?dockPages()[g.next]:g.next))
 if(reduced.matches)return
 const view=go?$(g.kind==='range'?'.estimate':g.kind==='page'?'.screen':['cat','boxUnit'].includes(g.kind)?'.denoms':g.kind==='category'?'#rows':'.columns'):g.view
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
 if(g){pressed=true;settleSheet(g);finish(g,false)}
}
document.addEventListener('pointerdown',e=>{
 if(point)cancelDrag()
 if(e.target.closest('.sort')&&!e.target.closest('button'))return
 if(!e.isPrimary||e.button!==0||busy||!db||e.target.closest('input,.entry,.plotArea'))return
 pressed=false
 const b=e.target.closest('[data-act]')
 point={id:e.pointerId,x:e.clientX,y:e.clientY,b,start:e.timeStamp,route:gesture(e.target),grip:dlg.open&&e.target.closest('dialog header,dialog')&&!b&&e.clientY>=dlg.getBoundingClientRect().top&&e.clientY<=dlg.getBoundingClientRect().top+65}
 if(b&&!sub&&!dlg.open&&b.closest('.minor,.actions,.ops')&&$('nav .add'))timer=setTimeout(()=>{pressed=true;quick()},520)
 if(b?.closest(':is(.homeActions,.suggested5) [data-sid]'))timer=setTimeout(()=>shortHold5(b),510)
 if(b?.dataset.act==='exit')timer=setTimeout(()=>{pressed=true;act('exit')},600)
 if(!b&&!page&&!sub&&!dlg.open)timer=setTimeout(()=>{pressed=true;openPage('layout')},600)
 if(b?.dataset.act.startsWith('plus:'))timer=setTimeout(()=>{pressed=true;act(b.dataset.act);repeat=setInterval(()=>act(b.dataset.act),160)},460)
})
document.addEventListener('pointermove',e=>{
 const g=point
 if(!g||g.id!==e.pointerId||g.vertical||pressed&&!g.frame)return
 const x=e.clientX-g.x,y=e.clientY-g.y
 if(g.grip&&(g.dragSheet||y>7&&Math.abs(y)>Math.abs(x))){
  stop()
  g.dragSheet=Math.min(160,Math.max(0,y)*.78)
  if(!reduced.matches)dlg.style.translate='0 '+g.dragSheet+'px'
  return
 }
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
 if(g.grip&&y>85){pressed=true;dlg.style.translate='';dismiss()}
 else if(g.dragSheet){pressed=true;settleSheet(g)}
 else if(Math.abs(x)>50&&Math.abs(y)<32&&/^(plus|minus|qty):/.test(g.b?.dataset.act)){
  pressed=true;act((x<0?'minus:':'plus:')+g.b.dataset.act.split(':')[1])
 }
})
document.addEventListener('click',e=>{if(pressed&&e.detail){pressed=false;return}const b=e.target.closest('[data-act]');if(b){
 recentAction5(b)
 act(b.dataset.act)
}})
let initialized=false
connect((state,other)=>{
 const reading=dlg.open&&layer==='allnotes'
 const selected=reading&&document.activeElement?.dataset.act?.startsWith('note:')?modules.memos.items[+document.activeElement.dataset.act.slice(5)]:null
 if(other)for(const [k,v] of Object.entries(other)){
  if(v!==null)modules[k]=v
  else if(k==='memos')modules.memos={items:[]}
  else if(k==='loans')modules.loans={people:[],events:[],plans:[]}
 }
 if(reading&&other?.memos!==undefined){
  const body=dlg.querySelector('.content'),y=body.scrollTop
  body.innerHTML=allMemoRows()
  body.scrollTop=y
  if(selected){
   const index=modules.memos.items.findIndex(x=>MemoModel.key(x)===MemoModel.key(selected))
   const target=dlg.querySelector('[data-act="note:'+index+'"]')||dlg.querySelector('footer button')
   target.focus({preventScroll:true})
  }
 }
 if(db&&(reading||document.activeElement?.id==='memoFind')&&$('#memoList')&&state===undefined&&Object.keys(other||{}).every(k=>k==='memos')){
  $('#memoList').innerHTML=memoList()
  if($('#memoDraft'))$('#memoDraft').innerHTML=memoDraftAction()
  return
 }
 if(guestMode()){db={};page=3;render();return}
 if(!initialized){initialized=true;if(sessionStorage.getItem(privacyState)&&localStorage.getItem(credentialKey)){sub='display';hidden=true;trail=[['',0]];manageWake()}weather();if(!document.hidden)weatherTimer=setInterval(weather,600000)}

 if(state!==undefined)db=state??{boxes:['主要保管箱','臨時保管箱'].map((name,color)=>({name,color,q:zero(),goal:0})),goal:0,last:0,draft:null,created:now(),log:[]}
 if(state!==undefined){
  d=db.draft
  if(!db.boxes[stockBox])stockBox=db.last
  if(!db.boxes[handBox])handBox=undefined
  if(!db.boxes[analysisBox])analysisBox=-1
  if(!db.boxes[ledgerBox])ledgerBox=-1
 }
 if(['boxView','boxLog'].includes(sub)&&!db.boxes[box31]){sub='';trail=[];page=1}
 if(sub==='person'&&!L().people[person]){sub='';trail=[];page=2}
 if(page===1||page===2)financePage=page
 if(other?.prefs&&sub==='display')manageWake()
 if(!sub?.startsWith('item')&&sub!=='inventory'&&sub!=='audit'||!document.querySelector('#inventoryPanel'))render()
 inventoryView.resume()
})
if((location.protocol==='https:'||['127.0.0.1','localhost'].includes(location.hostname))&&'serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(watchVersion31).catch(()=>showVersion31('無法檢查離線更新'))
