// Incomplete settings and payment amounts stay in their own module, separate from balances.
let editingPlan=-1, recentForm
function draftKey(){
 if(layer==='new')return 'new'
 if(layer==='goal')return 'goal-'+goalBox
 if(layer==='subscription')return 'payment-'+selectedMonth()
 if(layer==='feeCorrection')return 'correction'
 if(layer==='planSettings')return 'terms'
 return ''
}
function fieldDraft(){
 const key=draftKey()
 if(!key)return
 if(['goal','new'].includes(layer))return db.inputDrafts?.[key]
 return L().plans[editingPlan]?.inputDrafts?.[key]
}
function recordFields(){
 const key=draftKey()
 if(!dlg.open||!key)return
 const cash=['goal','new'].includes(layer)
 const doc=cash?db:L().plans[editingPlan]
 if(!doc)return
 const values=Object.fromEntries([...dlg.querySelectorAll('input')].map(el=>[el.id,el.value]))
 if(!Object.keys(values).length)return
 if(layer==='feeCorrection'){
  const j=Number($('[data-act^="reviewFee:"]').dataset.act.split('-').at(-1))
  values.paymentAt=String(doc.payments[j].at)
  values.paymentMonth=doc.payments[j].month
 }
 if(cash){
  values.tone=String([...dlg.querySelectorAll('.colorChoice')].findIndex(b=>b.getAttribute('aria-pressed')==='true'))
  values.range=String(range)
 }
 doc.inputDrafts??={}
 if(layer==='subscription'&&!values.fee)delete doc.inputDrafts[key]
 else doc.inputDrafts[key]=values
 saveDraftModule(cash?'cash':'loans')
}
function setSavedFields(){
 const values=fieldDraft()
 if(!values)return
 for(const el of dlg.querySelectorAll('input'))if(typeof values[el.id]==='string')el.value=values[el.id]
 if(['goal','new'].includes(layer)){
  const color=Number(values.tone)
  if(palettes[color])paintColor(color);syncSymbol()
 }
}
function paintColor(i){
 dlg.querySelectorAll('.colorChoice i').forEach((el,j)=>{
  el.textContent=i===j?'✓':''
  el.parentElement.setAttribute('aria-pressed',String(i===j))
 })
}
function promptFields(){
 const key=draftKey(),data=fieldDraft()
 if(!key||!data)return false
 if(layer==='feeCorrection'){
  const j=Number($('[data-act^="reviewFee:"]').dataset.act.split('-').at(-1))
  const current=L().plans[editingPlan].payments[j]
  if(String(current.at)!==data.paymentAt||current.month!==data.paymentMonth)return false
 }
 recentForm={kind:layer,key,box:goalBox,plan:editingPlan,month:monthOffset,data}
 layer='fieldExit'
 sheet('保留未完成內容？',btn('returnFields','繼續輸入','link')+'<small>尚未入帳或套用設定。保留後，再打開相同項目可繼續。</small>',btn('clearFields','放棄草稿','secondary')+btn('finish','保留草稿','primary'))
 return true
}
async function resumeFields(discard){
 if(layer!=='fieldExit'||!recentForm)return
 const {key,kind,box,plan,month,data}=recentForm
 const cash=['new','goal'].includes(kind)
 const doc=cash?db:L().plans[plan]
 if(discard){
  delete doc.inputDrafts[key]
  busy=true
  try{if(await put(cash?'cash':'loans',cash?db:L()))close()}finally{busy=false}
  return
 }
 if(kind==='new')return act('new')
 if(kind==='goal')return goalForm(box)
 if(kind==='feeCorrection'){
  const j=doc.payments.findIndex(x=>String(x.at)===data.paymentAt&&x.month===data.paymentMonth)
  if(j>=0)return feeCorrection(plan+'-'+j)
 }
 if(kind==='planSettings')return planSettings(plan)
 monthOffset=month;return subscription(plan)
}
document.addEventListener('input',e=>{if(dlg.contains(e.target))recordFields()})
