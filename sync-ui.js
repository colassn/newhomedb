// Shared site UI. The standalone offline build never loads a Firebase adapter.
const net=globalThis.POSNet
const guestMode=()=>net?.currentRole()==='guest'
const syncSpace=()=>!net?'此瀏覽器':net.lab?'本機模擬器':'私人雲端'
let stopDevices,pairedList=[],inviteUID='',memoFilter='',memoGroup=0
function privateSettings(){
 if(!net)return '<h2>此瀏覽器</h2>'+line('資料位置','本機試用')+line('備忘','同一瀏覽器分頁同步','open:sync')+'<p class="info">本機示例獨立儲存，不會送到私人雲端。請勿輸入私人資料。</p>'
 return '<h2>帳戶與權限</h2>'+line('使用範圍',guestMode()?'只限備忘':'擁有人')+line('資料位置',syncSpace())+line('備忘同步',syncLabel(),'open:sync')+
 (guestMode()?btn('sync:unlink','解除此裝置配對','line')+btn('','登入','line').replace('data-act=""','data-auth="login"'):line('登出','','sync:logout'))
}
function syncPage(){
 const pending=pendingChanges()
 const state='<h2>連線</h2>'+line('備忘位置',syncSpace())+'<div class="line">狀態<b data-status>'+esc(syncLabel())+'</b></div><div id="pendingList">'+pendingRows(pending)+'</div>'
 if(!net)return state+'<p class="info">此檔案只在同一瀏覽器的本機儲存空間更新。跨裝置配對需要開啟連接同步服務的版本。本機示例不會自動匯入。</p>'
 if(guestMode())return state+'<h2>此裝置</h2><p>已獲准自動同步備忘。解除配對後要重新申請。</p>'+btn('sync:unlink','解除配對','line')+'<button class="line" data-auth="login">'+(net.lab?'登入擁有人測試帳戶':'使用 Google 登入')+'</button>'
 return state+'<h2>免登入裝置</h2><p class="info">只授權自己保管嘅裝置。配對後，任何可解鎖該裝置嘅人都可以開啟及修改備忘。現金及借還款仍需登入。</p><section id="deviceList"><small>正在核對…</small></section>'+btn('sync:invite','配對新裝置','primary syncAction')+btn('sync:here','允許此裝置登出後使用備忘','line')+(net.lab?'<p class="info">本機測試專案，資料只供驗收。</p>':'')
}
function pendingRows(pending){
 return pending.length?line('待核對變更',pending.length+' 項','pending'):''
}
function updateStatus(){
 if(!db)return
 for(const el of document.querySelectorAll('[data-status],[data-act="pending"].link'))el.textContent=syncLabel()
 $('.connection')?.classList.toggle('pendingState',pendingChanges().length>0)
 const list=$('#pendingList');if(list)list.innerHTML=pendingRows(pendingChanges())
 const pending=$('#memoNotice')
 if(pending)pending.innerHTML=memoNotice()
}
function memoNotice(){
 return pendingChanges().includes('memos')?btn('pending',temporary()?'暫存失敗，請勿關閉 · 查看':'備忘待核對 · 查看變更','line warning'):''
}
function updateDevices(){
 if(sub!=='sync'||!net||guestMode()||!db){stopDevices?.();stopDevices=null;return}
 const draw=()=>{
  const list=$('#deviceList')
  if(!list)return
  list.innerHTML=pairedList.map((x,i)=>line(esc(x.name)+'<small>'+esc(x.id.slice(-6))+(x.self?' · 此裝置':'')+'</small>','撤銷','sync:revoke-'+i)).join('')||'<small>未配對裝置</small>'
  visualGroups(list)
  const here=$('[data-act="sync:here"]')
  if(here)here.hidden=pairedList.some(x=>x.self)
 }
 if(stopDevices){draw();return}
 stopDevices=net.devices(items=>{pairedList=items;draw()},()=>{const list=$('#deviceList');if(list)list.textContent='裝置清單暫時無法讀取。'})
}
let targetDevice,inviteGeneration=0
function stopInvite(){
 inviteGeneration++
 if(net&&layer==='pairOwner')net.cancelInvite().catch(()=>{})
}
async function syncAction(cmd){
 if(!net)return
 try{
  if(cmd==='invite'){
   const generation=++inviteGeneration
   layer='pairOwner';sheet('配對新裝置','<p>正在產生配對碼…</p>'+errorSlot)
   await net.newInvite(record=>{
    if(layer!=='pairOwner'||!dlg.open||generation!==inviteGeneration)return
    if(record.expired||record.error)return sheet('配對碼已失效','請重新產生配對碼。',btn('sync:invite','重新產生','primary'))
    inviteUID=record.uid
    if(!record.uid)return sheet('配對新裝置','<p>在另一部裝置選「免登入配對備忘」，輸入下方一次性配對碼。</p><strong class="pairStamp" id="inviteCode">'+record.code.match(/.{4}/g).join(' ')+'</strong><small>4 分鐘內有效 · 請勿轉發</small>'+errorSlot,btn('close','取消配對','secondary'))
    sheet('核對裝置','<h2>'+esc(record.name)+'</h2><p>請確認兩部裝置顯示相同識別碼。</p><strong class="pairStamp">'+esc(record.uid.slice(-6))+'</strong><small>只授權讀寫備忘及草稿。</small>'+errorSlot,btn('close','拒絕','secondary')+btn('sync:approve','批准配對','primary'))
   })
   if(layer!=='pairOwner'||generation!==inviteGeneration)await net.cancelInvite()
   return
  }
  if(cmd==='here'){layer='device';return sheet('允許免登入備忘',field('selfDevice','裝置名稱')+'<p class="info">登出後仍可使用備忘。請勿在共用裝置啟用。</p>'+errorSlot,btn('close','取消','secondary')+btn('sync:allow','允許','primary'))}
  if(cmd.startsWith('revoke-')||cmd==='unlink'||cmd==='logout'){
   if(pendingChanges().length&&cmd==='unlink')return syncPanel()
   targetDevice=cmd.startsWith('revoke-')?pairedList[+cmd.split('-')[1]]:null
   const action=targetDevice?'revoke':cmd
   layer='device'
   return sheet(action==='logout'?'登出帳戶？':'解除備忘配對？',(targetDevice?'<h2>'+esc(targetDevice.name)+'</h2>':'')+'<p>'+(action==='logout'?'已配對此裝置的話，登出後仍可用備忘。要停止同步，請先去「備忘同步」撤銷此裝置。':'連線後，該裝置將無法再開啟或更新私人備忘。')+'</p>'+errorSlot,btn('close','取消','secondary')+btn('sync:confirm-'+action,'確認','primary red'))
  }
  if(cmd==='allow'&&!val('selfDevice'))return failForm('請輸入裝置名稱。')
  busy=true;dlg.inert=true
  if(cmd==='approve')await net.approve(inviteUID)
  else if(cmd==='allow')await net.enableHere(val('selfDevice').slice(0,32))
  else if(cmd==='confirm-revoke')await net.revoke(targetDevice.id)
  else if(cmd==='confirm-unlink')return await net.revokeSelf()
  else if(cmd==='confirm-logout')return await net.logout()
  else if(cmd==='push'){
   await net.devicePush(!net.pushEnabled());render();return
  }
  if(db)close()
 }catch{
  if(dlg.open)failForm('未能完成，請核對連線、配對碼及裝置權限。')
  else if($('#pushMsg'))$('#pushMsg').textContent='未能設定通知，請檢查瀏覽器權限及網絡。'
 }finally{busy=false;dlg.inert=false}
}
document.addEventListener('session-locked',()=>{
 document.querySelector('#pushReminder')?.remove()
 stopDevices?.();stopDevices=null;pairedList=[];targetDevice=null;inviteUID=''
 db=null;modules.loans={people:[],events:[],plans:[]};modules.memos={items:[]};modules.prefs={order:[],quick:[],theme:'light'}
 forgetRestore();d=proposal=form=comparison=recentForm=reviseProposal=null;stack=[];chosen=[];memoFilter='';memoGroup=0;memoLimit=50
 hidden=true;layer='';page=0;sub='';trail=[];clearTimeout(draftTimer)
 manageWake();dlg.close();dlg.replaceChildren();main.replaceChildren()
})
document.addEventListener('pending-sync',updateStatus)
document.addEventListener('auth-error',e=>{if(db){layer='error';sheet('帳戶登入',esc(e.detail),btn('close','返回','primary'))}})
function syncHeader(){
 return '<header><button aria-label="返回" data-act="back">'+I('chevron-right').replace('<svg','<svg style="rotate:180deg"')+'</button><h1>備忘同步</h1><span></span></header>'
}
function memoHomeHeader(){
 return '<header><span></span><h1>備忘錄</h1><button data-act="open:sync" aria-label="備忘同步">'+I('settings-2')+'</button></header><div class="flex"><small>已配對 · 只限備忘</small>'+btn('pending',syncLabel(),'link')+'</div>'
}
let memoLimit=50
function memoList(){
 const all=modules.memos.items,controls5=classify5(all),needle=memoFilter.trim().toLocaleLowerCase()
 const labels=['全部','待辦','一般','已完成']
 const counts=[0,0,0,0],groups=[[],[],[],[]]
 const active=memoGroup===3&&pref().completed===false?0:memoGroup
 for(const [i,x] of all.entries()){
  if(x.done&&pref().completed===false||!include5(x,needle))continue
  const type=x.done?3:x.general?2:1
  counts[0]++;counts[type]++
  if(active&&type!==active)continue
  groups[x.pinned&&!x.done?0:type].push({x,i})
 }
 const filters=labels.map((text,id)=>id===3&&pref().completed===false?'':`<button data-act="memoGroup:${id}" aria-pressed="${active===id}">${text}<small>${counts[id]}</small></button>`).join('')
 function row({x,i}){
  const done=!!x.done,category=x.general?'一般備忘':'待辦'
  const stamp=done?'完成於 '+time(x.done):time(x.at)
  const pin=done?'':`<button class="memoPin" data-act="pin:${i}" aria-label="${x.pinned?'取消置頂':'置頂'}第 ${i+1} 則備忘" aria-pressed="${!!x.pinned}">${mark31('pin')}</button>`
  return `<div class="memoRow${done?' isDone':''}">
   <button aria-label="${done?'還原':'完成'}第 ${i+1} 則備忘" class="memoMark${done?' complete':''}" data-act="done:${i}"><span>${done?'✓':''}</span></button>
   <button class="memoText" data-act="note:${i}"><span>${esc(x.text)}</span>${chips5(x)}<small>${x.pinned&&!done?category+' · ':''}${stamp}</small></button>${pin}
  </div>${relationRow5(x,i)}`
 }
 let left=memoLimit
 const sections=groups.map((entries,index)=>{
  if(!entries.length||!left)return ''
  if(index===3)entries.sort((a,b)=>b.x.done-a.x.done)
  const visible=entries.slice(0,left)
  left-=visible.length
  return `<section class="memoGroup"><h2>${['置頂','待辦','一般備忘','已完成'][index]}<small>${entries.length} 項</small></h2>${visible.map(row).join('')}</section>`
 }).join('')
 const rest=counts[active]-memoLimit
 const empty=needle?'找不到相符備忘':active?'這個分類還沒有項目':'寫下第一則備忘，或新增待辦。'
 return `${controls5}<div class="scopeFilters" role="group" aria-label="備忘篩選">${filters}</div>
 <div class="memoColumns">${sections||'<p class="emptyLabel">'+empty+'</p>'}</div>
 ${rest>0?btn('moreMemos','再顯示 '+Math.min(50,rest)+' 則 · 剩餘 '+rest+' 則','line link'):''}`
}
function memoDraftAction(){return modules.memos.draft?btn('resumeNote',mark31('edit')+'繼續備忘草稿'+I('chevron-right'),'toolRow'):''}
function memoView(){
 return `<div class="memoDesk">
  <div id="memoNotice">${memoNotice()}</div>
  <div class="memoTop"><label>${mark31('search')}<input type="search" id="memoFind" aria-label="搜尋備忘" placeholder="搜尋備忘" value="${esc(memoFilter)}"></label>
   ${btn('note',I('plus')+'新增備忘','primary')}</div>
  <div id="memoDraft">${memoDraftAction()}</div><div id="memoList">${memoList()}</div>
  <div class="memoLinks">${btn('allnotes',mark31('notebook-pen')+'全部備忘','link')}${btn('open:sync',mark31('sync')+(guestMode()?'管理配對裝置':'同步與裝置'),'link')}</div>
 </div>`
}
function chooseMemoGroup(i){
 if(!$('#memoList'))return
 const dir=i-memoGroup
 memoGroup=i;memoLimit=50
 $('#memoList').innerHTML=memoList()
 if(dir)revealSelection($('#memoList'),dir)
 $('[data-act="memoGroup:'+i+'"]')?.focus({preventScroll:true})
}
document.addEventListener('input',e=>{
 if(e.target.id==='memoFind'){memoFilter=e.target.value;memoLimit=50;$('#memoList').innerHTML=memoList()}
})
function memoComparison(c){
 const detail=x=>x==null?'已移除':typeof x==='object'?x.text:typeof x==='number'?(x?'已完成':'待辦'):String(x)
 const row=(l,r)=>'<div class="pair"><span>'+esc(detail(l))+'</span><span>'+esc(detail(r))+'</span></div>'
 const fields=c.memo.conflicts
 let items=''
 if(fields.length)items=fields.map(x=>row(x.local,x.remote)).join('')
 else{
  const all=m=>new Map((m?.items||[]).map(x=>[MemoModel.key(x),x]))
  const l=all(c.local),r=all(c.remote)
  const describe=x=>x?(x.done?'已完成 · ':'待辦 · ')+x.text:'沒有此項'
  for(const id of new Set([...l.keys(),...r.keys()]))if(!MemoModel.equal(l.get(id),r.get(id)))items+=row(describe(l.get(id)),describe(r.get(id)))
  if(!MemoModel.equal(c.local?.draft,c.remote?.draft))items+=row(c.local?.draft?.text??'無草稿',c.remote?.draft?.text??'無草稿')
 }
 const title=fields.length?'選擇要保留嘅修改':'復線核對'
 const actions=fields.length?btn('remote:memos','採用雲端修改','secondary')+btn('local:memos','採用本機修改','primary'):btn('dropMemo','放棄本機修改','secondary')+btn('local:memos','合併並提交','primary')
 layer='diff'
 sheet(title,'<div class="pair"><b>此裝置</b><b>雲端</b></div>'+items+'<p class="info">'+(fields.length?'只替換衝突欄位。其他裝置新增的備忘會保留。':'合併後共 '+c.memo.result.items.length+' 則備忘。請確認後再提交。')+'</p>'+errorSlot,actions,true)
}
function pushPreference(){
 if(!net||net.lab)return '<small>此版本不會發送手機通知。</small>'
 if(!('Notification' in window)||!('serviceWorker' in navigator)||!('PushManager' in window))return '<small>此裝置目前無法接收網頁推送。</small>'
 return '<button class="line" data-act="sync:push" role="switch" aria-checked="'+net.pushEnabled()+'">此裝置的訂閱通知<i class="switch"></i></button><small id="pushMsg" role="status">'+esc(net.pushMessage())+'</small>'
}
document.addEventListener('push-state',()=>{
 const button=$('[data-act="sync:push"]')
 if(!button||!net)return
 button.setAttribute('aria-checked',String(net.pushEnabled()))
 if($('#pushMsg'))$('#pushMsg').textContent=net.pushMessage()
})
if(net&&!net.lab)navigator.serviceWorker?.addEventListener('message',e=>{
 if(e.data?.kind!=='subscription'||net.currentRole()!=='owner'||!net.pushEnabled()||!db)return
 document.querySelector('#pushReminder')?.remove()
 const el=document.createElement('button')
 el.id='pushReminder';el.textContent='有訂閱款項待核對';el.className='primary';el.setAttribute('role','status')
 el.onclick=()=>{el.remove();if(!dlg.open)act('plans')}
 document.body.append(el);setTimeout(()=>el.remove(),7000)
})

// Summarize the same values that will be committed by the reconciliation transaction.
function ledgerComparison(key,c){
 const {ledger,local,remote}=c
 const detail=x=>{
  const rows=new Map()
  if(!x)return rows
  if(key==='cash'){
   rows.set('全部現金',money(x.boxes.reduce((n,b)=>n+sum(b.q),0)))
   rows.set('總儲蓄目標',money(x.goal))
   rows.set('大額提示',money(x.limit||50000))
   x.boxes.forEach((b,i)=>{
    const label='第 '+(i+1)+' 箱'
    rows.set(label,b.name+' · '+money(sum(b.q)))
    rows.set(label+'目標',money(b.goal))
    rows.set(label+'顏色',['松綠','海藍','紫色','橙色','玫紅'][b.color]||'未設定')
    b.q.forEach((n,j)=>rows.set(label+' · '+labelOf(j),n+(j<6?' 張':' 枚')))
   })
   for(const [j,e] of x.log.entries())rows.set('現金紀錄 '+(x.log.length-j),time(e.at)+' '+cashOps[e.op]+' · '+x.boxes[e.src].name+(e.op===3?' → '+x.boxes[e.dst].name:'')+' '+money(sum(e.delta)))
   rows.set('點算草稿',x.draft?cashOps[x.draft.op]+' · '+x.boxes[x.draft.src].name+' '+description(x.draft.q):'沒有')
  }else if(key==='loans'){
   const debts=x.events.filter(x=>x.type==='lend')
   rows.set('尚未收回',money(debts.reduce((s,x)=>s+x.amount-x.paid,0)))
   x.people.forEach((p,i)=>rows.set('人物 '+(i+1),p.name+' · '+money(debts.filter(e=>e.person===i).reduce((s,e)=>s+e.amount-e.paid,0))))
   x.events.forEach((e,j)=>rows.set('借還紀錄 '+(x.events.length-j),time(e.at)+' '+x.people[e.person].name+' · '+(e.type==='lend'?'借出':'收款')+' '+money(e.amount)+' '+e.title+(e.parts?.map(p=>' '+time(p.at)+' '+money(p.amount)).join('')||'')))
   x.plans.forEach((p,i)=>{
    const label='訂閱 '+(i+1)
    rows.set(label,p.title+' · '+x.people[p.person].name+' '+money(p.rate)+'／月 · 共欠 '+money(cumulativeDue(p)))
    p.payments.forEach((e,j)=>rows.set(label+' 紀錄 '+(p.payments.length-j),e.month+' '+(e.waive?'豁免':'收款')+' '+money(e.amount)))
   })
   rows.set('借還草稿',x.draft?[x.draft.name||x.people[x.draft.id]?.name||'未選朋友',x.draft.type==='lend'?'借出':'收款',x.draft.sum||'0'].join(' · '):'沒有')
   for(const k of ['planDraft','splitDraft'])rows.set(k==='planDraft'?'訂閱草稿':'代付草稿',x[k]?[...x[k].names,...Object.values(x[k].values)].filter(Boolean).join(' · '):'沒有')
  }else{
   const labels={quick4:'完整捷徑順序',order4:'完整常用功能順序',recent4:'全部最近使用',order:'常用功能',quick:'捷徑',recent:'最近使用',accent:'主題色',theme:'外觀',typeScale:'文字大小',privateDisplay:'展示遮罩',displaySystem:'展示跟隨系統',iconsOnly:'只顯示圖示',awake:'常亮',still:'減少動態',remind:'訂閱提醒',completed:'已完成備忘'}
   for(const [k,v] of Object.entries(x)){
    const value=Array.isArray(v)?v.map(i=>shortcuts[i]?.[0]).join('、'):typeof v==='boolean'?(v?'開':'關'):({light:'淺色',dark:'深色',system:'跟隨系統'}[v]||String(v))
    rows.set(labels[k]||k,value)
   }
  }
  return rows
 }
 const left=detail(local),right=detail(remote),merged=detail(ledger.result)
 let body=''
 for(const field of new Set([...left.keys(),...right.keys(),...merged.keys()])){
  const a=left.get(field),b=right.get(field),r=merged.get(field)
  if(a===b&&(!ledger.combined||r===b))continue
  body+='<div class="syncField"><h3>'+esc(field)+'</h3><div class="pair"><span>'+esc(a??'—')+'</span><span>'+esc(b??'—')+'</span></div>'+(ledger.combined?'<small>合併後　'+esc(r??'—')+'</small>':'')+'</div>'
 }
 const message=ledger.blocked?esc(ledger.reason)+'。無法安全合併。可先下載未提交的資料，保留雲端版本後再逐筆補回。':ledger.unchanged?'雲端已有相同變更，核對後可移除暫存。':ledger.combined?'兩邊都有變更。只會提交下列核對過的合併結果。':'確認後會提交此裝置的變更。'
 layer='diff'
 sheet('核對'+syncNames[key],'<p class="info">'+message+'</p><div class="pair"><b>此裝置</b><b>雲端</b></div>'+(body||'<p>目前顯示的數值相同。</p>')+errorSlot,btn('askRemote:'+key,'保留雲端','secondary')+(ledger.blocked?btn('exportPending:'+key,'下載待核對資料','primary'):btn('local:'+key,ledger.unchanged?'完成核對':ledger.combined?'合併並提交':'確認提交','primary')),true)
}
function savePendingCopy(key,raw){
 const payload=raw||JSON.stringify({kind:'personalos-pending',module:key,created:now(),local:comparison.local,remote:comparison.remote})
 const url=URL.createObjectURL(new Blob([payload],{type:'application/json'}))
 const el=document.createElement('a');el.href=url;el.download='PersonalOS-'+syncNames[key]+'-待核對-'+date(now())+'.json'
 el.click();setTimeout(()=>URL.revokeObjectURL(url),30000)
}
