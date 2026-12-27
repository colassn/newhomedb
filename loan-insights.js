// Loan views operate solely on the loans event book. Subscriptions are reported
// separately and never contribute to the balance of a loan or a cash box.
let peopleFilter=0,peopleQuery='',entryFilter=0,entryMonth='',analysisEnd='',insightMode=0
const selectedLoanMonths=new Map()
let entryLimit=40,personLimit=40
const loanFilter=(cmd,options,index)=>'<div class="loanFilters" role="group" aria-label="篩選">'+options.map((title,i)=>'<button aria-pressed="'+(index===i)+'" data-act="'+cmd+':'+i+'">'+title+'</button>').join('')+'</div>'
const loanTabs=()=>buttons(['總覽','人物','紀錄','分析'],loanTab,'loantab').replace('class="tabs"','class="tabs loanTabs"')
const loanResume=()=>L().draft?btn('resumeLoan','繼續借還款草稿','line'):''
function loanActions(){
 const actions=[['lend','借出','hand-coins','move'],['receive','收款','coins','in'],['split','夾錢','splitBill','audit'],['plans','訂閱','repeat','amber']]
 return '<div class="ops actionLine">'+actions.map(([key,title,icon,tone])=>`<button data-act="${key}" style="--tone:var(--${tone})"><i>${mark31(icon)}</i>${title}</button>`).join('')+'</div>'
}
function loanLead(events,due,label,caption){
 let lent=0,paid=0
 for(const e of events){if(e.type==='lend')lent+=e.amount;else paid+=e.amount}
 const percent=lent?Math.min(100,100*paid/lent):0
 return `<div class="ledgerHead loanHead"><div class="flex"><b>${label}</b><span>${caption}</span></div>
 <div class="loanFocus5">${loanValue(due)}
 ${lent?'<'+'div class="progress5" style="--paid:'+percent+'%" aria-label="已收回 '+Math.round(percent)+'%"><b>'+Math.round(percent)+'%</b><small>已收回</small></div>':''}</div>
 <div class="paidTrack"><i style="width:${percent}%"></i></div>
 <div class="loanPosition"><span>借出 ${money(lent)}</span><span>已收 ${money(paid)}${lent?' · '+(+percent.toFixed(1))+'%':''}</span></div></div>`
}
let personOrder=0
function borrower({p,id,due,open,latest,earliest}){
 const nick=[p.nickname,p.nick].find(x=>typeof x==='string'&&x.trim()&&x!==p.name)
 const title=personName(id)+(nick?' · '+esc(nick):'')
 const badge=esc(Array.from(nick||p.name).slice(0,1).join(''))
 const dateHint=open?'最早 '+date(earliest):latest?'最近 '+date(latest):'未有往來'
 return btn('person:'+id,`<i aria-hidden="true" style="--hue:${palettes[id%palettes.length]}">${badge}</i>
  <span>${title}<small>${open?open+' 筆未清':'沒有欠款'} · ${dateHint}</small></span><b>${money(due)}</b>${I('chevron-right')}`,'borrower')
}
function loanValue(v){return '<strong class="big"><span>HK$</span> '+money(v).slice(4)+'</strong>'}
function debtShares(){
 const total=outstanding()
 const people=listPeople().sort((a,b)=>b[2]-a[2])
 if(!people.length)return '<h2>尚欠分布</h2><small>目前沒有未還款項</small>'
 return '<h2>尚欠分布<small>'+people.length+' 人</small></h2>'+people.map(([,i,n])=>{
  const percent=n/total*100
  const fraction=percent<.1?'低於 0.1%':+percent.toFixed(1)+'%'
  return '<button class="debtShare" data-act="person:'+i+'"><span>'+personName(i)+'</span><b>'+money(n)+'</b>'+I('chevron-right')+track(percent)+'<small>'+fraction+'</small></button>'
 }).join('')
}
function peopleRows(){
 const query=peopleQuery.trim().toLocaleLowerCase()
 const rows=loanPositions().filter(({p,due})=>{
  if(!matchesPerson(p,query))return false
  return !peopleFilter||(peopleFilter===1?due>0:due===0)
 })
 rows.sort((a,b)=>personOrder?b.due-a.due||b.latest-a.latest:b.latest-a.latest)
 return rows.map(borrower).join('')||'<p class="emptyLabel">'+(L().people.length?'找不到相符人物，請試試其他姓名或篩選條件。':'新增借出、夾錢或訂閱後，朋友會顯示在這裡。')+'</p>'
}
function peopleView(){
 const search='<input type="search" autocomplete="off" aria-label="搜尋借還人物" id="peopleQuery" placeholder="搜尋姓名或暱稱" value="'+esc(peopleQuery)+'">'
 return '<section><h2>往來人物 · '+L().people.length+btn('personOrder',mark31('swap')+(personOrder?'待收金額':'最近往來'),'link')+'</h2>'+search+loanFilter('peopleFilter',['全部','尚欠','沒有欠款'],peopleFilter)+'<div id="peopleRows">'+peopleRows()+'</div></section>'+
  '<section>'+loanLead(L().events,outstanding(),'借出待收',listPeople().length+' 人未清')+loanActions()+'</section>'
}
document.addEventListener('input',e=>{
 if(e.target.id==='peopleQuery'){peopleQuery=e.target.value;$('#peopleRows').innerHTML=peopleRows()}
})
document.addEventListener('session-locked',()=>{
 personOrder=peopleFilter=entryFilter=insightMode=0
 peopleQuery=entryMonth=analysisEnd=''
 entryLimit=personLimit=40
 selectedLoanMonths.clear()
})
function loanEventRows(events,limit=events.length,action=''){
 const sorted=[...events].sort((a,b)=>b.at-a.at)
 const visible=sorted.slice(0,limit)
 const indices=new Map(visible.map(e=>[e,-1]))
 let missing=indices.size
 for(const [index,e] of L().events.entries()){
  if(!missing)break
  if(indices.has(e)){indices.set(e,index);missing--}
 }
 const rows=visible.map(e=>{
  const out=e.type==='lend'
  return line(personName(e.person)+' · '+esc(e.title)+'<small>'+time(e.at)+' · '+(out?'借出':'收回')+'</small>',
   '<span style="color:var(--'+(out?'out':'in')+')">'+(out?'− ':'+ ')+money(e.amount)+'</span>','loanEntry:'+indices.get(e))
 }).join('')
 const extra=events.length-visible.length
 return rows+(extra&&action?btn(action,'更多紀錄 · 還有 '+extra+' 筆','line link'):'')
}
function entriesView(){
 const items=L().events.filter(e=>(!entryMonth||monthKey(e.at)===entryMonth)&&(!entryFilter||e.type===(entryFilter===1?'lend':'receive')))
 const month=btn('entryMonths',(entryMonth||'所有月份')+I('chevron-right'),'link')
 const rows=items.length?loanEventRows(items,entryLimit,'moreEntries'):'<p class="info">這個範圍暫無往來紀錄。</p>'
 return '<section><h2>往來紀錄'+month+'</h2>'+loanFilter('entryFilter',['全部','借出','收回'],entryFilter)+
  '<small>'+items.length+' 筆</small>'+rows+'</section><section><h2>篩選合計</h2>'+loanSummary(items)+loanActions()+'</section>'
}
function entryMonths(){
 const months=[...new Set(L().events.map(e=>monthKey(e.at)))].sort().reverse()
 layer='entryMonths'
 sheet('選擇月份',[...[''],...months].map(m=>line(m||'所有月份',entryMonth===m?'已選取':'','entryMonth:'+m)).join(''),btn('finish','取消','secondary'))
}
function loanEntry(i){
 const e=L().events[i]
 if(!e)return
 const lent=e.type==='lend'
 const header='<small>'+personName(e.person)+' · '+time(e.at)+'</small><div class="amount" style="color:var(--'+(lent?'out':'in')+')">'+(lent?'− ':'+ ')+money(e.amount)+'</div><p>'+esc(e.title)+'</p>'
 const body=lent?line('已收回',money(e.paid))+line('這筆尚欠',money(debt(e)))+track(100*e.paid/e.amount)+'<h2>分期紀錄</h2>'+
  (e.paid?L().events.flatMap(other=>(other.parts||[]).filter(p=>p.id===e.id).map(p=>line(time(other.at),money(p.amount)))).join(''):'<small>還未收到還款。</small>'):
  '<h2>指定還款次序</h2>'+e.parts.map((part,j)=>{
   const orig=L().events.find(x=>x.type==='lend'&&x.id===part.id)
   return line((j+1)+'　'+esc(orig?.title||'原借款')+'<small>'+time(orig?.at||part.at||e.at)+'</small>',money(part.amount))
  }).join('')
 const personButton=sub==='person'?btn('finish','完成','secondary'):btn('entryFriend:'+e.person,'人物明細','secondary')
 const repay=lent&&debt(e)>0?btn('repayEntry:'+i,'收這一筆','primary green'):''
 layer='loanEntry'
 sheet(lent?'借出明細':'收款明細',header+body,personButton+repay)
}
function collectEntry(i){
 const event=L().events[i]
 if(!event||event.type!=='lend'||debt(event)<=0)return
 if(L().draft){
  layer='recover'
  return sheet('未完成的借還草稿','請先處理原來的草稿。',btn('finish','取消','secondary')+btn('resumeLoan','繼續草稿','primary'))
 }
 form={type:'receive',id:event.person,ids:[event.id],sum:'',title:''}
 loanForm('receive')
 saveForm()
}
function sixMonths(events,end=monthKey()){
 const index=monthNumber(end),rows=Array.from({length:6},(_,j)=>[monthFromNumber(index+j-5),0,0])
 for(const e of events){
  const row=rows[monthNumber(monthKey(e.at))-index+5]
  if(row)row[e.type==='lend'?1:2]+=e.amount
 }
 return rows
}
function flowKey(){
 return sub==='person'?'person-'+person:loanTab===3?'analysis':'overview'
}
function monthlyFlow(events,end=monthKey(),title='近半年往來'){
 const data=sixMonths(events,end)
 const pos=data.findIndex(x=>x[0]===selectedLoanMonths.get(flowKey()))
 const index=pos<0?5:pos
 const max=Math.max(1,...data.flatMap(x=>x.slice(1)))
 const bars=data.map(([m,a,b],i)=>'<button data-act="readMonth:'+i+'" aria-label="'+m+' 借出 '+money(a)+' 收回 '+money(b)+'" aria-pressed="'+(i===index)+'"><span><i style="height:'+100*a/max+'%"></i><i style="height:'+100*b/max+'%"></i></span>'+Number(m.slice(5))+'月</button>').join('')
 return '<h2>'+title+'</h2><div class="flowLegend"><small style="color:var(--out)">● 借出</small><small style="color:var(--in)">● 收回</small></div><div class="flowPlot" data-end="'+end+'">'+bars+'</div><div id="monthDetail" aria-live="polite">'+monthDetail(data[index])+'</div>'
}
function monthDetail([m,a,b]){
 return '<div class="loanMonthData"><small>'+m+'</small><span>借出 <b>'+money(a)+'</b></span><span>收回 <b>'+money(b)+'</b></span></div>'
}
function readMonth(i){
 const chart=$('.flowPlot')
 if(!chart)return
 const events=L().events.filter(e=>sub!=='person'||e.person===person)
 const row=sixMonths(events,chart.dataset.end)[i]
 if(!row)return
 selectedLoanMonths.set(flowKey(),row[0])
 chart.querySelectorAll('button').forEach((el,j)=>el.setAttribute('aria-pressed',String(i===j)))
 $('#monthDetail').innerHTML=monthDetail(row)
}
function loanPeriod(events,end){
 const last=monthNumber(end),first=monthFromNumber(last-5)
 const start=Date.parse(first+'-01T00:00:00+08:00')
 const until=Math.min(now(),Date.parse(monthFromNumber(last+1)+'-01T00:00:00+08:00')-1)
 const sorted=events.filter(e=>e.at<=until).sort((a,b)=>a.at-b.at)
 let amount=0,opening=0,lent=0,paid=0
 const points=[]
 for(const e of sorted){
  const out=e.type==='lend'
  amount+=out?e.amount:-e.amount
  if(e.at<start){opening=amount;continue}
  if(out)lent+=e.amount
  else paid+=e.amount
  if(!points.length)points.push({t:start-1,v:opening})
  if(points.at(-1).t===e.at)points.at(-1).v=amount
  else points.push({t:e.at,v:amount})
 }
 if(!points.length&&opening)points.push({t:start-1,v:opening})
 if(points.length&&points.at(-1).t<until)points.push({t:until,v:amount})
 return {first,opening,amount,lent,paid,points:points.reverse(),months:sixMonths(events,end)}
}
function loanMonthlyTable(period){
 let closing=period.opening
 const rows=period.months.map(([month,lent,paid])=>{
  closing+=lent-paid
  return '<div class="loanTableRow"><b>'+month+'</b><span>借出 '+money(lent)+'</span><span>收回 '+money(paid)+'</span><strong>期末 '+money(closing)+'</strong></div>'
 })
 return '<h2>逐月對照</h2>'+rows.reverse().join('')
}
function analysisView(){
 const events=L().events
 const end=analysisEnd||monthKey(),period=loanPeriod(events,end)
 const previous=events.some(e=>monthKey(e.at)<period.first)
 const next=end<monthKey()
 const step=(n,available)=>'<button data-act="loanWindow:'+n+'" aria-label="'+(n<0?'上六個月':'下六個月')+'" '+(available?'':'disabled')+'>'+I('chevron-right')+'</button>'
 const window='<div class="loanWindow">'+step(-1,previous)+'<b>'+period.first+' 至 '+end+'</b>'+step(1,next)+'</div>'
 const options=loanFilter('insightMode',['走勢圖','每月圖示格'],insightMode)
 const title=end===monthKey()?'尚未收回':'期末尚欠'
 const difference=period.lent-period.paid
 const change=(difference>0?'+ ':'')+money(difference)
 const headline='<small>'+title+'</small>'+loanValue(period.amount)+'<small>期內尚欠變化　'+change+'</small>'
 const total='<div class="periodSums">'+line('期初尚欠',money(period.opening))+line('借出','<span style="color:var(--out)">− '+money(period.lent)+'</span>')+line('收回','<span style="color:var(--in)">+ '+money(period.paid)+'</span>')+'</div>'
 const plot=period.points.length>1?balancePlot(period.points,'loans'):'<p class="info">這段期間沒有未清款項或往來紀錄。</p>'
 const main=insightMode?loanMonthlyTable(period):'<h2>尚欠走勢</h2>'+plot
 const compare=insightMode?'':monthlyFlow(events,end,'每月借出與收回')
 const plans=L().plans.map((p,i)=>[p,i]).filter(([p])=>subscriptionRate(p,monthKey())>0)
 const fees=plans.map(([p,i])=>line(esc(p.title)+' · '+personName(p.person),money(planDue(p,monthKey())),'subscription:'+i)).join('')
 return '<section>'+window+headline+options+main+'</section><section>'+compare+total+debtShares().replace('尚欠分布','目前尚欠分布')+'<h2>本月訂閱尚欠</h2>'+(fees||'<small>本月沒有生效中的訂閱。</small>')+loanActions()+'</section>'
}
function loans(){
 function overview(){
  const rows=loanPositions().filter(x=>x.due>0).sort((a,b)=>b.due-a.due||b.latest-a.latest)
  const people=rows.slice(0,5).map(borrower).join('')||'<p class="emptyLabel">目前沒有未清借款</p>'
  const events=L().events
  const chart=events.length?'<h2>近半年待收走勢</h2>'+balancePlot(loanPeriod(events,monthKey()).points,'loans'):''
  return `<section>${loanLead(events,outstanding(),'借出待收',rows.length+' 人未清')}${loanActions()}
   <h2>待收對象${btn('financeLoans','全部 '+rows.length+' 人'+I('chevron-right'),'link')}</h2>${people}
   </section><section><h2>最近往來${btn('loantab:2','全部紀錄'+I('chevron-right'),'link')}</h2>
   ${loanEventRows(events.slice(0,4))||'<p class="emptyLabel">暫無往來紀錄</p>'}
   ${events.length?monthlyFlow(events):''}${chart}</section>`
 }
 return loanTabs()+loanResume()+'<div class="columns loanBody">'+[overview,peopleView,entriesView,analysisView][loanTab]()+'</div>'
}
function personPage(){
 const events=L().events.filter(x=>x.person===person)
 const payments=new Map(),index=new Map()
 L().events.forEach((e,i)=>{
  if(e.person!==person)return
  index.set(e,i)
  for(const p of e.parts||[]){
   if(!payments.has(p.id))payments.set(p.id,[])
   payments.get(p.id).push({i,at:e.at,amount:p.amount})
  }
 })
 const open=debts(person).filter(debt)
 const steps=open.map(x=>{
  const pct=100*x.paid/x.amount
  const parts=(payments.get(x.id)||[]).map(p=>line(time(p.at),money(p.amount),'loanEntry:'+p.i)).join('')
  const row=line(esc(x.title)+'<small>'+time(x.at)+' · 原額 '+money(x.amount)+'</small>',money(debt(x)),'loanEntry:'+index.get(x))
  return '<div class="progressLoan">'+row+track(pct)+'<div class="flex"><small>已還 '+pct.toFixed(1)+'%</small>'+btn('repayEntry:'+index.get(x),'收這一筆','link')+'</div>'+parts+'</div>'
 }).join('')
 const actions='<div class="flex personOps">'+btn('lend:'+person,'新增借出','secondary')+(open.length?btn('receive:'+person,'收款','primary'):'')+'</div>'
 const plans=L().plans.map((p,i)=>p.person===person?line(esc(p.title),money(cumulativeDue(p)),'subscription:'+i):'').join('')
 return '<div class="columns loanBody"><section>'+loanLead(events,remaining(person),personName(person),'借出待收')+actions+
  '<h2>未清明細<small>'+open.length+' 筆</small></h2>'+(steps||'<p class="emptyLabel">此人目前沒有未清借款。</p>')+(plans?'<h2>訂閱待收</h2>'+plans:'')+
  '</section><section><h2>全部往來</h2>'+(loanEventRows(events,personLimit,'morePerson')||'<small>沒有往來紀錄。</small>')+(events.length?monthlyFlow(events):'')+'</section></div>'
}
function setLoanFilter(type,i){
 const active=type==='peopleFilter'?peopleFilter:type==='entryFilter'?entryFilter:insightMode
 if(active===i)return
 if(type==='peopleFilter')peopleFilter=i
 else if(type==='entryFilter'){entryFilter=i;entryLimit=40}
 else insightMode=i
 const focus=document.activeElement?.closest('.loanFilters')
 render()
 revealSelection($('#peopleRows')||$('.loanBody'),i-active)
 if(focus)document.querySelector('[data-act="'+type+':'+i+'"]')?.focus({preventScroll:true})
}
function moveLoanWindow(i){
 const current=monthNumber(analysisEnd||monthKey())
 const next=Math.min(monthNumber(monthKey()),current+i*6)
 if(current===next||next<current&&!L().events.some(e=>monthNumber(monthKey(e.at))<current-5))return
 analysisEnd=next===monthNumber(monthKey())?'':monthFromNumber(next)
 render()
}
