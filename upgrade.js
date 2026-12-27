// Shared 3.1 presentation helpers. Existing boxes retain their original IDs.
const glyph31={
 search:'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0M16 16l6 6',
 tag:'M3 3h9l10 10-9 9L3 12zM9 8a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
 box:'M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10M8 4.5l9 5',
 safe:'M4 3h16v17H4zM7 20v2m10-2v2M16 7v9M3 7h2m-2 8h2M13 11a3 3 0 1 1-6 0 3 3 0 0 1 6 0M10 8V6m0 8v2',
 target:'M20 12a8 8 0 1 1-8-8M16 12a4 4 0 1 1-4-4m0 4 9-9m-4 0v4h4',
 bag:'M4 7h16l1 14H3L4 7m4 2V6a4 4 0 1 1 8 0v3',
 plane:'M3 13l7-4V4a2 2 0 1 1 4 0v5l7 4v3l-7-2v4l2 2v2l-4-1-4 1v-2l2-2v-4l-7 2z',
 edit:'M14 5l5 5M4 20l5-1L21 7l-5-5L4 14z',
 pin:'M8 3h8l-1 7 4 4v1H5v-1l4-4zM12 15v6',
 swap:'M3 8h17l-4-4M21 16H4l4 4',
 repeat:'M4 6h16v14H4zM8 3v5m8-5v5M4 11h16m-11 4h6'
}
function mark31(k){
 return glyph31[k]?'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+glyph31[k]+'"/></svg>':I(k)
}
const boxMarks=['wallet','safe','house','target','bag','plane']
const boxTitles=['錢包','夾萬','家用','儲蓄','購物','旅行']
let box31=0,unit31=0,span31=0
function iconIndex(b,i){return Number.isInteger(b?.symbol)&&boxMarks[b.symbol]?b.symbol:i%6}
function boxIcon(i){
 const b=db.boxes[i]
 return '<i class="boxMark" style="--accent:'+palettes[b.color]+'">'+mark31(boxMarks[iconIndex(b,i)])+'</i>'
}
function iconForm(b,i){
 const n=iconIndex(b,i)
 return '<h3>保管箱圖示</h3><input type="hidden" id="symbol" value="'+n+'"><div class="iconForm">'+boxMarks.map((k,j)=>'<button aria-label="'+boxTitles[j]+'" data-act="symbol:'+j+'" aria-pressed="'+(j===n)+'">'+mark31(k)+'</button>').join('')+'</div>'
}
function syncSymbol(){
 for(const el of dlg.querySelectorAll('[data-act^="symbol:"]'))el.setAttribute('aria-pressed',el.dataset.act==='symbol:'+$('#symbol').value)
}
let trendPeriod32=0
function trend32(){
 const old=period
 period=trendPeriod32
 const since=boundary()
 period=old
 const label=['週','月','年'][trendPeriod32],diff=total()-at(since)
 const enough=db.created<=since
 const change=(enough?'較上'+label+'末　'+(diff>0?'＋':'')+money(diff):'上'+label+'末未有紀錄 · '+db.boxes.length+' 個保管箱')
 const points=cashSnapshotSeries(-1,since)
 return '<div class="trend32"><div class="balance">'+money(total()).replace('HK$','<span>HK$</span>')+'</div><div class="flex trendRow"><small style="color:var(--'+(enough&&diff?diff>0?'in':'out':'sub')+')">'+change+'</small>'+buttons(['週','月','年'],trendPeriod32,'trend32')+'</div>'+
 (points.length>2?balancePlot(points,'home'):'<div class="noTrend32">本'+label+'暫無結餘變動</div>')+'</div>'
}
function dailyCash(){
 const result=[0,0],start=Math.floor((now()+28800000)/day)*day-28800000
 for(const e of db.log){
  if(e.at<start)break
  if(e.op===0||e.op===1)result[e.op]+=Math.abs(sum(e.delta))
 }
 return result
}
function cashHeader32(all){
 const [income,expense]=dailyCash()
 const selected=handBox??db.last
 const options=db.boxes.map((b,i)=>`<option value="${i}" ${selected===i?'selected':''}>${name(i)} · ${money(sum(b.q))}</option>`).join('')
 return `<div class="ledgerHead cashHead">
  <div class="flex"><b>全部現金</b>${btn('trendOverview',mark31('chart-no-axes-combined')+'走勢','link')}</div>
  ${loanValue(all)}
  ${btn('contents5:-1',mark31('banknote')+counts5(allUnits5())+I('chevron-right'),'seeCoins5')}
  <div class="ledgerPair"><div><small>今日收入</small><b>＋ ${money(income)}</b></div><div><small>今日支出</small><b>− ${money(expense)}</b></div></div>
 </div>
 <label class="cashSource">${boxIcon(selected)}<span>使用保管箱</span>
 <select id="cashSource" aria-label="使用保管箱">${options}</select>${I('chevron-right')}</label>`
}
document.addEventListener('change',event=>{
 if(event.target.id==='cashSource')act('select32:'+event.target.value)
})
function quickCash32(){
 const b=handBox??db.last
 return '<h2 class="fastBills">快速收入<small>存入'+name(b)+'</small></h2><div class="bills">'+[2,3,4].map(i=>'<button aria-label="收入 '+labelOf(i)+'一張" data-act="bill:'+i+'">'+noteArt(i)+'</button>').join('')+'</div>'
}
function vaultPage(){
 const i=box31,b=db.boxes[i],v=sum(b.q),p=b.goal?v/b.goal*100:0
 const rows=b.q.map((n,j)=>groupOf(j)===unit31?'<div class="line"><i class="unit">'+currencyIcon(j)+'</i><span>'+labelOf(j)+'<small>'+n+(j<6?' 張':' 枚')+'</small></span><b>'+money(n*hkd[j])+'</b></div>':'').join('')
 const actions='<div class="ops">'+cashOps.map((o,j)=>'<button style="--tone:'+tones[j]+'" data-act="op:'+j+'"><i>'+mark31(j===3?'swap':opIcons[j])+'</i>'+o+'</button>').join('')+'</div>'
 const period=ranges[span31]
 const changes=db.log.map((e,j)=>({e,j})).filter(({e})=>e.src===i||e.op===3&&e.dst===i)
 const history=changes.slice(0,5).map(({e,j})=>{
  const n=sum(e.delta)*(e.src===i?1:-1)
  return line(cashOps[e.op]+(e.op===3?(e.src===i?'至 '+name(e.dst):'自 '+name(e.src)):'')+'<small>'+time(e.at)+'</small>','<span style="color:'+tones[e.op]+'">'+(n>0?'+ ':'')+money(n)+'</span>','detail:'+j)
 }).join('')
 return '<div class="columns boxDetail"><section><div class="boxTitle">'+boxIcon(i)+'<b>'+name(i)+'</b>'+btn('goal:'+i,mark31('edit')+'編輯','link')+'</div>'+loanValue(v)+actions+
 (db.draft?btn('resume','繼續草稿 · '+name(db.draft.src),'link'):'')+
 '<h2>箱內庫存</h2>'+quantityShare(i)+buttons(units,unit31,'boxUnit')+'<div class="denoms">'+rows+'</div></section><section><h2>儲蓄目標'+btn('goal:'+i,b.goal?'調整目標':'設定目標','link')+'</h2>'+
 (b.goal?line(money(b.goal),p.toFixed(1)+'%')+track(p):'<small>未設定目標</small>')+
 '<h2>結餘走勢</h2>'+buttons(['30 日','90 日','全部'],span31,'boxSpan')+balancePlot(cashSnapshotSeries(i,now()-period*day),'box')+estimate(i,period)+'<h2>最近紀錄'+btn('boxLog','本箱全部紀錄 ›','link')+'</h2>'+(history||'<small>本箱暫無交易</small>')+'</section></div>'
}
function monthStrip(i,p,month){
 const from=Math.max(monthNumber('1900-01'),Math.min(monthNumber('2099-07'),monthNumber(month)-2))
 return '<div class="monthStrip">'+Array.from({length:6},(_,j)=>{
 const m=monthFromNumber(from+j),rate=subscriptionRate(p,m),n=planDue(p,m)
 const label=!rate?(p.until&&m>p.until?'已結束':'未生效'):n<=0?'已清':n<rate?'部分':'未付'
 return '<button data-act="feeMonth:'+m+'" aria-pressed="'+(month===m)+'" aria-label="'+m+' '+label+'">'+(j===0||m.endsWith('-01')?'<small>'+m.slice(0,4)+'年</small>':'')+Number(m.slice(5))+'月<small>'+label+'</small></button>'
 }).join('')+'</div>'
}

let showWatch31=false
function setKind31(general){
 const b=$('#kind31')
 b.setAttribute('aria-pressed',general)
 $('#todo312').setAttribute('aria-pressed',!general)
}
function choose31(selected,action='src',skip=-1){
 const freq=db.boxes.map(()=>0)
 for(const e of db.log.slice(0,60)){freq[e.src]++;if(e.op===3)freq[e.dst]++}
 const ids=db.boxes.map((_,i)=>i)
 if(ids.length>3)ids.sort((a,b)=>Number(b===selected)-Number(a===selected)||freq[b]-freq[a])
 return '<div class="boxPicker31'+(ids.length>3?' scroll312':'')+'">'+ids.map(i=>{const b=db.boxes[i]
  if(i===skip)return ''
  const amount=action==='src'&&d?.op===0?sum(i===d.src?d.q:d.parts?.[i]||zero()):0
  return '<button data-act="'+action+':'+i+'" aria-pressed="'+(selected===i)+'">'+boxIcon(i)+'<span>'+name(i)+'</span><small>'+money(sum(b.q))+'</small>'+(amount?'<small class="success">＋'+money(amount)+'</small>':'')+'</button>'
 }).join('')+'</div>'
}
function selector31(){
 const title=['收入至','支出自','盤點','轉出自'][d.op]
 return '<div class="boxPrompt"><b>'+title+' · '+name(d.src)+'</b>'+'<small>直接點選下方箱名或圖示</small>'+'</div>'+choose31(d.src)+(d.op===3?'<div class="boxPrompt"><b>轉入至 · '+name(d.dst)+'</b></div>'+choose31(d.dst,'dest',d.src):'')
}
let refreshing31=false
async function refresh31(){
 if(refreshing31)return
 refreshing31=true
 const status=document.createElement('div')
 status.className='refresh31';status.setAttribute('role','status')
 document.body.append(status)
 status.textContent='資料同步中…'
 try{
  if(net)await net.refreshViews()
  if(!db)return
  status.textContent='資料 · '+syncLabel()
  if(!guestMode()&&!maskedDisplay()){
   status.textContent+=' ｜ 天氣 · 更新中'
   await weather()
   if(!db||maskedDisplay())return status.remove()
   const state=weatherLoading?'更新中':weatherText.includes('快取')?'快取':weatherText.includes('°C')?'已取得觀測':'暫缺'
   status.textContent='資料 · '+syncLabel()+' ｜ 天氣 · '+state
  }
 }catch{status.textContent='暫時未能更新，請檢查連線'}
 finally{refreshing31=false;setTimeout(()=>status.remove(),1800)}
}

let reg31,checking31=false,updateState31=''
function versionLabel31(){return 'PersonalOS 5.0'+(updateState31?' · '+updateState31:'')}
function showVersion31(text){
 updateState31=text
 const label=document.getElementById('version31')
 if(label)label.textContent=versionLabel31()
}
function watchVersion31(reg){
 reg31=reg
 const waiting=()=>showVersion31('新版已下載，請先保留草稿，關閉所有 PersonalOS 視窗後再開啟')
 if(reg.waiting)waiting()
 const observe=()=>{
  const worker=reg.installing
  if(worker)worker.addEventListener('statechange',()=>{
   if(worker.state==='installed'&&navigator.serviceWorker.controller)waiting()
  })
 }
 observe()
 reg.addEventListener('updatefound',observe)
}
async function checkVersion31(){
 if(checking31)return
 if(!reg31)return showVersion31(location.protocol==='file:'?'本機試用版':'未能取得更新服務')
 if(!navigator.onLine)return showVersion31('離線中，請連線後重試')
 checking31=true
 showVersion31('檢查中…')
 try{
  await reg31.update()
  if(reg31.waiting)showVersion31('新版已下載，請保留草稿並關閉所有 PersonalOS 視窗後重開')
  else if(reg31.installing)showVersion31('正在下載新版')
  else showVersion31('暫未發現新版本')
 }catch{showVersion31('檢查失敗，請稍後再試')}
 finally{checking31=false}
}
Object.assign(glyph31,{
 shield:'M12 2l8 3v6c0 5-4 9-8 11-4-2-8-6-8-11V5zM8 12l3 3 5-6',
 moon:'M20 15A9 9 0 0 1 9 3a9.5 9.5 0 1 0 11 12z',
 backup:'M5 17a4 4 0 0 1 0-8 7 7 0 0 1 14 0 4 4 0 0 1 0 8M12 21V10m-4 4 4-4 4 4',
 sync:'M20 10a8 8 0 0 0-14-4L3 9m0-5v5h5m-4 5a8 8 0 0 0 14 4l3-3m0 5v-5h-5'
})
function settings31(){
 const icon=(key,tone)=>'<i aria-hidden="true" class="settingIcon31" style="--tone:var(--'+tone+')">'+mark31(key)+'</i>'
 const row=(key,tone,action,label,detail)=>'<button class="line" data-act="open:'+action+'">'+icon(key,tone)+'<span>'+label+'<small>'+detail+'</small></span>'+I('chevron-right')+'</button>'
 const item=(key,tone,action,label,enabled)=>toggle(action,icon(key,tone)+'<span>'+label+'</span>',enabled)
 const block=(title,body)=>'<section><h2>'+title+'</h2><div class="panel">'+body+'</div></section>'
 const account=block('帳戶與同步',row('shield','move','security','登入與安全',net?'擁有人 · 管理登入':'本機試用 · 不連接私人雲端')+row('sync','t','sync','備忘同步與裝置','<span data-status>'+esc(syncLabel())+'</span>'))
 const look=block('外觀與操作',row('settings-2','audit','appearance','外觀與動態',['標準','大','特大'][pref().typeScale||0]+'文字 · '+(reduced.matches?'減少動態':'一般動態'))+item('monitor','move','system','跟隨系統深淺色',pref().theme==='system')+item('moon','audit','dark','深色模式'+(pref().theme==='system'?'<small>手動切換會停止跟隨系統</small>':''),isDark())+row('layout-grid','t','layout','首頁與捷徑','調整常用功能及排列'))
 const features=block('功能設定',row('wallet','t','cashset','現金管理','大額提示 '+money(db.limit||50000)+' · 總儲蓄目標')+row('monitor','move','preferences','展示、借還與備忘','私隱遮罩、訂閱提醒、已完成項目'))
 const data=block('資料管理',row('backup','audit','backup','備份及還原','下載備份或核對還原內容'))
 return '<div class="settings31"><div class="versionHead31"><img alt="" width="48" height="48" src="icon-192.png"><div><strong>PersonalOS</strong><small role="status" id="version31">'+versionLabel31().replace('PersonalOS ','版本 ')+'</small></div>'+(location.protocol==='file:'?'<small>本機試用</small>':btn('update31','檢查更新','link'))+'</div><div class="setGrid31"><div>'+account+features+'</div><div>'+look+data+'</div></div></div>'
}

const boxFilters312=new Map()
function logFilters312(){
 if(!boxFilters312.has(box31))boxFilters312.set(box31,{op:-1,range:0})
 return boxFilters312.get(box31)
}
function boxLog312(){
 const f=logFilters312()
 return '<h2>'+boxIcon(box31)+name(box31)+'</h2>'+buttons(['全部',...cashOps],f.op+1,'logOp')+buttons(['不限時間','本週','本月','今年'],f.range,'logRange')+(cashHistory(undefined,box31,f.op,f.range)||'<p>此箱在所選期間沒有相符紀錄</p>')
}
function source312(i){
 return '<div class="source312">'+boxIcon(i)+'<span>預選保管箱 · '+name(i)+'</span></div>'
}
function comparison312(){
 const start=boundaryWeek()
 if(db.created>start)return '上週末未有紀錄 · '+db.boxes.length+' 個保管箱'
 const diff=total()-at(start)
 return '較上週末 '+(diff>0?'＋':'')+money(diff)
}
function kindPicker312(general){
 return '<div class="kind312" role="group" aria-label="備忘分類"><button id="todo312" data-act="kind31:0" aria-pressed="'+!general+'">待辦</button><button id="kind31" data-act="kind31:1" aria-pressed="'+general+'">一般備忘</button></div>'
}
function memoHint312(g){
 if(!g.hint){
  g.hint=document.createElement('span')
  g.hint.className='hint312'
  g.hint.setAttribute('aria-hidden','true')
  document.body.append(g.hint)
 }
 const r=g.el.parentElement.getBoundingClientRect(),y=g.el.getBoundingClientRect().top
 const right=g.offset>0
 g.hint.textContent=right?(g.el.querySelector('.memoMark.complete')?'還原':'完成'):'編輯'
 Object.assign(g.hint.style,{top:(y+12)+'px',left:(right?r.left+5:r.right-60)+'px',opacity:Math.abs(g.offset)>55?'1':'.65'})
}
let lastUndo312,undoTimer312
function clearUndo312(){
 clearTimeout(undoTimer312)
 lastUndo312=null
 document.getElementById('undo312')?.remove()
}
function offerUndo312(item,originalDone){
 clearUndo312()
 lastUndo312={key:MemoModel.key(item),done:item.done,originalDone}
 const bar=document.createElement('div')
 bar.id='undo312';bar.setAttribute('role','status')
 bar.innerHTML=(item.done?'已完成備忘':'已還原備忘')+btn('undo312','撤銷','link')
 document.body.append(bar)
 undoTimer312=setTimeout(clearUndo312,6000)
}
async function undoMemo312(){
 if(!lastUndo312||dlg.open||busy||page!==3)return
 const old=lastUndo312
 clearUndo312()
 const i=modules.memos.items.findIndex(x=>MemoModel.key(x)===old.key&&x.done===old.done)
 if(i<0)return
 const m=structuredClone(modules.memos)
 m.items[i].done=old.originalDone||0
 if(await submitChange(()=>put('memos',m))){modules.memos=m;render()}
}
document.addEventListener('session-locked',()=>{clearUndo312();boxFilters312.clear();document.querySelector('.refresh31')?.remove();document.querySelector('.hint312')?.remove()})

function skyline32(){
 const towers=[[0,26,26],[29,14,48],[45,29,33],[75,12,51],[89,17,60],[110,23,42],[135,18,29],[156,31,45],[189,14,36],[206,23,46],[232,17,32],[252,20,61],[276,16,47],[296,13,73],[311,18,58],[333,22,41],[360,18,50],[380,25,29]]
 return '<svg class="view" preserveAspectRatio="none" viewBox="0 0 400 195" aria-hidden="true"><circle cx="342" cy="40" r="18" fill="#f4d3a0"/><path fill="#265561" d="M0 119L68 88L114 95L172 64L197 68L246 39L300 82L400 46V147H0Z"/><path fill="#40747a" d="M0 117Q63 64 122 112L188 102 212 86 231 89 315 55 400 96V147H0Z"/><path fill="#092f3d" d="M0 135H400V195H0Z"/>'+towers.map(([x,w,h])=>'<rect x="'+x+'" y="'+(135-h)+'" width="'+w+'" height="'+h+'" fill="#123c49"/>'+Array.from({length:Math.floor(h/8)},(_,i)=>'<path d="M'+(x+3)+' '+(132-i*7)+'h'+(w-6)+'" stroke="'+(i%4===1?'#f4d3a0':'#45707b')+'" stroke-dasharray="2 3"/>').join('')).join('')+'<path fill="#133949" stroke="#8dc3bb" d="M215 135V49L237 72V135M215 49V30M219 53V35M215 49L237 105 215 80 237 72 215 135M354 135V40L357 30H367L370 40V135"/><path d="M0 135H400M180 144h40m7 0h53m12 8h57m-29 10h42m-98 8h40m-32 10h14" stroke="#74b5ac" opacity=".65"/></svg>'
}
