// Shared 3.1 presentation helpers. Existing boxes retain their original IDs.
const glyph31={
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
function finance31(){
 const fees=L().plans.reduce((s,p)=>s+Math.max(0,cumulativeDue(p)),0)
 return '<div class="finance31">'+[['保管箱',db.boxes.length,'page:1'],['借出未收',outstanding(),'page:2'],['訂閱待收',fees,'plans']].map(([label,n,k])=>btn(k,'<small>'+label+' ›</small><b>'+(k==='page:1'?n+' 個':money(n).replace('HK$ ','$'))+'</b>')).join('')+'</div>'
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
 '<h2>結餘走勢</h2>'+buttons(['30 日','90 日','全部'],span31,'boxSpan')+balancePlot(cashSnapshotSeries(i,now()-period*day),'box')+estimate(i,period)+'<h2>最近紀錄</h2>'+(history||'<small>本箱暫無交易</small>')+'</section></div>'
}
function monthStrip(i,p,month){
 const from=Math.max(monthNumber('1900-01'),Math.min(monthNumber('2099-07'),monthNumber(month)-2))
 return '<div class="monthStrip">'+Array.from({length:6},(_,j)=>{
 const m=monthFromNumber(from+j),rate=subscriptionRate(p,m),n=planDue(p,m)
 const label=!rate?(p.until&&m>p.until?'已結束':'未生效'):n<=0?'已清':n<rate?'部分':'未付'
 return '<button data-act="feeMonth:'+m+'" aria-pressed="'+(month===m)+'" aria-label="'+m+' '+label+'">'+Number(m.slice(5))+'月<small>'+label+'</small></button>'
 }).join('')+'</div>'
}

let showWatch31=false
function setKind31(general){
 const b=$('#kind31')
 b.setAttribute('aria-pressed',general)
 b.textContent=general?'一般備忘 ⇄':'待辦 ⇄'
}
function choose31(selected,action='src',skip=-1){
 return '<div class="boxPicker31">'+db.boxes.map((b,i)=>{
  if(i===skip)return ''
  const amount=action==='src'&&d?.op===0?sum(i===d.src?d.q:d.parts?.[i]||zero()):0
  return '<button data-act="'+action+':'+i+'" aria-pressed="'+(selected===i)+'">'+boxIcon(i)+'<span>'+name(i)+'</span><small>'+money(sum(b.q))+'</small>'+(amount?'<small class="success">＋'+money(amount)+'</small>':'')+'</button>'
 }).join('')+'</div>'
}
function selector31(){
 const title=d.op?'支出自':'收入至'
 return '<div class="boxPrompt"><b>'+title+' · '+name(d.src)+'</b>'+btn('pick:0','全部保管箱 ›','link')+'</div>'+choose31(d.src)
}
let refreshing31=false
async function refresh31(){
 if(refreshing31)return
 refreshing31=true
 const status=document.createElement('div')
 status.className='refresh31';status.setAttribute('role','status')
 document.body.append(status)
 status.textContent='更新中…'
 try{
  if(net)await net.refreshViews()
  if(!db)return
  if(!guestMode())weather()
  status.textContent=syncLabel()
 }catch{status.textContent='暫時未能更新，請檢查連線'}
 finally{refreshing31=false;setTimeout(()=>status.remove(),1800)}
}
