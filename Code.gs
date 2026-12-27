function checkAccess(){const c=checkedBook(false),db=firestoreStore(),a=dispatch(db,'/items'),e=dispatch(db,'/history'),r=freshRows(c.id,0),h=freshRows(c.id,1),q=freshRows(c.id,7);console.log(JSON.stringify({backup:!!props.getProperty("IMPORT_BACKUP"),pending:e.filter(x=>!x.delivery?.done).length,items:a.length,ok:a.filter(i=>i.synced).length,events:e.length,history:h.length,unique:new Set(h.map(i=>i[0])).size,receipts:q.length,match:r.every(i=>a.some(x=>x.key===i[14]&&x.data.名稱===i[1]&&x.data.在位===i[11]))&&e.every(x=>h.some(i=>i[0]===x.id)),amount:a.reduce((s,x)=>s+(x.data.原購價分||0),0),issues:dispatch(db,'/issues').length,triggers:ScriptApp.getProjectTriggers().length,source:sourceData().hash===props.getProperty('SOURCE_HASH')}))}
const tabs={
 '01｜物品資料庫':'點算日期 名稱 位置 類別 配件 包裝袋 狀況 原購價 數量 單位 備註 在位 取用中 同步狀態 itemId locationId 版本 來源操作ID 已刪除',
 '02｜操作紀錄':'操作ID 香港時間 類型 itemId 名稱 前 後 差異 原位置 新位置 數量變化 來源 裝置 入口 版本 結果 同步 關聯ID 備註 錯誤 觀測時間 在位變化',
 '03｜取用與歸位':'操作ID itemId 類型 數量 香港時間',
 '04｜存放位置':'locationId 名稱 上層ID',
 '05｜盤點紀錄':'操作ID itemId 實盤 差異 香港時間',
 '06｜實體標籤':'標籤ID locationId 狀態',
 '07｜已刪除物品':'操作ID itemId 名稱 香港時間',
 '08｜同步紀錄':'操作ID 狀態 香港時間'
}
const names=Object.keys(tabs), props=PropertiesService.getScriptProperties()
function locked(fn){
 const lock=LockService.getScriptLock()
 lock.waitLock(30000)
 try{return fn()}finally{lock.releaseLock()}
}
function protect(range){
 const p=range.protect()
 p.addEditor(Session.getEffectiveUser())
 p.removeEditors(p.getEditors())
 if(p.canDomainEdit())p.setDomainEdit(false)
}
function setup(){return locked(()=>{
 const id=props.getProperty('SHEET'),book=SpreadsheetApp.openById(id)
 const missing=names.filter(n=>!book.getSheetByName(n))
 if(!missing.length)return
 const copy=DriveApp.getFileById(id).makeCopy('PersonalOS '+Utilities.formatDate(new Date(),'Asia/Hong_Kong','yyyyMMdd-HHmmss'))
 if(!copy.getId()||copy.getId()===id||SpreadsheetApp.openById(copy.getId()).getNumSheets()!==book.getNumSheets())throw Error('備份未確認')
 props.setProperty('BACKUP',copy.getId())
 for(const n of missing){
  if(book.getSheetByName(n))continue
  const s=book.insertSheet(n)
  s.appendRow(tabs[n].split(' '))
  s.setFrozenRows(1)
  if(n===names[0]){protect(s.getRange('L:S'));protect(s.getRange('A1:K1'));s.hideColumns(15,4)}
  else protect(s)
 }
})}
function checkedBook(bind){
 const {SHEET:id,IDS}=props.getProperties(),book=SpreadsheetApp.openById(id)
 const ids=JSON.parse(IDS||'[]')
 const me=Session.getEffectiveUser().getEmail()
 const safe=p=>!p.isWarningOnly()&&!p.canDomainEdit()&&p.getEditors().every(u=>u.getEmail()===me)
 const sheets=names.map((n,i)=>{
  const s=book.getSheetByName(n)
  if(!s||(!bind&&s.getSheetId()!==ids[i]))throw Error('分頁已變更')
  const h=tabs[n].split(' ')
  if(s.getRange(1,1,1,h.length).getValues()[0].join(' ')!==tabs[n])throw Error('欄位不符')
  if(i===0){
   const ranges=s.getProtections(SpreadsheetApp.ProtectionType.RANGE).filter(safe).map(p=>p.getRange())
   const covers=(first,last,end)=>ranges.some(r=>r.getRow()===1&&r.getColumn()<=first&&r.getLastColumn()>=last&&r.getLastRow()>=end)
   if(!covers(12,19,s.getMaxRows())||!covers(1,11,1))throw Error('請保護系統欄及標題')
  }else if(!s.getProtections(SpreadsheetApp.ProtectionType.SHEET).some(p=>safe(p)&&!p.getUnprotectedRanges().length))throw Error('請保護輸出頁')
  return s
 })
 if(bind)props.setProperty('IDS',JSON.stringify(sheets.map(s=>s.getSheetId())))
 return {id,sheets,zone:book.getSpreadsheetTimeZone()}
}
function enable(){
 const config=props.getProperties()
 if(!config.WEB_API_KEY||!config.SHEET||!config.OWNER_UID||!config.PROJECT_ID)throw Error('設定不完整')
 revision(firestoreStore())
 const {id}=checkedBook(true)
 disable()
 ScriptApp.newTrigger('edited').forSpreadsheet(id).onEdit().create()
 ScriptApp.newTrigger('changed').forSpreadsheet(id).onChange().create()
 ScriptApp.newTrigger('repair').timeBased().everyMinutes(5).create()
 props.setProperty('ENABLED','yes')
}
function disable(){props.setProperty('ENABLED','no');ScriptApp.getProjectTriggers().filter(t=>['edited','changed','repair'].includes(t.getHandlerFunction())).forEach(t=>ScriptApp.deleteTrigger(t))}
function edited(e){if(e.range.getSheet().getName()===names[0])syncRows('編輯 '+e.range.getA1Notation())}
function changed(e){if(['INSERT_ROW','REMOVE_ROW','OTHER'].includes(e.changeType))syncRows('結構比對')}
function repair(){syncRows('定期比對')}
function retryNow(){syncRows('手動比對')}
function syncRows(reason){return locked(()=>{
 if(props.getProperty('ENABLED')!=='yes')throw Error('同步已停用')
 if(reason!=='手動比對'&&Number(props.getProperty('NEXT'))>Date.now())return
 try{
  const context=checkedBook(false)
  const db=firestoreStore()
  const stamp=()=>digest([revision(db),context.sheets[0].getDataRange().getValues()])
  const initial=stamp()
  if(reason==='定期比對'&&props.getProperty('STAMP')===initial&&Date.now()-Number(props.getProperty('FULL')||0)<3600000)return
  const result=exchange(context,reason)
  props.setProperties({STAMP:result?'':initial,FULL:String(Date.now())})
  props.setProperties({FAILS:'0',NEXT:'0',STATUS:result?'有待確認項目':'已同步',LAST:nowHK()})
 }catch(err){
  const n=Number(props.getProperty('FAILS')||0)+1
  props.setProperties({FAILS:String(n),NEXT:String(Date.now()+Math.min(3600000,300000*2**(n-1))),STATUS:err.message==='授權失效'?'授權失效':'待重試'})
  throw Error('同步未完成，請檢查 STATUS 及權限')
 }
})}
function nowHK(){return Utilities.formatDate(new Date(),'Asia/Hong_Kong','yyyy-MM-dd HH:mm:ss')}
const head=tabs[names[0]].split(' ').slice(0,11)
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
// Compare nested JSON maps by content. Never rewrite a matching append-only row.
function historyEqual(index,a,b){
 if(equal(a,b))return true
 if(index!==1||!a||a.length!==b.length)return false
 const ordered=v=>JSON.stringify(JSON.parse(v),(_,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x)
 try{return a.every((v,i)=>v===b[i]||(i>=5&&i<=7&&typeof v==='string'&&typeof b[i]==='string'&&ordered(v)===ordered(b[i])))}
 catch{return false}
}
function freshRows(id,index){
 const width=tabs[names[index]].split(' ').length
 const range="'"+names[index]+"'!A2:"+String.fromCharCode(64+width)
 const data=Sheets.Spreadsheets.Values.get(id,range,{valueRenderOption:'UNFORMATTED_VALUE'}).values||[]
 return data.map(r=>Array.from({length:width},(_,i)=>r[i]??''))
}
function exchange({sheets,id,zone},reason){
 const read=()=>sheets[0].getRange(1,1,sheets[0].getLastRow(),19).getValues().slice(1)
 const normalize=r=>r.map(v=>v instanceof Date?Utilities.formatDate(v,zone,'yyyy-MM-dd'):v)
 const cell=(i,j,value)=>({range:"'"+names[0]+"'!"+String.fromCharCode(65+j)+(i+2),values:[[value]]})
 const write=data=>{if(data.length)Sheets.Spreadsheets.Values.batchUpdate({data,valueInputOption:'RAW'},id)}
 const append=(i,values)=>{
  if(values.length)Sheets.Spreadsheets.Values.append({values},id,"'"+names[i]+"'!A1",{valueInputOption:'RAW',insertDataOption:'INSERT_ROWS'})
 }
 const list=i=>sheets[i].getRange(1,1,sheets[i].getLastRow(),tabs[names[i]].split(' ').length).getValues().slice(1)
 const initial=read(),assigned=[]
 const formulas=sheets[0].getRange(1,1,initial.length+1,19).getFormulas().slice(1)
 initial.forEach((r,i)=>{
  if(formulas[i].some(Boolean))throw Error('公式列待確認')
  if(String(r[1]).trim()&&!r[14]&&!r[16]&&!r[17])assigned.push([i,Utilities.getUuid()])
 })
 if(assigned.length){
  if(!equal(read(),initial))throw Error('資料變更')
  write(assigned.map(([i,uuid])=>cell(i,14,uuid)))
 }
 const original=assigned.length?freshRows(id,0):read()
 if(assigned.some(([i,uuid])=>original[i]?.[14]!==uuid))throw Error('ID 未確認')
 const imported=typeof props.getProperty==='function'?props.getProperty('IMPORTED'):null
 const importedIds=new Set(imported&&original.some(r=>r[14]&&!r[16])?SpreadsheetApp.openById(imported).getSheetByName(props.getProperty('IMPORT_TAB')).getRange('O2:O').getValues().flat():[])
 const rows=original.filter(r=>r[14]).map(normalize).map(r=>({
  importGroup:importedIds.has(r[14])?imported:null,itemId:r[14],last:r[17],baseVersion:r[16]||0,
  row:Object.fromEntries(head.map((k,i)=>[k,i===8&&r[i]===''&&!r[16]?1:r[i]]))
 }))
 const {events:all,targets,issues,locations,tags}=send({rows,reason})
 const failures=all.filter(e=>e.result==='失敗').map(e=>e.id)
 const events=all.filter(e=>e.result==='成功')
 const blocked=new Set(issues.map(x=>x.itemId))
 function project(i,values){
  if(!values.length)return
  const existing=new Map()
  for(const row of list(i)){
   if(existing.has(row[0]))throw Error('輸出 ID 重複')
   existing.set(row[0],row)
  }
  const add=[]
  for(const row of values){
   const old=existing.get(row[0])
   if(!old)add.push(row)
   else if(!historyEqual(i,old,row))throw Error('歷史內容不符')
  }
  append(i,add)
  if(add.length){
   const verified=new Map(freshRows(id,i).map(r=>[r[0],r]))
   if(add.some(r=>!historyEqual(i,verified.get(r[0]),r)))throw Error('明細未確認')
  }
 }
 project(1,all.map(e=>[e.id,e.time||'不詳',e.type,e.itemId,e.name,...[e.before,e.after,e.changes].map(x=>JSON.stringify(x,(k,v)=>k==='照片'?(v?'已附縮圖':'無照片'):v)),e.from,e.to,e.delta,e.source,e.device,e.entry,e.version,e.result,'明細已寫入，見08',e.related,e.note,e.error,e.observed,e.availableDelta].map(v=>v??'')))
 project(2,events.filter(e=>['取用','歸位'].includes(e.type)).map(e=>[e.id,e.itemId,e.type,e.amount??Math.abs(e.availableDelta),e.time]))
 const locationRows=new Map(list(3).map(r=>[r[0],r]))
 append(3,locations.map(x=>[x.key,x.name,x.parent]).filter(r=>!equal(locationRows.get(r[0]),r)))
 project(4,events.filter(e=>e.type==='盤點').map(e=>[e.id,e.itemId,e.amount,e.amount-e.after.在位,e.time]))
 const tagsOld=list(5)
 const latest=new Map(tagsOld.map(r=>[r[0],r]))
 append(5,tags.map(t=>[t.key,t.locationId,t.enabled?'啟用':'停用']).filter(r=>!equal(latest.get(r[0]),r)))
 project(6,events.filter(e=>e.after.已刪除&&!e.before?.已刪除).map(e=>[e.id,e.itemId,e.name,e.time||'不詳']))
 const current=assigned.length?freshRows(id,0):read(),updates=[],inserts=[]
 if(!equal(current,original))throw Error('比對期間發生修改')
 for(const t of targets){
  const i=current.findIndex(r=>r[14]===t.itemId),a=t.data
  const values=[...head.map(k=>a[k]??''),a.在位,a.取用中,'已同步',t.itemId,a.locationId??'',t.version,t.last,!!a.已刪除]
  if(i<0)inserts.push(values)
  else values.forEach((v,j)=>{if(v!==normalize(current[i])[j])updates.push(cell(i,j,v))})
 }
 current.forEach((r,i)=>{
  if(blocked.has(r[14])&&r[13]!=='待確認')updates.push(cell(i,13,'待確認'))
  else if(r[13]==='待確認'&&!blocked.has(r[14])&&!targets.some(t=>t.itemId===r[14]))updates.push(cell(i,13,'已同步'))
 })
 write(updates)
 append(0,inserts)
 const finalRows=freshRows(id,0).map(normalize),receipts=[]
 const done=new Map(list(7).map(r=>[r[0],r]))
 const success=failures.filter(id=>!done.has(id)).map(id=>[id,'拒絕紀錄已同步',nowHK()])
 for(const itemId of new Set([...targets.map(t=>t.itemId),...events.map(e=>e.itemId)])){
  if(blocked.has(itemId))continue
  const match=finalRows.filter(r=>r[14]===itemId)
  if(match.length!==1)throw Error('缺列或重複')
  const r=match[0],ids=events.filter(e=>e.itemId===itemId&&e.version<=r[16]).map(e=>e.id)
  const target=targets.find(t=>t.itemId===itemId)
  if(target){
   const a=target.data
   if(!equal(r,[...head.map(k=>a[k]??''),a.在位,a.取用中,'已同步',itemId,a.locationId??'',target.version,target.last,!!a.已刪除]))throw Error('回讀不符')
  }
  for(const op of ids)if(!done.has(op))success.push([op,'已同步',nowHK()])
  for(let n=0;n<Math.max(1,ids.length);n+=200)receipts.push({itemId,last:r[17],version:r[16],values:r,ids:ids.slice(n,n+200)})
 }
 for(const i of issues)if(!done.has(i.key)&&!success.some(r=>r[0]===i.key))success.push([i.key,i.error,nowHK()])
 project(7,success)
 if(receipts.length||failures.length)send({ack:receipts,failures})
 return issues.length
}

// 首次匯入只從原始分頁讀取。預覽置於獨立的私人副本。
function digest(value){
 return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,JSON.stringify(value),Utilities.Charset.UTF_8))
}
function dateText(value,zone){
 if(value instanceof Date)return Utilities.formatDate(value,zone,'yyyy-MM-dd')
 if(value==='')return ''
 const raw=String(value).trim().replace(/[-/]/g,'')
 const s=raw.length===6?'20'+raw:raw
 if(!/^\d{8}$/.test(s))throw Error('日期格式')
 const iso=s.slice(0,4)+'-'+s.slice(4,6)+'-'+s.slice(6)
 if(new Date(iso+'T00:00:00Z').toISOString().slice(0,10)!==iso)throw Error('日期無效')
 return iso
}
function priceMinor(value){
 const raw=String(value).trim().replace(/^(?:HK)?\$\s*/i,'')
 if(!raw||raw==='-')return null
 if(!/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(raw))throw Error('價格格式')
 const [whole,fraction='']=raw.replace(/,/g,'').split('.')
 const minor=Number(whole+fraction.padEnd(2,'0'))
 if(!Number.isSafeInteger(minor))throw Error('金額過大')
 return minor
}
function convertSource(values,zone){
 const counts={具名:0,略過:0,佳:0,中:0,劣:0,已知價格:0,金額分:0}
 const rows=[]
 for(const [i,r] of values.entries()){
  const name=String(r[1]).trim()
  if(!name){counts.略過++;continue}
  const grade=String(r[6]).trim()
  if(grade&&!['佳','中','劣'].includes(grade))throw Error('狀況無效，列 '+(i+2))
  if(grade)counts[grade]++
  counts.具名++
  const minor=priceMinor(r[7])
  if(minor!==null){counts.已知價格++;counts.金額分+=minor}
  const accessory=r[4]===''?'':String(r[4]).toUpperCase()
  if(!['','TRUE','FALSE'].includes(accessory))throw Error('配件無效，列 '+(i+2))
  rows.push([dateText(r[0],zone),name,String(r[2]),r[3]==='/'?'':r[3],accessory===''?'':accessory==='TRUE',r[5],grade,r[7],1,'','','','','待同步',Utilities.getUuid(),'','','','',i+2,JSON.stringify(r),/[x×]\s*\d+/i.test(name)?'請確認是否拆分':''])
 }
 return {rows,counts}
}
function sourceData(){
 const {SHEET,SOURCE_GID,CURRENCY}=props.getProperties()
 if(!/^\d+$/.test(SOURCE_GID)||!/^[A-Z]{3}$/.test(CURRENCY))throw Error('指定來源及幣別')
 const book=SpreadsheetApp.openById(SHEET)
 const source=book.getSheets().find(s=>s.getSheetId()===Number(SOURCE_GID))
 if(!source||names.includes(source.getName())||source.getLastRow()<2)throw Error('請選擇獨立原始分頁')
 const all=source.getRange(1,1,source.getLastRow(),8).getValues()
 const expected=['點算日期','名稱','位置','類別','配件','包裝袋','狀況','原購價']
 if(!expected.every((k,j)=>String(all[0][j]).trim().startsWith(k)))throw Error('請先核對原始八欄')
 return {book,values:all.slice(1),hash:digest([SHEET,SOURCE_GID,CURRENCY,all])}
}
function previewImport(){return locked(()=>{
 const {book,values,hash}=sourceData()
 const {rows,counts}=convertSource(values,book.getSpreadsheetTimeZone())
 if(!rows.length)throw Error('沒有具名資料')
 const copy=DriveApp.getFileById(book.getId()).makeCopy('PersonalOS 預覽 '+nowHK())
 const tab=SpreadsheetApp.openById(copy.getId()).insertSheet('預覽 '+Utilities.getUuid().slice(0,8))
 const header=[...tabs[names[0]].split(' '),'來源列','來源原值','提示']
 const range="'"+tab.getName()+"'!A1"
 Sheets.Spreadsheets.Values.update({values:[header,...rows]},copy.getId(),range,{valueInputOption:'RAW'})
 props.setProperties({PREVIEW:copy.getId(),TAB:tab.getName(),SOURCE_HASH:hash,PREVIEW_HASH:digest(rows),SUMMARY:JSON.stringify(counts),CONFIRM:''})
 return counts
})}
function confirmImport(){return locked(()=>{
 const p=props.getProperties(),{book,hash}=sourceData()
 if(!p.PREVIEW||p.CONFIRM!==p.PREVIEW||hash!==p.SOURCE_HASH||p.IMPORTED)throw Error('預覽尚未核准、來源已變更或已匯入')
 const preview=SpreadsheetApp.openById(p.PREVIEW).getSheetByName(p.TAB)
 const rows=preview.getRange(2,1,preview.getLastRow()-1,22).getValues()
 if(digest(rows)!==p.PREVIEW_HASH)throw Error('預覽內容已變更')
 const target=book.getSheetByName(names[0])
 if(!target||target.getRange(1,1,1,19).getValues()[0].join(' ')!==tabs[names[0]])throw Error('目的欄位不符')
 if(target.getLastRow()>1){
  const existing=target.getRange(2,1,target.getLastRow()-1,19).getValues()
  if(!equal(existing,rows.map(r=>r.slice(0,19))))throw Error('目的頁非空，停止避免重複')
 }else{
  const backup=DriveApp.getFileById(p.SHEET).makeCopy('PersonalOS 匯入前 '+nowHK())
  if(SpreadsheetApp.openById(backup.getId()).getNumSheets()!==book.getNumSheets())throw Error('備份未確認')
  props.setProperty('IMPORT_BACKUP',backup.getId())
  if(target.getLastRow()!==1)throw Error('匯入期間發生修改')
  Sheets.Spreadsheets.Values.append({values:rows.map(r=>r.slice(0,19))},p.SHEET,"'"+names[0]+"'!A1",{valueInputOption:'RAW',insertDataOption:'INSERT_ROWS'})
 }
 if(!equal(freshRows(p.SHEET,0),rows.map(r=>r.slice(0,19))))throw Error('匯入回讀不符')
 props.setProperties({IMPORTED:p.PREVIEW,IMPORT_TAB:p.TAB})
})}




const fields='點算日期 名稱 位置 類別 配件 包裝袋 狀況 原購價 數量 單位 備註'.split(' ')
const hk=nowHK
const valid=x=>typeof x==='string' && /^[a-zA-Z0-9_-]{1,120}$/.test(x) && !/^__.*__$/.test(x)
function check(ok,msg='資料無效'){if(!ok)throw Error(msg)}

function merge(base,current,row){
 const patch={}
 for(const k of fields){
  if(!Object.prototype.hasOwnProperty.call(row,k))continue
  if(same(row[k],base[k]??""))continue
  check(same(current[k]??"",base[k]??"")||same(current[k],row[k]),'同欄衝突')
  patch[k]=row[k]
 }
 return patch
}
function commit(db,q,sheet=false){
 const {id,itemId,version,patch={},related=null,action='修改',amount}=q
 check(valid(itemId)&&valid(id)&&(!related||valid(related)))
 const ref=db.doc('events/'+id), item=db.doc('items/'+itemId)
 const fingerprint=hash([sheet,q])
 check(!['constructor','prototype','__proto__'].includes(id))
 for(const v of [q.note,q.device,q.entry])check(v==null||typeof v==='string')
 check(!q.entry||['網站','NFC','QR Code'].includes(q.entry))
 return db.runTransaction(t=>{
  const prior=(t.get(ref)).data()
  if(prior){check(prior.fingerprint===fingerprint,'操作 ID 重用');return prior}
  const doc=(t.get(item)).data(), before=doc?.data??null
  if(q.tagId){
   check(valid(q.tagId),'標籤無效')
   const tag=(t.get(db.doc('tags/'+q.tagId))).data()
   check(tag?.enabled,'標籤已停用')
   if(before)check(tag.locationId===before.locationId,'位置已變更')
   else check((t.get(db.doc('locations/'+tag.locationId))).data()?.name===patch.位置,'標籤位置不符')
  }
  check((doc?.version??0)===version,'版本衝突')
  // Optional owner-only web fields keep the original spreadsheet columns stable.
  check(Object.keys(patch).every(k=>(fields.includes(k)||k==='別名'||!sheet&&['購買日期','保固到期日','照片'].includes(k))&&['string','number','boolean'].includes(typeof patch[k])))
  let after={...before,...patch},type=action
  if(action==='盤點'){
   check(before&&!before.已刪除&&Number.isSafeInteger(amount)&&amount>=0&&!Object.keys(patch).length)
  }else if(action==='撤銷'||action==='復原'){
   check(before&&related&&doc.last===related)
   const prev=(t.get(db.doc('events/'+related))).data()
   check(prev.itemId===itemId&&prev.type!=='位置更名','請由位置管理更名')
   after=prev.before??{...before,已刪除:true}
  }else if(action==='取用'||action==='歸位'){
   check(before&&!before.已刪除&&Number.isSafeInteger(amount)&&amount>0&&!Object.keys(patch).length)
   const loans={...before.借出}
   if(action==='取用')loans[id]=amount
   else{
    check(related&&Object.prototype.hasOwnProperty.call(loans,related)&&loans[related]>=amount)
    if(!(loans[related]-=amount))delete loans[related]
   }
   after.借出=loans
  }else{
   check((['修改','修正','刪除'].includes(action)||action==='位置更名'&&db.newLocation)&&!before?.已刪除)
   if(action==='刪除'){check(before&&!before.取用中);after={...before,已刪除:true}}
   else if(!before){type=sheet?'首次觀測':'新增';if(after.數量==null)after.數量=1;after.借出={}}
   else if(before.數量!==after.數量)type='數量調整'
   if(before?.取用中&&before.位置!==after.位置)check(!sheet&&q.confirmMove===true)
  }
  check(typeof after.名稱==='string'&&after.名稱.trim()&&Number.isSafeInteger(after.數量)&&after.數量>0)
  for(const k of ['購買日期','保固到期日']){
   const s=after[k]
   if(s!=null&&s!=='')check(typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s,'日期無效')
  }
  check(!after.購買日期||!after.保固到期日||after.購買日期<=after.保固到期日,'保固到期日早於購買日期')
  if(after.照片!=null&&after.照片!=='')check(typeof after.照片==='string'&&after.照片.length<=20000&&/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(after.照片),'物品照片無效')
  check(!after.狀況||['佳','中','劣'].includes(after.狀況),'狀況無效')
  check(after.配件==null||after.配件===''||typeof after.配件==='boolean','配件無效')
  if(Object.prototype.hasOwnProperty.call(after,'原購價'))after.原購價分=price(after.原購價)
  if(after.locationId&&['復原','撤銷'].includes(action)){
   const current=(t.get(db.doc('locations/'+after.locationId))).data()
   if(current)after.位置=current.name
  }
  if(after.位置){
   check(typeof after.位置==='string')
   if(!after.locationId||before?.位置!==after.位置&&action!=='撤銷'&&action!=='復原'){
    const location=db.doc('locationNames/'+hash(after.位置))
    const found=db.newLocation?.name===after.位置?db.newLocation:(t.get(location)).data()
    if(!found){
     check(!sheet||!db.requireLocations,'未知位置待確認')
     const locationId=Utilities.getUuid()
     t.create(location,{locationId})
     t.create(db.doc('locations/'+locationId),{name:after.位置,parent:''})
     after.locationId=locationId
    }else after.locationId=found.locationId
   }
  }else if(before?.位置)after.locationId=''
  after.取用中=Object.values(after.借出).reduce((a,b)=>a+b,0)
  after.在位=after.數量-after.取用中
  check(after.在位>=0,'庫存不足')
  const changes=Object.fromEntries([...new Set([...Object.keys(before||{}),...Object.keys(after)])]
   .filter(k=>!same(before?.[k],after[k])).map(k=>[k,{舊:before?.[k]??null,新:after[k]??null}]))
  check(action==='盤點'||Object.keys(changes).length,'無異動')
  const observed=hk()
  const e={id,itemId,tagId:q.tagId??null,group:q.group??null,baseVersion:version,amount:amount??null,name:after.名稱,type,before,after,changes,from:before?.位置??null,to:after.位置??null,
   delta:sheet&&!before?null:after.數量-(before?.數量??0),availableDelta:sheet&&!before?null:after.在位-(before?.在位??0),
   source:sheet?'試算表':'網站',device:sheet?null:q.device??null,entry:sheet?null:q.entry??null,
   time:sheet?null:observed,observed,version:version+1,result:'成功',sync:'待同步',related:related??q.group??null,
   note:sheet?'僅知觀測時間，中間操作無法還原。'+(q.note||''):q.note??'',error:null,fingerprint}
  check(Utilities.newBlob(JSON.stringify(e)).getBytes().length<45000,'紀錄過長')
  t.set(item,{data:after,version:e.version,last:id})
  t.create(ref,e)
  t.create(db.doc('queue/'+id),{done:false})
  if(db.requireLocations)t.set(db.doc('status/revision'),{id:Utilities.getUuid()})
  return e
 })
}
function reconcile(db,rows,reason){
 const issues=[],targets=[],index=new Map(),duplicates=new Set()
 const [inventory,snapshots]=(['items','snapshots'].map(name=>{
  const docs=(db.collection(name).get()).docs
  return new Map(docs.map(d=>[d.id,d.data()]))
 }))
 for(const r of rows){
  if(index.has(r.itemId))duplicates.add(r.itemId)
  index.set(r.itemId,r)
 }
 function issue(itemId,row,baseVersion,doc,error){
  const key=hash([itemId,row,baseVersion,doc?.version,error])
  const problem={key,itemId,row,baseVersion,current:doc?.data??null,version:doc?.version??0,error}
  issues.push(problem)
  if(valid(itemId)){
   const ref=db.doc('conflicts/'+key)
   if(!(ref.get()).data())ref.set({...problem,observed:hk()})
  }
 }
 for(const {itemId,row,baseVersion,last,importGroup} of rows){
  let doc
  try{
   check(valid(itemId)&&!duplicates.has(itemId),'ID 重複或無效')
   doc=inventory.get(itemId)
   const snap=snapshots.get(itemId)
   check(row.名稱&&String(row.名稱).trim(),'空列待確認')
   let base=snap?.data||{}
   if(baseVersion!==(snap?.version??0)){
    check(doc&&valid(last||doc.last),'缺少快照')
    const e=(db.doc('events/'+(last||doc.last)).get()).data()
    check(e?.itemId===itemId&&e.version===baseVersion&&baseVersion>(snap?.version??0),'版本過期')
    base=e.after
   }else if(snap&&last!==undefined&&snap.last)check(snap.last===last,'來源操作不符')
   if(doc&&!baseVersion){
    const first=(db.doc('events/'+doc.last).get()).data()
    check(!snap&&doc.version===1&&first?.source==='試算表'&&fields.every(k=>(row[k]??'')===(doc.data[k]??'')),'缺少基準版本')
    continue
   }
   const version=doc?.version??0
   let patch,related=null
   try{patch=merge(base,doc?.data||{},row)}
   catch{
    const key=hash([itemId,row,baseVersion,version,'同欄衝突'])
    const decision=(db.doc('decisions/'+key).get()).data()
    check(decision,'同欄衝突')
    patch={}
    related=doc.last
    for(const k of fields){
     if(!Object.prototype.hasOwnProperty.call(row,k)||same(row[k],base[k]??''))continue
     if(decision.choice==='sheet'||same(doc.data[k]??'',base[k]??''))patch[k]=row[k]
    }
   }
   if(Object.keys(patch).some(k=>!same(patch[k],doc?.data[k]))){
    const e=commit(db,{itemId,id:hash([itemId,version,patch]),version,patch,related,group:!version&&valid(importGroup)?importGroup:null,note:reason},true)
    inventory.set(itemId,{version:e.version,last:e.id,data:e.after})
   }
  }catch(err){
   if(!/^[\u3400-\u9fffA-Z ]+$/.test(err.message))throw err
   issue(itemId,row,baseVersion,doc,err.message)
  }
 }
 for(const [id,doc] of inventory){
  const d={id}
  if(issues.some(i=>i.itemId===d.id))continue
  const snap=snapshots.get(id)
  const r=index.get(d.id)
  if(!r&&snap){issue(d.id,null,snap.version,doc,'缺列待確認');continue}
  if(!r||doc.version!==snap?.version||fields.some(k=>(doc.data[k]??'')!==(r.row[k]??'')))
   targets.push({itemId:d.id,...doc})
 }
 return {targets,issues}
}
function acknowledge(db,{itemId,last,version,values,ids}){
 check(valid(itemId)&&valid(last)&&Array.isArray(ids)&&ids.length<=200&&ids.every(valid))
 return db.runTransaction(t=>{
  const event=(t.get(db.doc('events/'+last))).data()
  check(event?.itemId===itemId&&event.version===version,'版本不符')
  const a=event.after
  const expected=[...fields.map(k=>a[k]??''),a.在位,a.取用中,'已同步',itemId,a.locationId??'',version,last,!!a.已刪除]
  check(same(values,expected),'回讀不符')
  const ref=db.doc('snapshots/'+itemId),snap=(t.get(ref)).data(),updates=[]
  for(const id of new Set(ids)){
   const e=(t.get(db.doc('events/'+id))).data()
   check(e?.itemId===itemId&&e.version<=version,'回執不符')
   const q=db.doc('queue/'+id)
   if(!(t.get(q)).data()?.done)updates.push(q)
  }
  const at=hk()
  if(!snap||snap.version<version)t.set(ref,{version,last,data:a,at})
  for(const q of updates)t.set(q,{done:true,at})
 })
}
function registerLocation(db,name,parent=''){
 check(typeof name==='string'&&name.trim()&&typeof parent==='string')
 return db.runTransaction(t=>{
  const ref=db.doc('locationNames/'+hash(name))
  const existing=(t.get(ref)).data()
  if(existing)return existing.locationId
  const locationId=Utilities.getUuid()
  t.create(ref,{locationId})
  t.create(db.doc('locations/'+locationId),{name,parent})
  return locationId
 })
}

// Queue the writes until all Firestore reads for the group have completed.
function staged(db,t){
 const writes=new Map()
 const tx={
  get:ref=>writes.has(ref.path)?{data:()=>writes.get(ref.path).data}:t.get(ref),
  set:(ref,data)=>writes.set(ref.path,{ref,data,kind:'set'}),
  create:(ref,data)=>writes.set(ref.path,{ref,data,kind:'create'})
 }
 return {db:{...db,runTransaction:fn=>fn(tx)},flush(){
  check(writes.size<=490,'請分批提交')
  for(const {ref,data,kind} of writes.values())t[kind](ref,data)
 }}
}
function batch(db,{id,operations,entry,device,tagId}){
 check(valid(id)&&Array.isArray(operations)&&operations.length>0&&operations.length<=100)
 check(new Set(operations.map(q=>q.itemId)).size===operations.length,'每件物品只可選一次')
 return db.runTransaction(t=>{
  const group=db.doc('groups/'+id),prior=(t.get(group)).data()
  const fingerprint=hash([operations,entry,device,tagId])
  if(prior){check(prior.fingerprint===fingerprint,'操作 ID 重用');return prior.ids}
  const stage=staged(db,t),ids=[]
  for(const [index,q] of operations.entries()){
   check(['取用','歸位','盤點','撤銷'].includes(q.action))
   const op=commit(stage.db,{...q,id:hash([id,index]),group:id,tagId:tagId??null,entry:entry??null,device:device??null})
   ids.push(op.id)
  }
  stage.flush()
  t.create(group,{fingerprint,ids,at:hk()})
  return ids
 })
}
function renameLocation(db,{id,locationId,name,parent='',previous}){
 check(valid(id)&&valid(locationId)&&typeof name==='string'&&name.trim()===name&&name&&typeof parent==='string')
 return db.runTransaction(t=>{
  const ref=db.doc('locations/'+locationId),event=db.doc('locationEvents/'+id)
  const prior=(t.get(event)).data()
  const fingerprint=hash([locationId,name,parent,previous])
  if(prior){check(prior.fingerprint===fingerprint);return prior}
  const current=(t.get(ref)).data()
  check(current&&same(current,previous),'位置已變更')
  const alias=db.doc('locationNames/'+hash(name))
  const other=(t.get(alias)).data()
  check(!other||other.locationId===locationId,'位置名稱重複')
  const next={name,parent},record={locationId,at:hk(),before:current,after:next,fingerprint}
  check(!same(current,next),'無異動')
  if(name!==current.name){
   const rows=t.get(db.collection('items').where('data.locationId','==',locationId))
   const stage=staged(db,t)
   stage.db.newLocation={name,locationId}
   for(const row of rows.docs){
    const doc=row.data()
    if(!doc.data.已刪除)commit(stage.db,{id:hash([id,row.id]),itemId:row.id,version:doc.version,action:'位置更名',group:id,patch:{位置:name},confirmMove:true})
   }
   stage.flush()
   t.delete(db.doc('locationNames/'+hash(current.name)))
   t.set(alias,{locationId})
  }
  t.set(ref,next)
  t.create(event,record)
  t.set(db.doc('status/revision'),{id})
  return record
 })
}
function price(value){
 const raw=String(value??'').trim().replace(/^(?:HK)?\$\s*/i,'')
 if(raw===''||raw==='-')return null
 check(/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(raw),'價格格式')
 const [major,minor='']=raw.replace(/,/g,'').split('.')
 const cents=Number(major+minor.padEnd(2,'0'))
 check(Number.isSafeInteger(cents),'金額過大')
 return cents
}

function rejection(db,q,reason,sheet=false){
 if(!valid(q?.itemId)||!valid(q.id))return
 const id='failed_'+hash([q.id,q.itemId,reason,sheet])
 db.runTransaction(t=>{
  const ref=db.doc('events/'+id)
  if((t.get(ref)).data())return
  const doc=(t.get(db.doc('items/'+q.itemId))).data()
  const at=hk(),data=doc?.data??null
  const e={id,itemId:q.itemId,related:q.id,name:data?.名稱??String(q.patch?.名稱??'').slice(0,200),
   type:'未提交 · '+String(q.action||'修改').slice(0,40),result:'失敗',error:reason,observed:at,
   time:sheet?null:at,source:sheet?'試算表':'網站',device:sheet?null:typeof q.device==='string'?q.device.slice(0,120):null,
   entry:sheet?null:typeof q.entry==='string'?q.entry.slice(0,40):null,
   before:null,after:null,changes:{},from:null,to:null,delta:0,availableDelta:0,
   version:doc?.version??null,sync:'待同步',note:'未套用變更，版本為拒絕後觀測值'}
  t.create(ref,e)
  t.create(db.doc('queue/'+id),{done:false})
 })
}
function rollbackImport(db,group){
 check(valid(group))
 const entries=db.collection('events').where('group','==',group).get()
 const result={reverted:[],skipped:[]}
 for(const ref of entries.docs){
  const e=ref.data()
  if(e.type!=='首次觀測'||e.source!=='試算表'||e.before!==null)continue
  try{
   commit(db,{itemId:e.itemId,id:hash(['rollback',group,e.id]),version:e.version,action:'撤銷',related:e.id,note:'匯入批次復原'})
   result.reverted.push(e.itemId)
  }catch(err){
   if(err.message!=='版本衝突')throw err
   result.skipped.push(e.itemId)
  }
 }
 return result
}

function same(a,b){
 if(a===b)return true
 if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false
 return Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(k=>Object.prototype.hasOwnProperty.call(b,k)&&same(a[k],b[k]))
}
function hash(v){
 return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,JSON.stringify(v),Utilities.Charset.UTF_8).map(n=>(n&255).toString(16).padStart(2,'0')).join('')
}
function encodeValue(v){
 if(v===null)return {nullValue:null}
 if(Array.isArray(v))return {arrayValue:{values:v.map(encodeValue)}}
 if(typeof v==='object')return {mapValue:{fields:Object.fromEntries(Object.entries(v).map(([k,x])=>[k,encodeValue(x)]))}}
 if(typeof v==='string')return {stringValue:v}
 if(typeof v==='boolean')return {booleanValue:v}
 if(!Number.isFinite(v))throw Error('數值無效')
 return Number.isSafeInteger(v)?{integerValue:String(v)}:{doubleValue:v}
}
function decodeValue(v){
 if(v.mapValue)return Object.fromEntries(Object.entries(v.mapValue.fields||{}).map(([k,x])=>[k,decodeValue(x)]))
 if(v.arrayValue)return (v.arrayValue.values||[]).map(decodeValue)
 if('integerValue' in v)return Number(v.integerValue)
 if('nullValue' in v)return null
 return Object.values(v)[0]
}
function firestoreStore(){
 const {PROJECT_ID,OWNER_UID}=props.getProperties()
 check(valid(OWNER_UID)&&/^[a-z][a-z0-9-]{4,29}$/.test(PROJECT_ID||''),'設定不完整')
 const base='projects/'+PROJECT_ID+'/databases/(default)/documents'
 const prefix=base+'/personalInventory/'+OWNER_UID
 const token=ScriptApp.getOAuthToken()
 function api(name,body){
  const res=UrlFetchApp.fetch('https://firestore.googleapis.com/v1/'+name,{
   method:body?'post':'get',headers:{Authorization:'Bearer '+token},
   ...(body?{contentType:'application/json',payload:JSON.stringify(body)}:{}),
   muteHttpExceptions:true,followRedirects:false})
  const status=res.getResponseCode()
  if(status===404&&!body&&name.startsWith(prefix+'/')&&!name.includes('?'))return null
  if(status!==200)throw Error(status===403||status===401?'授權失效':'Firestore '+status)
  return JSON.parse(res.getContentText())
 }
 function snapshot(v){
  return {id:v?.name.split('/').pop(),exists:!!v,data:()=>v?decodeValue({mapValue:{fields:v.fields}}):undefined}
 }
 function get(r,tx){
  if(r.query){
   const response=api(prefix+':runQuery',{structuredQuery:r.query,...(tx?{transaction:tx}:{})})
   return {docs:response.filter(x=>x.document).map(x=>snapshot(x.document))}
  }
  if(!tx)return snapshot(api(r.path))
  const result=api(base+':batchGet',{documents:[r.path],transaction:tx})
  if(!result[0]?.found&&result[0]?.missing!==r.path)throw Error('Firestore read')
  return snapshot(result[0].found)
 }
 function doc(path){
  check(/^[A-Za-z]+\/[a-zA-Z0-9_-]+$/.test(path),'路徑無效')
  const r={path:prefix+'/'+path,get:()=>get(r),set:data=>runTransaction(t=>t.set(r,data)),delete:()=>runTransaction(t=>t.delete(r))}
  return r
 }
 function collection(name,where){
  const r={query:{from:[{collectionId:name}],...(where?{where}:{})},get:()=>get(r),
   where:(fieldPath,op,value)=>{check(op==='==');return collection(name,{fieldFilter:{field:{fieldPath},op:'EQUAL',value:encodeValue(value)}})}}
  return r
 }
 function runTransaction(fn){
  for(let i=0;i<4;i++){
   const tx=api(base+':beginTransaction',{options:{readWrite:{}}}).transaction
   const writes=[]
   function put(ref,data,create){
    writes.push({update:{name:ref.path,fields:encodeValue(data).mapValue.fields},...(create?{currentDocument:{exists:false}}:{})})
   }
   try{
    const result=fn({get:r=>get(r,tx),set:(r,v)=>put(r,v,false),create:(r,v)=>put(r,v,true),delete:r=>writes.push({delete:r.path})})
    api(base+':commit',{transaction:tx,writes})
    return result
   }catch(error){
    try{api(base+':rollback',{transaction:tx})}catch{}
    if(error.message!=='Firestore 409'||i===3)throw error
    Utilities.sleep(120*(i+1))
   }
  }
 }
 return {doc,collection,runTransaction,requireLocations:true}
}
function documents(q){return q.get().docs.map(r=>({key:r.id,...r.data()}))}
function revision(db){return db.doc('status/revision').get().data()?.id||''}
function bump(db){db.doc('status/revision').set({id:Utilities.getUuid(),at:hk()})}
function send(payload){
 const db=firestoreStore()
 if(payload.ack){
  for(const id of payload.failures||[]){
   check(valid(id)&&id.startsWith('failed_')&&db.doc('events/'+id).get().data()?.result==='失敗')
   db.doc('queue/'+id).set({done:true,at:hk()})
  }
  for(const receipt of payload.ack)acknowledge(db,receipt)
  bump(db)
  return {ok:true}
 }
 const result=reconcile(db,payload.rows,payload.reason)
 const old=documents(db.collection('activeIssues'))
 for(const issue of old)if(!result.issues.some(r=>r.key===issue.key))db.doc('activeIssues/'+issue.key).delete()
 for(const issue of result.issues)if(!old.some(r=>r.key===issue.key)){
  rejection(db,{itemId:issue.itemId,id:issue.key,patch:issue.row},issue.error,true)
  db.doc('activeIssues/'+issue.key).set(issue)
 }
 if(!same(old.map(x=>x.key).sort(),result.issues.map(x=>x.key).sort()))bump(db)
 result.events=documents(db.collection('queue').where('done','==',false)).map(x=>db.doc('events/'+x.key).get().data())
 result.events.sort((a,b)=>a.observed.localeCompare(b.observed)||a.version-b.version)
 result.locations=documents(db.collection('locations'))
 result.tags=documents(db.collection('tags'))
 return result
}
function authenticated(token){
 const {WEB_API_KEY,OWNER_UID,PROJECT_ID}=props.getProperties()
 if(!valid(OWNER_UID)||!WEB_API_KEY||typeof token!=='string'||token.length>8192)return false
 const parts=token.split('.')
 if(parts.length!==3)return false
 const claims=JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(parts[1])).getDataAsString())
 if(claims.aud!==PROJECT_ID||claims.iss!=='https://securetoken.google.com/'+PROJECT_ID||claims.sub!==OWNER_UID||!(claims.exp>Date.now()/1000))return false
 // Authentication requires Firebase's own token verification, not just decoded claims.
 const r=UrlFetchApp.fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key='+encodeURIComponent(WEB_API_KEY),{
  method:'post',contentType:'application/json',payload:JSON.stringify({idToken:token}),muteHttpExceptions:true,followRedirects:false})
 if(r.getResponseCode()!==200)return false
 const user=JSON.parse(r.getContentText()).users?.[0]
 return user?.localId===OWNER_UID&&!user.disabled&&claims.auth_time>=Number(user.validSince||0)
}
function dispatch(db,path,body){
 const read=name=>documents(db.collection(name))
 if(path==='/revision')return {revision:revision(db),status:props.getProperty('STATUS'),last:props.getProperty('LAST')}
 if(path==='/items'&&!body){
  const snaps=new Map(read('snapshots').map(s=>[s.key,s])),issues=new Map(read('activeIssues').map(s=>[s.itemId,s]))
  return read('items').map(i=>({...i,issue:issues.get(i.key),synced:snaps.get(i.key)?.version===i.version,at:snaps.get(i.key)?.at}))
 }
 if(path==='/issues')return read('activeIssues')
 if(path==='/directory')return {locations:read('locations'),tags:read('tags')}
 if(path==='/history'){
  const q=new Map(read('queue').map(x=>[x.key,x]))
  return read('events').map(x=>({...x,delivery:q.get(x.id)})).sort((a,b)=>b.observed.localeCompare(a.observed)||b.version-a.version)
 }
 if(path==='/imports'){
  const groups=new Map()
  for(const e of read('events'))if(e.type==='首次觀測'&&e.group)groups.set(e.group,(groups.get(e.group)||0)+1)
  return Array.from(groups,([id,count])=>({id,count}))
 }
 if(path.startsWith('/tags/')){
  const id=path.slice(6);check(valid(id))
  const tag=db.doc('tags/'+id).get().data()
  check(tag?.enabled,'標籤已停用')
  return tag
 }
 check(body&&typeof body==='object')
 if(path==='/retry'){if(body.auto)syncRows('網站異動');else retryNow();return {ok:true}}
 if(path==='/items'){const {group,...operation}=body;return commit(db,operation)}
 if(path==='/batch')return {ids:batch(db,body)}
 if(path==='/rollback')return rollbackImport(db,body.id)
 if(path==='/locations'){
  const result=body.locationId?renameLocation(db,body):{locationId:registerLocation(db,body.name,body.parent)}
  bump(db);return result
 }
 if(path==='/tags'){
  const {tagId,locationId,enabled}=body
  check(valid(tagId)&&valid(locationId)&&typeof enabled==='boolean')
  db.runTransaction(t=>{
   const ref=db.doc('tags/'+tagId)
   const old=t.get(ref).data()
   check(t.get(db.doc('locations/'+locationId)).exists&&(!old||old.locationId===locationId))
   t.set(ref,{locationId,enabled})
  })
  bump(db);return {tagId}
 }
 if(path==='/resolve'){
  const {key,choice}=body;check(valid(key))
  const p=db.doc('activeIssues/'+key).get().data()
  check(p,'衝突已過期')
  if(choice==='location'&&p.error==='未知位置待確認')registerLocation(db,p.row.位置)
  else{
   check(['web','sheet'].includes(choice)&&p.error==='同欄衝突')
   db.runTransaction(t=>{
    const ref=db.doc('decisions/'+key),old=t.get(ref).data()
    check(t.get(db.doc('items/'+p.itemId)).data()?.version===p.version,'版本過期')
    if(!old)t.create(ref,{choice,at:hk(),itemId:p.itemId})
    else check(old.choice===choice)
   })
  }
  bump(db);return {ok:true}
 }
 throw Error('不支援此操作')
}
function doPost(e){
 const output=x=>ContentService.createTextOutput(JSON.stringify(x)).setMimeType(ContentService.MimeType.JSON)
 let db,body,path
 try{
  if(props.getProperty('ENABLED')!=='yes'||e.postData.contents.length>200000)return output({status:403})
  const input=JSON.parse(e.postData.contents)
  if(!authenticated(input.token))return output({status:403})
  db=firestoreStore();body=input.body;path=input.path
  return output({status:200,data:dispatch(db,path,body)})
 }catch(err){
  if(!db)return output({status:403})
  const known=/^[\u3400-\u9fff A-Z]+$/.test(err.message)&&err.message!=='授權失效'
  if(known&&body&&['/items','/batch'].includes(path)){
   const ops=path==='/batch'?body.operations:[body]
   if(Array.isArray(ops)&&ops.length<=100)for(const op of ops)try{rejection(db,{...op,id:body.id},err.message)}catch{}
  }
  return output({status:known?409:503,error:known?err.message:'結果未確認，請重試'})
 }
}
