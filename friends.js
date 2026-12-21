let chosen=[]
function friendPicker(){
 const query=val('members'), pool=L().people.map(p=>p.name)
 const options=pool.map((name,i)=>({name,i})).filter(x=>!chosen.includes(x.name)&&x.name.toLocaleLowerCase().includes(query.toLocaleLowerCase()))
 $('#picked').innerHTML=chosen.map((name,i)=>btn('unpick:'+i,esc(name)+' ×','chosen').replace('<button','<button aria-label="移除 '+esc(name)+'"')).join('')
 $('#options').innerHTML=options.map(x=>btn('friend:'+x.i,esc(x.name),'candidate')).join('')+(query&&!pool.includes(query)&&!chosen.includes(query)?btn('newFriend','＋ 新增 '+esc(query),'candidate'):'')
 $('#peopleTotal').textContent='已選 '+chosen.length+' 人'+(layer==='plan'?' · 每月 '+money(chosen.length*cents(val('price'))):' · 另計自己')
}
function chooseFriend(name){
 if(!name||chosen.includes(name)||/[,，、]/.test(name))return failForm('請逐位加入朋友，重名請加暱稱')
 chosen.push(name);$('#members').value='';friendPicker();saveGroup()
}
function splitForm(plan){
 layer=plan?'plan':'split'
 const price=field('price',plan?'每人每月 HK$':'聚餐總額 HK$（包括自己）').replace('<input','<input inputmode="decimal"')
 const period='<div class="schedule">'+[['firstMonth','開始月份',monthKey()],['due','每月提醒日','1']].map(([id,label,v],i)=>'<div><small>'+label+'</small><div>'+btn('periodStep:'+(-1-i),'−').replace('<button','<button aria-label="'+(i?'提醒日提前一天':'上月')+'"')+'<input aria-label="'+label+'" id="'+id+'" value="'+v+'" maxlength="'+(i?2:7)+'" '+(i?'inputmode="numeric"':'')+'>'+btn('periodStep:'+(i+1),'＋').replace('<button','<button aria-label="'+(i?'提醒日延後一天':'下月')+'"')+'</div></div>').join('')+'</div>'
 sheet(plan?'新增每月訂閱':'聚餐夾錢',(plan?field('service','訂閱名稱'):'')+price+(plan?period:'')+'<h2>朋友</h2><div id="picked" class="friends"></div>'+field('members','搜尋朋友或輸入新姓名').replace('<input','<input placeholder="輸入姓名，點選下方朋友加入" enterkeyhint="done" autocomplete="off"')+'<div id="options" class="friends"></div><p id="peopleTotal" aria-live="polite"></p>'+errorSlot,btn(plan?'checkPlan':'checkSplit','核對','primary'))
 friendPicker()
}
function periodStep(i){
 if(Math.abs(i)===2){$('#due').value=Math.max(1,Math.min(31,(Number(val('due'))||1)+Math.sign(i)));return}
 const m=new Date(val('firstMonth')+'-01T00:00:00Z')
 if(!Number.isFinite(+m))return $('#firstMonth').value=monthKey()
 m.setUTCMonth(m.getUTCMonth()+i)
 $('#firstMonth').value=m.toISOString().slice(0,7)
}
document.addEventListener('input',e=>{if(['members','price'].includes(e.target.id)&&$('#picked'))friendPicker()})
document.addEventListener('keydown',e=>{if(e.target.id==='members'&&e.key==='Enter'&&!e.isComposing){e.preventDefault();chooseFriend(val('members'))}})
function recovery(events){
 const lent=events.filter(x=>x.type==='lend').reduce((s,x)=>s+x.amount,0)
 const paid=events.filter(x=>x.type==='receive').reduce((s,x)=>s+x.amount,0)
 const pct=lent?100*paid/lent:0
 return '<div class="recovery"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="43" stroke="var(--soft)"/><circle cx="50" cy="50" r="43" pathLength="100" stroke="var(--in)" stroke-dasharray="'+pct+' 100" transform="rotate(-90 50 50)"/><text x="50" y="55" text-anchor="middle">'+(lent?+pct.toFixed(1)+'%':'—')+'</text></svg><div><small>累計借出</small><b>'+money(lent)+'</b><small>已收回</small><b style="color:var(--in)">'+money(paid)+'</b></div></div>'
}
function saveGroup(){
 if(!['plan','split'].includes(layer)||!$('#members'))return
 const values=Object.fromEntries([...dlg.querySelectorAll('input')].map(e=>[e.id,e.value]))
 L()[layer+'Draft']={values,names:chosen.slice()}
 saveDraftModule('loans')
}
function openGroup(kind){
 form=null;chosen=[]
 const draft=L()[kind+'Draft']
 splitForm(kind==='plan')
 if(!draft)return
 chosen=draft.names.slice()
 for(const el of dlg.querySelectorAll('input'))el.value=draft.values[el.id]??el.value
 friendPicker()
}
document.addEventListener('input',e=>{if(dlg.contains(e.target))saveGroup()})

function reminderDate(plan,month=monthKey()){
 const last=new Date(Date.UTC(+month.slice(0,4),+month.slice(-2),0)).getUTCDate()
 return month+'-'+String(Math.min(plan.due,last)).padStart(2,'0')
}
function planList(){
 const groups=new Map()
 L().plans.forEach((p,i)=>{
  const title=p.title.trim()
  if(!groups.has(title))groups.set(title,[])
  groups.get(title).push({p,i})
 })
 if(!groups.size)return '<p class="info">新增訂閱後，可以逐個朋友核對應收、實收同預繳月份。</p>'
 return '<small>截至本月累計尚欠，已包括過往短付。</small>'+[...groups].map(([title,group])=>{
  const due=group.reduce((s,{p})=>s+cumulativeDue(p),0)
  return '<h2>'+esc(title)+'<small>'+group.length+' 人</small></h2>'+line('累計尚欠',money(due))+btn('addMembers:'+group[0].i,'＋ 加入朋友','link')+group.map(({p,i})=>{
   const hint=p.until&&p.until<monthKey()?p.until+' 已結束':p.from>monthKey()?'由 '+p.from+' 開始':planDue(p,monthKey())>0?'提醒 '+reminderDate(p):'本月已清'
   return line(personName(p.person)+'<small>'+hint+' · 每月 '+money(subscriptionRate(p,monthKey())||p.rate)+'</small>',money(cumulativeDue(p)),'subscription:'+i)
  }).join('')
 }).join('')
}
function planDetail(i){
 const p=L().plans[i],month=selectedMonth(),due=planDue(p,month),rate=subscriptionRate(p,month),active=rate>0
 const paid=p.payments.filter(x=>x.month===month&&!x.waive).reduce((s,x)=>s+x.amount,0)
 const waived=rate-due-paid
 const prev='<div class="flex">'+btn('earlier:'+i,'上月','link')+btn('currentMonth:'+i,month,'link')+btn('later:'+i,'下月','link')+'</div>'
 const detail=active?line('應收',money(rate))+line('實收','<span class="success">'+money(paid)+'</span>')+(waived?line('已豁免',money(waived)):'')+line('所選月份尚欠',money(due))+track((rate-due)/rate*100):p.until&&month>p.until?'<p class="info">訂閱已於 '+esc(p.until)+' 結束</p>':'<p class="info">未到開始月份 '+esc(p.from)+'</p>'
 const history=p.payments.map((x,j)=>line(esc(x.month)+' '+(x.waive?'豁免':'實收')+'<small>'+time(x.at)+'</small>',money(x.amount),'fixFee:'+i+'-'+j)).join('')
 const changes=(p.changes||[]).map(x=>line(esc(x.month)+' 更正'+(x.waive?'豁免':'收款')+'<small>'+time(x.at)+'</small>',money(x.before)+' → '+money(x.after))).join('')
 return prev+monthStrip(i,p,month)+detail+line('截至本月累計尚欠',money(cumulativeDue(p)))+(active?field('fee','收款 HK$（多付抵扣往後月份）').replace('<input','<input inputmode="decimal"'):'')+errorSlot+btn('planSettings:'+i,'管理月費及提醒','link')+'<h2>收款紀錄</h2>'+(history||'<small>未有收款</small>')+(changes?'<h2>更正紀錄</h2>'+changes:'')
}
function feeCorrection(arg,value){
 const [i,j]=arg.split('-').map(Number),p=L().plans[i],x=p.payments[j]
 layer='feeCorrection';editingPlan=i
 const draft=fieldDraft()
 if(value===undefined&&draft?.paymentAt===String(x.at)&&draft.paymentMonth===x.month)value=draft.replacement
 sheet('更正'+(x.waive?'豁免':'收款'),line(esc(p.title),personName(p.person))+line(x.month+' 原額',money(x.amount))+field('replacement','更正為 HK$ · 輸入 0 撤回此項',value??(x.amount/100).toFixed(2)).replace('<input','<input inputmode="decimal"')+'<p class="info">只更正此筆紀錄。其他月份及現金庫存維持不變。</p>'+errorSlot,btn('returnPlan:'+i,'返回','secondary')+btn('reviewFee:'+arg,'核對更正','primary'))
}
function reviewCorrection(arg){
 const [i,j]=arg.split('-').map(Number),next=structuredClone(L()),p=next.plans[i],x=p.payments[j]
 const raw=val('replacement'),n=cents(raw)
 if(!/^\d{1,8}(\.\d{1,2})?$/.test(raw)||n===x.amount||n>x.amount+planDue(p,x.month))return failForm('請輸入不同金額，總額不能超過該月應付。')
 if(p.inputDrafts)delete p.inputDrafts.correction
 p.changes??=[]
 p.changes.unshift({month:x.month,before:x.amount,after:n,waive:x.waive===true,at:now(),originalTime:x.at})
 const before=x.amount
 if(n)x.amount=n
 else p.payments.splice(j,1)
 proposal=next;layer='loanreview';reviseProposal=()=>feeCorrection(arg,raw)
 sheet('核對訂閱更正',line(esc(p.title),personName(p.person))+line(x.month+(x.waive?' 豁免':' 實收'),money(before)+' → '+money(n))+line('該月尚欠',money(planDue(p,x.month)))+errorSlot,btn('revise','返回','secondary')+btn('saveLoan','確認更正','primary'))
}

function peopleForLoans(out){
 return [...new Set([...L().events.map(e=>e.person),...L().people.map((_,i)=>i)])].filter(i=>out||remaining(i)>0)
}
function loanFriends(out,query=''){
 const filter=query.trim().toLocaleLowerCase()
 const list=peopleForLoans(out).filter(i=>L().people[i].name.toLocaleLowerCase().includes(filter))
 if(!list.length)return '<small>'+(filter?'未有相符朋友':out?'輸入姓名即可新增朋友。':'目前未有待收款項。')+'</small>'
 const selected=list.includes(form.id)&&!filter
 const ids=selected?[form.id,...list.filter(i=>i!==form.id)].slice(0,3):list.slice(0,3)
 return ids.map(i=>'<button data-act="choose:'+i+'" aria-pressed="'+(form.id===i)+'"><b>'+personName(i)+'</b><small>'+money(remaining(i))+'</small></button>').join('')
}
function allLoanFriends(){
 const out=form.type==='lend'
 layer='loanFriends'
 sheet(out?'選擇朋友':'選擇還款人','<input id="friendSearch" type="search" placeholder="搜尋姓名或暱稱" aria-label="搜尋姓名或暱稱"><div id="friendResults"></div>',btn('returnLoan','返回輸入','secondary'))
 searchLoanFriends()
}
function searchLoanFriends(){
 const q=val('friendSearch').toLocaleLowerCase()
 $('#friendResults').innerHTML=peopleForLoans(form.type==='lend').filter(i=>L().people[i].name.toLocaleLowerCase().includes(q)).map(i=>line(personName(i),money(remaining(i)),'choose:'+i)).join('')||'<small>找不到相符朋友</small>'
}
function allocated(){
 return debts(form.id).filter(x=>form.ids.includes(x.id)).reduce((s,x)=>s+debt(x),0)
}
function allocationList(){
 const items=debts(form.id).filter(debt)
 if(form.id===undefined)return ''
 const rows=items.map(x=>{
  const rank=form.ids.indexOf(x.id)+1
  return '<button class="line allocate" aria-pressed="'+!!rank+'" data-act="allocate:'+x.id+'"><i>'+(rank||'')+'</i><span>'+esc(x.title)+'<small>'+time(x.at)+'</small></span><b>'+money(debt(x))+'</b></button>'
 }).join('')
 return '<h2>'+personName(form.id)+'<small>按選取次序扣減</small></h2><div class="selectDebts">'+(rows||'<small>款項已收清</small>')+'</div><div class="flex selectedDebt"><small>已選 '+form.ids.length+' 筆 · '+money(allocated())+'</small>'+(form.ids.length?btn('fullDebt','填入全額','link'):'')+'</div>'
}
document.addEventListener('input',e=>{
 if(e.target.id==='friendSearch')searchLoanFriends()
 if(e.target.id==='who'&&$('#loanWho')){
  if(e.target.value!==L().people[form.id]?.name)delete form.id
  $('#loanWho').innerHTML=loanFriends(true,e.target.value)
 }
})

// Retain original charges when a service changes its price.
const validMonth=s=>/^(19|20)\d\d-(0[1-9]|1[012])$/.test(s)
const monthNumber=s=>Number(s.slice(0,4))*12+Number(s.slice(5))-1
const monthFromNumber=i=>Math.floor(i/12)+'-'+String(1+i%12).padStart(2,'0')
function subscriptionRate(p,month){
 if(month<p.from||p.until&&month>p.until)return 0
 let rate=p.rate
 for(const record of p.rates||[])if(record.month<=month)rate=record.rate
 return rate
}
function totalCharges(p,month){
 const end=Math.min(monthNumber(month),p.until?monthNumber(p.until):Infinity)
 let start=monthNumber(p.from),rate=p.rate,total=0
 if(end<start)return 0
 for(const event of p.rates||[]){
  const boundary=monthNumber(event.month)
  if(boundary>end)break
  total+=rate*(boundary-start)
  start=boundary;rate=event.rate
 }
 return total+rate*(end-start+1)
}
function addMembers(i){
 const p=L().plans[i]
 if(L().planDraft){
  layer='newMembers'
  return sheet('已有未完成訂閱','請先完成或放棄新增訂閱草稿。',btn('plans','返回','secondary')+btn('plan','繼續草稿','primary'))
 }
 openGroup('plan')
 $('#service').value=p.title
 $('#price').value=((subscriptionRate(p,monthKey())||p.rate)/100).toFixed(2)
 $('#firstMonth').value=p.from>monthKey()?p.from:monthKey()
 $('#due').value=p.due
 friendPicker();saveGroup()
}
function planSettings(i,values){
 const p=L().plans[i],start=monthKey()<p.from?p.from:monthKey()
 editingPlan=i;layer='planSettings'
 const changes=(p.history||[]).map(e=>'<p><small>'+time(e.at)+'</small>'+esc(e.summary)+'</p>').join('')
 const amount=subscriptionRate({...p,until:null},start)
 sheet('管理訂閱',line(personName(p.person),'由 '+p.from+' 開始')+field('planTitle','服務名稱',p.title)+
  '<div class="schedule"><div>'+field('effective','月費生效月份',start)+'</div><div>'+field('planRate','每人每月 HK$',(amount/100).toFixed(2)).replace('<input','<input inputmode="decimal"')+'</div></div>'+
  '<div class="schedule"><div>'+field('planDay','每月提醒日',p.due).replace('<input','<input inputmode="numeric"')+'</div><div>'+field('lastMonth','最後月份（可留空）',p.until||'').replace('<input','<input placeholder="YYYY-MM"')+'</div></div>'+
  '<small>月費只由指定月份開始生效。最後月份仍會計算應付，留空表示繼續訂閱。</small>'+errorSlot+(changes?'<h2>更改紀錄</h2>'+changes:''),
  btn('returnPlan:'+i,'返回','secondary')+btn('checkTerms:'+i,'核對修改','primary'))
 if(values){for(const el of dlg.querySelectorAll('input'))el.value=values[el.id]}
 else setSavedFields()
}
function reviewTerms(i){
 const next=structuredClone(L()),p=next.plans[i]
 const fields=Object.fromEntries([...dlg.querySelectorAll('input')].map(el=>[el.id,el.value.trim()]))
 const {planTitle:title,effective:month,lastMonth:until,planDay}=fields,rate=cents(fields.planRate)
 if(!title||!validMonth(month)||month<p.from||!rate||!/^([1-9]|[12]\d|3[01])$/.test(planDay))return failForm('請核對服務名稱、月費、生效月份及提醒日。')
 if(next.plans.some((x,j)=>i!==j&&x.person===p.person&&x.title.trim().toLowerCase()===title.toLowerCase()))return failForm('這位朋友已有同名服務。')
 if(until&&(!validMonth(until)||until<p.from||p.payments.some(x=>x.month>until)))return failForm('最後月份不能早於開始月份或已入帳月份。')
 const before=subscriptionRate({...p,until:null},month),updates=[]
 if(rate!==before){
  if(month<monthKey()||until&&month>until)return failForm('新月費須由本月或之後的有效訂閱月份開始。')
  p.rates=[...(p.rates||[]).filter(x=>x.month!==month),{month,rate}].sort((x,y)=>x.month.localeCompare(y.month))
  if(p.payments.some(x=>planDue(p,x.month)<0))return failForm('新月費低於已收金額，請先核對已收月份。')
  updates.push(month+' 起 '+money(before)+' → '+money(rate))
 }
 if(title!==p.title)updates.push(p.title+' → '+title)
 if(+planDay!==p.due)updates.push('每月提醒 '+p.due+' 日 → '+planDay+' 日')
 if(until!==(p.until||''))updates.push('最後月份 '+(p.until||'未設定')+' → '+(until||'繼續訂閱'))
 if(!updates.length)return failForm('暫時未有修改。')
 p.title=title;p.due=Number(planDay)
 if(until)p.until=until;else delete p.until
 if(p.inputDrafts)delete p.inputDrafts.terms
 p.history??=[];p.history.unshift({at:now(),summary:updates.join('、')})
 proposal=next;layer='loanreview';reviseProposal=()=>planSettings(i,fields)
 sheet('核對訂閱修改',line(esc(title),personName(p.person))+updates.map(x=>'<p>'+esc(x)+'</p>').join('')+line('截至本月尚欠',money(cumulativeDue(p)))+errorSlot,btn('revise','返回修改','secondary')+btn('saveLoan','確認修改','primary'))
}
