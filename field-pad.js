// The numeric, month and day pickers reuse the current sheet. Its actual form
// nodes are held while picking so search text, selections and scroll survive.
let activePad=null
const padFields={
 price:['amount','金額'],fee:['amount','訂閱收款'],planRate:['amount','每人每月'],replacement:['amount','更正金額'],
 goal:['amount','儲蓄目標'],limit:['amount','大額提示門檻'],
 firstMonth:['month','開始月份'],effective:['month','月費生效月份'],lastMonth:['month','最後月份'],
 due:['day','每月提醒日'],planDay:['day','每月提醒日']
}
function preparePadFields(root){
 for(const field of root.querySelectorAll('input')){
  if(!Object.hasOwn(padFields,field.id))continue
  field.inputMode='none'
  field.dataset.picker=padFields[field.id][0]
  field.setAttribute('aria-haspopup','dialog')
  field.setAttribute('aria-keyshortcuts','Alt+ArrowDown')
  field.autocomplete='off'
  if(field.dataset.picker==='amount'&&!field.placeholder)field.placeholder='0.00'
 }
}
function openPad(field,billingIndex){
 if(activePad||!db||busy||guestMode())return
 const chooseBill=billingIndex!==undefined
 const [kind,title]=chooseBill?['month','指定收款月份']:padFields[field.id]
 const value=chooseBill?selectedMonth():field.value.trim()
 const nested=dlg.open
 const current=validMonth(value)?value:monthKey()
 const oldStep=layer
 const nodes=nested?[...dlg.childNodes]:[]
 activePad={field,kind,value,initial:value,title,year:Number(current.slice(0,4)),nested,billingIndex,
  step:oldStep,nodes,style:dlg.getAttribute('style')||'',classes:dlg.className,scroll:dlg.querySelector('.content')?.scrollTop||0,fresh:true}
 if(nested)dlg.replaceChildren()
 layer='fieldPad'
 let body,foot=''
 if(kind==='amount'){
  const label=field.id==='price'?(oldStep==='plan'?'每人每月':'聚餐總額'):title
  activePad.title=label
  activePad.max=['goal','limit'].includes(field.id)?9:8
  if(!/^\d+(\.\d{0,2})?$/.test(value))activePad.value=''
  const clear=btn('pad:clear','清除','link')
  body='<div class="valueHead"><small>港幣 HK$</small>'+clear+'</div><output id="padNumber" aria-live="polite"></output>'+padSuggestions()+
   '<div class="pad inputKeys">'+[1,2,3,4,5,6,7,8,9,'.',0,'backspace'].map(k=>k==='backspace'?btn('pad:'+k,'⌫').replace('<button','<button aria-label="刪除一位"'):btn('pad:'+k,k)).join('')+'</div>'+errorSlot
  foot=btn('close','取消','secondary')+btn('pad:apply','填入金額','primary')
 }else if(kind==='day'){
  body='<p class="pickerHint">月份較短時，會喺當月最後一日提醒。</p><div class="padDays">'+
   Array.from({length:31},(_,i)=>choicePad(i+1,i+1,Number(value)===i+1,'每月 '+(i+1)+' 日')).join('')+'</div>'
 }else{
  body='<div class="padYear">'+btn('pad:prevYear',I('chevron-right'),'round').replace('<button','<button aria-label="上一年"')+
   '<b aria-live="polite"></b>'+btn('pad:nextYear',I('chevron-right'),'round').replace('<button','<button aria-label="下一年"')+'</div><div class="padMonths"></div>'
  foot=(field.id==='lastMonth'?btn('pad:unset','不設限期','secondary'):'')+btn('pad:today','本月 · '+monthKey(),'primary')
 }
 sheet(activePad.title,body,foot)
 if(kind==='amount')paintPadAmount()
 if(kind==='month')paintPadMonths()
 if(nested)syncHistory()
 const focus=dlg.querySelector('[aria-pressed="true"]')||dlg.querySelector('h1')
 if(focus.tagName==='H1')focus.tabIndex=-1
 focus.focus({preventScroll:true})
}
function choicePad(value,text,selected,label){
 return '<button data-act="pad:'+value+'" aria-pressed="'+selected+'" aria-label="'+label+'">'+text+'</button>'
}
function paintPadMonths(){
 const {year,value}=activePad
 $('.padYear b').textContent=year+' 年'
 $('[data-act="pad:prevYear"]').disabled=year<=1900
 $('[data-act="pad:nextYear"]').disabled=year>=2099
 $('.padMonths').innerHTML=Array.from({length:12},(_,i)=>{
  const month=monthFromNumber(year*12+i)
  return choicePad(month,(i+1)+' 月',value===month,year+' 年 '+(i+1)+' 月')
 }).join('')
}
function padSuggestions(){
 if(activePad.field.id!=='fee')return ''
 const p=L().plans[editingPlan],start=monthNumber(selectedMonth())
 let sum=0,items=[]
 for(let j=0;j<3;j++){
  const m=monthFromNumber(start+j)
  if(!validMonth(m)||!subscriptionRate(p,m))break
  const due=planDue(p,m)
  if(due<=0)continue
  sum+=due
  if(sum<=9999999999)items.push(btn('pad:fee-'+sum,'<span>'+(j===0?'本期':'至 '+m)+'</span><b>'+money(sum)+'</b>','secondary'))
 }
 return items.length?'<div class="padSuggestions">'+items.join('')+'</div>':''
}
function paintPadAmount(){
 const el=$('#padNumber'),value=activePad.value
 const [whole,fraction]=value.split('.')
 const number=Number(whole||0).toLocaleString('en-HK')+(fraction!==undefined?'.'+fraction:'')
 el.textContent=number
 for(const option of dlg.querySelectorAll('.padSuggestions button')){
  option.setAttribute('aria-pressed',option.dataset.act==='pad:fee-'+cents(value)?'true':'false')
 }
 el.style.fontSize=''
 if(el.scrollWidth>el.clientWidth)el.style.fontSize=Math.max(16,Math.floor(parseFloat(getComputedStyle(el).fontSize)*el.clientWidth/el.scrollWidth*.95))+'px'
}
function finishPad(value){
 const session=activePad
 if(!session)return
 const {nested,nodes,step,field,billingIndex}=session
 activePad=null
 layer=step
 if(nested){
  dlg.replaceChildren(...nodes)
  dlg.className=session.classes
  dlg.dataset.step=step
  dlg.setAttribute('style',session.style)
  const content=dlg.querySelector('.content')
  content.scrollTop=session.scroll
  if(!reduced.matches)content.animate([{opacity:.35,transform:'translateX(-6px)'},{opacity:1,transform:'translateX(0)'}],{duration:175,easing:'ease-out'})
 }else dlg.close()
 if(billingIndex!==undefined&&value!==undefined){
  monthOffset=monthNumber(value)-monthNumber(monthKey())
  subscription(billingIndex)
  dlg.querySelector('[data-act^="currentMonth:"]')?.focus({preventScroll:true})
 }else if(field.isConnected){
  if(value!==undefined&&value!==session.initial){
   field.value=value
   field.dispatchEvent(new Event('input',{bubbles:true}))
   field.dispatchEvent(new Event('change',{bubbles:true}))
  }
  field.focus({preventScroll:true})
 }
 syncHistory()
}
function padKey(key){
 const s=activePad
 if(!s||busy)return
 if(s.kind==='month'){
  if(key==='prevYear'||key==='nextYear'){
   s.year=Math.max(1900,Math.min(2099,s.year+(key==='prevYear'?-1:1)))
   paintPadMonths();return
  }
  if(key==='today')return finishPad(monthKey())
  if(key==='unset'&&s.field.id==='lastMonth')return finishPad('')
  if(validMonth(key))finishPad(key)
  return
 }
 if(s.kind==='day'){
  if(/^([1-9]|[12]\d|3[01])$/.test(key))finishPad(key)
  return
 }
 resetError()
 if(key==='apply'){
  if(!s.value)return finishPad('')
  const [whole,frac='']=s.value.split('.')
  if(whole.length>s.max)return failForm('最多輸入 '+s.max+' 位整數。')
  return finishPad(Number(whole)+'.'+frac.padEnd(2,'0'))
 }
 if(key==='clear')s.value=''
 else if(key==='backspace')s.value=s.value.slice(0,-1)
 else if(key.startsWith('fee-')){
  s.value=(Number(key.slice(4))/100).toFixed(2)
  s.fresh=true
  return paintPadAmount()
 }else if(/^[0-9.]$/.test(key)){
  let amount=s.fresh?'':s.value
  if(amount==='0'&&key!=='.')amount=''
  if(key==='.'&&amount.includes('.'))return
  const next=(amount|| (key==='.'?'0':''))+key
  const [whole,frac='']=next.split('.')
  if(whole.length>s.max||frac.length>2)return failForm('最多 '+s.max+' 位整數，小數限兩位。')
  s.value=next
 }else return
 s.fresh=false
 paintPadAmount()
}
document.addEventListener('click',e=>{
 const field=e.target.closest('input[data-picker]')
 if(field)openPad(field)
})
document.addEventListener('keydown',e=>{
 if(e.isComposing||e.ctrlKey||e.metaKey)return
 if(activePad?.kind==='amount'){
  const key=({Backspace:'backspace',Delete:'clear'})[e.key]||e.key
  if(/^[0-9.]$/.test(key)||key==='backspace'||key==='clear'){
   e.preventDefault();padKey(key)
  }else if(key==='Enter'&&!e.target.closest('button')){
   e.preventDefault();padKey('apply')
  }
 }else if(e.target.matches('input[data-picker]')&&(e.key==='Enter'||e.altKey&&e.key==='ArrowDown')){
  e.preventDefault()
  openPad(e.target)
 }
})
window.addEventListener('resize',()=>{if(activePad?.kind==='amount'&&document.querySelector('#padNumber'))paintPadAmount()})
document.addEventListener('session-locked',()=>{activePad=null})
