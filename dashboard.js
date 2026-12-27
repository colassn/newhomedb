// PersonalOS 4.1. Routes 1 and 2 share the finance destination. They keep
// their original IDs for shortcuts, back navigation and per-page scroll.
let financePage=1, todayExpanded=false, activityLimit=30, amountsHidden=false
const dockPages=()=>[0,financePage,3,4]
document.addEventListener('session-locked',()=>{
 financePage=1;todayExpanded=false;activityLimit=30;amountsHidden=false
 handBox=undefined;positions.fill(0);lastControl=returnControl=null
 document.querySelector('#savedStatus')?.remove()
})

Object.assign(glyph31,{
 eye:'M2 12Q12 -3 22 12Q12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 closedEye:'M3 3l18 18M10 5q7-1 12 7l-3 4m-3 2Q8 21 2 12l4-5',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
 task:'M4 3h16q1 0 1 1v16q0 1-1 1H4q-1 0-1-1V4q0-1 1-1M8 12l3 3 5-6',
 other:'M4 3h5v6H3V4q0-1 1-1M15 3h5q1 0 1 1v5h-6ZM3 15h6v6H4q-1 0-1-1ZM15 15h6v5q0 1-1 1h-5Z'
})
function dock(){
 const tab=(i,label,glyph)=>`<button data-act="page:${i}" ${page===i?'class="on" aria-current="page"':''}>${mark31(glyph)}${label}</button>`
 return `<nav class="dock" aria-label="主導覽">
  ${tab(0,'首頁','house')}${tab(financePage,'財務','wallet')}
  <button class="add" data-act="quick" aria-haspopup="dialog" aria-label="快速新增">${I('plus')}</button>
  ${tab(3,'備忘','notebook-pen')}${tab(4,'更多','other')}
 </nav>`
}
function primaryHeader(){
 const t=new Date(now()+28800000)
 const today=`${t.getUTCMonth()+1} 月 ${t.getUTCDate()} 日　星期${'日一二三四五六'[t.getUTCDay()]}`
 const tool=(cmd,title,glyph)=>`<button data-act="${cmd}" aria-label="${title}">${mark31(glyph)}</button>`
 return `<header class="primaryHead">
  <div><h1>${page?pages[page]:'Personal<span>OS</span>'}</h1><small>${today}</small></div>
  <div class="headActions">
   <button data-act="pending" class="connection${pendingChanges().length?' pendingState':''}" title="檢視同步狀態"><span data-status>${esc(syncLabel())}</span></button>
   ${tool('refresh312','更新資料','sync')}${tool('open:search','搜尋','search')}
  </div>
 </header>`
}
const listMotion=new WeakMap()
function revealSelection(el,dir=0){
 if(!el?.isConnected||!el.animate||document.hidden||reduced.matches)return
 listMotion.get(el)?.cancel()
 const offset=dir?'translateX('+Math.sign(dir)*10+'px)':'translateY(5px)'
 const animation=el.animate([{opacity:.64,transform:offset},{opacity:1,transform:'translate(0,0)'}],
  {duration:205,easing:'cubic-bezier(.2,.8,.25,1.08)'})
 listMotion.set(el,animation)
 animation.onfinish=()=>{if(listMotion.get(el)===animation)listMotion.delete(el)}
}
function financeHeader(){
 const item=(i,key,title)=>`<button data-act="page:${i}" aria-pressed="${page===i}">${mark31(key)}${title}</button>`
 return `<div class="financeSwitch" role="group" aria-label="財務管理">
  ${item(1,'wallet','現金')}${item(2,'hand-coins','借還款')}${btn('plans',mark31('repeat')+'訂閱')}
 </div>`
}
function shortcutTone(i){
 return ['t','move','audit','move','audit','move','in','move','audit','out','in','audit','move','t','t','t','move','t','audit','move','in'][i]||'t'
}
// Version 3.2 directly indexes the original 15 shortcuts. Never send new IDs
// in the arrays it reads. An optional full order is needed only if the user
// adds a new action. Retain any later reordering from an older device.
const legacyShortcutCount=15
function tileOrder(key){
 const original=pref()[key]||[],order=pref()[key+'4']
 if(!Array.isArray(order))return original.slice()
 const result=[]
 let position=0
 for(const id of order){
  if(id>=legacyShortcutCount){if(Number.isInteger(id)&&shortcuts[id])result.push(id)}
  else if(position<original.length)result.push(original[position++])
 }
 return result.concat(original.slice(position))
}
function saveTileOrder(key,ids){
 const original=ids.filter(i=>i<legacyShortcutCount)
 pref()[key]=original
 if(original.length===ids.length)delete pref()[key+'4']
 else pref()[key+'4']=ids
}
function libraryPage(){
 const seen=new Set()
 const group=(title,ids)=>{
  const choices=[]
  for(const id of ids||[])if(shortcuts[id]&&!seen.has(id)){seen.add(id);choices.push(id)}
  return choices.length?'<h2>'+title+'</h2>'+tiles(choices):''
 }
 return group('我的捷徑',tileOrder('quick'))+group('最近使用',tileOrder('recent'))+group('常用功能',tileOrder('order'))+group('其他功能',shortcuts.keys())
}
function toolsPage(){
 const row=(cmd,icon,label)=>btn(cmd,mark31(icon)+'<span>'+label+'</span>'+I('chevron-right'),'toolRow')
 return `<div class="toolsPage">
  <section><h2>生活工具</h2>
   ${row('open:itemsHome','box','物品管理')}${row('itemHistory','clock-3','物品操作紀錄')}
   ${row('open:display','monitor','展示模式')}${row('open:clock','calendar-days','時鐘與秒錶')}
   ${row('open:weather','sun','香港天氣')}
  </section>
  <section><h2>紀錄與設定</h2>
   ${row('open:activity','list-checks','近期活動')}${row('open:library','layout-grid','功能庫')}
   ${row('open:layout','edit','編輯首頁捷徑')}${row('open:sync','sync','備忘同步與裝置')}
   ${row('settings','settings-2','設定')}
  </section>
 </div>`
}

// A mask for the summary, independent from the display device's privacy lock.
// Never include the unmasked amounts in the home markup while hidden.
function homeMoney(value){
 return amountsHidden?'••••••':money(value)
}
function toggleHomeMask(){
 amountsHidden=!amountsHidden
 render()
 $('[data-act="maskHome"]')?.focus({preventScroll:true})
}
function panorama(){
 return `<svg class="panorama" viewBox="0 0 220 124" preserveAspectRatio="xMaxYMax meet" aria-hidden="true">
  <circle cx="157" cy="50" r="15" fill="#ffe5ab"/>
  <path fill="#9ad7ba" opacity=".34" d="M4 94L70 70L82 72L103 62L124 74L143 68L155 72L184 54L193 55L220 39V110H4Z"/>
  <path fill="#60b499" d="M15 103L61 86L91 81L120 68L141 79L161 81L198 61L220 62V105Z"/>
  <path fill="#287c69" d="M0 104L34 97L70 84L95 93L117 85L145 91L181 77L195 77L220 65V106Z"/>
  <path fill="#0c564e" d="M0 108L47 100H78V95H95V88H103V94H113V83H118V96H133V91H141V85H144V90H153V94H164V88H169V66L179 76V91H187V86H199V77H208V97H220V109Z"/>
  <path stroke="#bcebd7" stroke-width="1" opacity=".8" fill="none" d="M169 96V66L179 76V96M169 67L179 88L169 81L179 76M170 68V60M72 105H220M139 110H171M124 115H143M165 119H183M194 110H220M88 109H110"/>
 </svg>`
}
function overview(fees){
 const loanDue=outstanding(),subscriptionDue=fees.reduce((n,r)=>n+r.due,0)
 const wide=!amountsHidden&&money(Math.max(loanDue,subscriptionDue)).length>(pref().typeScale?12:15)
 const part=(cmd,title,amount)=>btn(cmd,`<span>${title}${I('chevron-right')}</span><strong>${homeMoney(amount)}</strong>`)
 const figure=amountsHidden?'••••••':money(total()).slice(4)
 return `<section class="summary" aria-label="個人概覽">
  <div class="summaryTop">
   ${panorama()}
   <div class="summaryLabel">全部現金
    <button class="eye" data-act="maskHome" aria-label="${amountsHidden?'顯示金額':'隱藏金額'}" aria-pressed="${amountsHidden}">${mark31(amountsHidden?'closedEye':'eye')}</button>
   </div>
   <button class="cashTotal" data-act="financeCash"><span>HK$</span><strong class="${figure.length>10?'longNumber':''}">${figure}</strong></button>
  </div>
  <div class="receivables${wide?' stacked':''}">${part('financeLoans','借出待收',loanDue)}${part('plans','訂閱待收',subscriptionDue)}</div>
 </section>`
}
function homeActions(){
 const ids=Array.from(new Set(tileOrder('quick'))).filter(i=>shortcuts[i]).slice(0,4)
 const buttons=ids.map(i=>{
  const [name,glyph,action]=shortcuts[i]
  const title=i===8?'寫備忘':name
  return `<button data-act="${action}" aria-label="${title}" style="--hue:var(--${shortcutTone(i)})"><i>${mark31(glyph)}</i>${pref().iconsOnly?'':'<span>'+title+'</span>'}</button>`
 }).join('')
 return `<section class="homeActions"><h2>常用捷徑${btn('open:layout',mark31('edit')+'編輯','link')}</h2>
  ${buttons?'<div style="--count:'+ids.length+'">'+buttons+'</div>':btn('open:layout','選擇首頁捷徑','toolRow')}
 </section>`
}
function activityRow(action,icon,hue,label,detail='',value=''){
 return btn(action,`<i aria-hidden="true">${mark31(icon)}</i>
  <span>${label}${detail?'<small>'+esc(detail)+'</small>':''}</span>
  ${value?'<b>'+value+'</b>':''}${I('chevron-right')}`,'activityRow '+hue)
}
function todaySection(fees){
 const rows=[]
 if(db.draft)rows.push(()=>activityRow('resume','wallet','greenInk','繼續'+cashOps[db.draft.op]+'草稿'))
 if(L().draft)rows.push(()=>activityRow('resumeLoan','hand-coins','blueInk','繼續借還草稿'))
 if(modules.memos.draft)rows.push(()=>activityRow('resumeNote','notebook-pen','purpleInk','繼續備忘草稿'))
 const today=date(now())
 if(pref().remind!==false)for(const {p,i,due} of fees){
  const thisMonth=Math.max(0,planDue(p,monthKey()))
  const arrears=due-thisMonth
  const toCollect=reminderDate(p)<=today?due:arrears
  if(toCollect<=0)continue
  const label=arrears>0?'有往期未收':reminderDate(p)===today?'今日到期':'已到期'
  rows.push(()=>activityRow('subscription:'+i,'repeat','amberInk',esc(p.title)+' · '+personName(p.person),label,homeMoney(toCollect)))
 }
 modules.memos.items.forEach((m,i)=>{
  if(!m.done&&!m.general)rows.push(()=>activityRow('note:'+i,'task','greenInk',esc(m.text)))
 })
 if(!rows.length)return ''
 const more=rows.length>3?btn('toggleToday',todayExpanded?'收合':'全部 '+rows.length+' 項','link'):''
 return `<section class="todaySection"><h2>今日事項${more}</h2>${rows.slice(0,todayExpanded?rows.length:3).map(row=>row()).join('')}</section>`
}
function toggleToday(){
 todayExpanded=!todayExpanded;render()
 $('[data-act="toggleToday"]')?.focus({preventScroll:true})
}
// Reuse the original model indices for detail actions. Render only what is
// visible, even for long histories. Inventory history stays in its own service.
function activities(limit,homeView=false){
 const rows=[]
 let count=0
 function add(row){
  count++
  if(!homeView){rows.push(row);return}
  if(rows.length===limit&&row.at<=rows[limit-1].at)return
  let idx=rows.length
  while(idx>0&&rows[idx-1].at<row.at)idx--
  rows.splice(idx,0,row)
  if(rows.length>limit)rows.pop()
 }
 const when=at=>date(at)===date(now())?'今天 '+time(at).slice(11):time(at)
 const amount=(n,sign='')=>homeView&&amountsHidden?'••••••':sign+money(n)
 db.log.forEach((e,i)=>add({at:e.at,draw:()=>{
  const move=e.op===3,value=sum(e.delta)
  const title=cashOps[e.op]+' · '+name(e.src)+(move?' → '+name(e.dst):'')
  return activityRow('detail:'+i,move?'swap':opIcons[e.op],['greenInk','redInk','purpleInk','blueInk'][e.op],title,when(e.at),
   move?amount(-value,'↔ '):amount(value,value>0?'＋ ':''))
 }}))
 L().events.forEach((e,i)=>add({at:e.at,draw:()=>{
  const out=e.type==='lend'
  return activityRow('loanEntry:'+i,'hand-coins','blueInk',(out?'借出':'收款')+' · '+personName(e.person),when(e.at),amount(e.amount,out?'− ':'＋ '))
 }}))
 L().plans.forEach((p,i)=>p.payments.forEach(tx=>add({at:tx.at,draw:()=>
  activityRow('subscription:'+i,'repeat','blueInk',(tx.waive?'豁免':'訂閱收款')+' · '+esc(p.title),when(tx.at),amount(tx.amount,tx.waive?'':'＋ '))
 })))
 modules.memos.items.forEach((m,i)=>{
  if(homeView&&!m.done&&!m.general)return
  const at=m.done||m.at
  add({at,draw:()=>activityRow('note:'+i,'notebook-pen','purpleInk',esc(m.text),(m.done?'已完成':'備忘')+' · '+when(at))})
 })
 if(!homeView)rows.sort((a,b)=>b.at-a.at)
 return {count,html:rows.slice(0,limit).map(r=>r.draw()).join('')}
}
function activityPage(){
 const {count,html}=activities(activityLimit)
 return `<section class="activityPage">${html||'<p class="emptyLabel">目前沒有活動紀錄</p>'}
  ${count>activityLimit?btn('moreActivity','再顯示 30 筆','link'):''}</section>`
}
function expandActivities(){
 const index=activityLimit
 activityLimit+=30;render()
 document.querySelectorAll('.activityPage .activityRow')[index]?.focus({preventScroll:true})
}
function home(){
 const fees=L().plans.map((p,i)=>({p,i,due:Math.max(0,cumulativeDue(p))}))
 const today=todaySection(fees),recent=activities(3,true).html
 const empty=!today&&!recent&&!total()&&!L().plans.length
 const activity=recent?`<section><h2>近期活動${btn('open:activity','全部'+I('chevron-right'),'link')}</h2>${recent}</section>`:''
 const welcome=empty?`<section class="welcome"><h2>開始第一筆記錄</h2>${btn('firstRecord',I('plus')+'快速新增','primary')}</section>`:''
 return `<div class="dashboard"><div>${overview(fees)}${homeActions()}</div><div>${today}${activity}${welcome}</div></div>`
}
// The native dialog keeps the calling tab mounted. The selected action reuses
// the same dialog, focus return target and history entry.
function quick(){
 if(!db||busy||guestMode()||dlg.open||maskedDisplay())return
 layer='quick'
 const choices=[
  ['quickCash:0','arrow-down-left','收入','in'],['quickCash:1','arrow-up-right','支出','out'],
  ['lend','hand-coins','借出','move'],['receive','coins','收款','in'],
  ['note','notebook-pen','寫備忘','audit'],['newItem','box','新增物品','t']
 ]
 sheet('快速新增',`<div class="quickChoices">${choices.map(([cmd,icon,label,tone])=>
  btn(cmd,`<i style="--hue:var(--${tone})">${mark31(icon)}</i>${label}`)
 ).join('')}</div>`)
 dlg.querySelector('.quickChoices button').focus({preventScroll:true})
}
document.addEventListener('click',e=>{
 if(e.target!==dlg||layer!=='quick'||!dlg.open)return
 const r=dlg.getBoundingClientRect()
 if(e.clientY<r.top||e.clientX<r.left||e.clientX>r.right||e.clientY>r.bottom)dismiss()
})
function quickAmountForm(value=''){
 layer='amountEntry'
 const options=db.boxes.map((b,i)=>`<option value="${i}" ${d.src===i?'selected':''}>${name(i)} · ${money(sum(b.q))}</option>`).join('')
 const body=`<div class="amountFields">
  <label>${d.op?'支出自':'收入至'}<select id="quickSource">${options}</select><small class="sourceNote"></small></label>
  <label>金額（HK$）<input id="quickAmount" autocomplete="off" inputmode="decimal" enterkeyhint="next" placeholder="0.00" maxlength="11" value="${esc(value)}"></label>
  ${errorSlot}
  <div class="amountPresets">${[20,50,100,500].map(v=>btn('amountPreset:'+v,'$'+v)).join('')}</div>
  <small>下一步會列出建議面額，確認後才入帳。</small>
 </div>`
 sheet('記錄'+cashOps[d.op],body,btn('edit','手動點算','secondary')+btn('checkAmount','核對'+cashOps[d.op],'primary'))
 const showSource=()=>{
  const b=db.boxes[d.src]
  $('.sourceNote').textContent=b.name.length>9||money(sum(b.q)).length>15?b.name+' · '+money(sum(b.q)):''
 }
 showSource()
 $('#quickSource').onchange=e=>{
  d.src=Number(e.target.value)
  if(d.op===1)d.cat=groupOf(Math.max(0,db.boxes[d.src].q.findIndex(Boolean)))
  showSource();resetError()
 }
 $('#quickAmount').onkeydown=e=>{
  if(e.key==='Enter'&&!e.isComposing&&!e.repeat){e.preventDefault();act('checkAmount')}
 }
}
function checkQuickAmount(){
 if(!dlg.open||layer!=='amountEntry')return
 const value=cents(val('quickAmount'))
 if(!value||value%10)return failForm('請輸入大於零的金額，港幣最小面額為 HK$ 0.10。')
 const q=db.boxes[d.src].q
 if(d.op===1&&value>total())return failForm('全部現金不足，尚差 '+money(value-total())+'。')
 // A total alone does not identify banknotes. Offer an explicit, editable
 // denomination breakdown and always use the existing review/commit path.
 if(d.op===1){
  const suggestion=minPieces(q,value)
  if(!suggestion){
   if(db.boxes.some((b,i)=>i!==d.src&&minPieces(q.map((v,j)=>v+b.q[j]),value)))return smart(value)
   return failForm('現有面額無法湊足這筆支出，請核對保管箱或手動點算。')
  }
  d.q=suggestion
 }else{
  let left=value
  d.q=hkd.map((unit,i)=>{
   // The two HK$10 entries are a banknote and a coin.
   const n=i===6?0:Math.min(9999,Math.floor(left/unit))
   left-=n*unit
   return n
  })
  if(left)return failForm('單筆面額數量過多，請分次點算。')
 }
 d.cat=groupOf(d.q.findIndex(Boolean))
 review(true)
}
function reviseAmount(){
 const amount=sum(d.q)
 d.q=zero()
 quickAmountForm((amount/100).toFixed(2))
}
function notifyMemoSaved(){
 document.querySelector('#savedStatus')?.remove()
 const status=document.createElement('div')
 status.id='savedStatus';status.setAttribute('role','status')
 status.textContent=pendingChanges().includes('memos')?'備忘待核對，尚未提交':'已儲存備忘'
 document.body.append(status)
 setTimeout(()=>status.remove(),2100)
}
glyph31.splitBill='M4 3l4 2 4-2 4 2 4-2v18l-4-2-4 2-4-2-4 2zM8 9h8M8 14h3m4 0h1'
