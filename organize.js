// Optional metadata. Person, item and box references are kept in owner-only
// preferences, never in a note replicated to a memo-only display.
let folder5='',importantOnly5=false
const relationPickers5=new WeakMap()
function relations5(){return Array.isArray(pref().links5)?pref().links5:[]}
function relation5(note){
 if(!note||guestMode()||maskedDisplay())return
 return relations5().find(r=>r?.key===MemoModel.key(note))
}
function metaWords5(x){
 return [x.text,x.folder,x.tags,x.important?'重要':'',relation5(x)?.name].filter(Boolean).join(' ')
}
function tags5(raw){
 return [...new Set((raw||'').split(/[ ,，、#\n]+/).map(x=>x.trim()).filter(Boolean))]
}
function classify5(items){
 const folders=[...new Set(items.map(x=>x.folder).filter(Boolean))]
 const tagSet=[...new Set(items.flatMap(x=>tags5(x.tags)))]
 const options=(arr,key)=>arr.map(name=>`<option value="${esc(key+name)}" ${folder5===key+name?'selected':''}>${esc((key==='t'?'#':'')+name)}</option>`).join('')
 if(folder5&&!(folder5[0]==='t'?tagSet:folders).includes(folder5.slice(1)))folder5=''
 return `<div class="classify5">
 <label>${mark31('folder')}<select id="memoFolder5" aria-label="選擇資料夾或標籤">
 <option value="">全部資料夾與標籤</option>${folders.length?'<optgroup label="資料夾">'+options(folders,'f')+'</optgroup>':''}${tagSet.length?'<optgroup label="標籤">'+options(tagSet,'t')+'</optgroup>':''}</select></label>
 <button data-act="important5" aria-pressed="${importantOnly5}">${mark31('star')}重要</button></div>`
}
function include5(x,needle){
 if(importantOnly5&&!x.important)return false
 if(folder5&&(folder5[0]==='f'?x.folder!==folder5.slice(1):!tags5(x.tags).includes(folder5.slice(1))))return false
 return !needle||metaWords5(x).toLocaleLowerCase().includes(needle)
}
function chips5(x){
 const values=[x.folder,...tags5(x.tags).map(t=>'#'+t)].filter(Boolean)
 if(!x.important&&!values.length)return ''
 return `<small class="chips5">${x.important?mark31('star')+' 重要 ':''}${values.map(esc).join('　')}</small>`
}
function relationRow5(x,i){
 const r=relation5(x)
 if(!r)return ''
 return btn('related5:'+i,mark31('tie')+`<span>${esc(r.name)}</span>`+I('chevron-right'),'relation5')
}
function openRelation5(i){
 const note=modules.memos.items[i],r=relation5(note)
 if(!r||guestMode())return
 if(r.kind==='person'){
  const event=r.anchor&&L().events.find(x=>x.id===r.anchor)
  const ids=L().people.map((x,j)=>x.name===r.name?j:-1).filter(j=>j!==-1)
  const idx=event?event.person:ids.length===1?ids[0]:-1
  if(idx>=0&&L().people[idx])return act('person:'+idx)
 }
 if(r.kind==='box'){
  const hit=db.boxes.map((x,j)=>x.name===r.name?j:-1).filter(j=>j!==-1)
  if(hit.length===1)return act('boxView:'+hit[0])
 }
 if(r.kind==='item'&&r.anchor)return inventoryView.find5('',r.anchor)
 if(r.kind==='page'&&['itemsHome','display','weather','activity','library'].includes(r.anchor))return openPage(r.anchor)
 layer='link5'
 sheet('需要重新選擇關聯','<p>原項目已變更或有重名，請在備忘中重新選擇。</p>',btn('note:'+i,'編輯備忘','primary'))
}
function editMeta5(m={}){
 const folders=[...new Set(modules.memos.items.map(x=>x.folder).filter(Boolean))]
 return `<details id="details5" class="editMeta5"><summary>${mark31('folder')}分類、重要程度${guestMode()?'':'與關聯'}${mark31('down5')}</summary>
 <label>資料夾<input maxlength="40" id="folder5" list="folderOptions5" value="${esc(m.folder||'')}" placeholder="例如　私人計畫"></label>
 <datalist id="folderOptions5">${folders.map(n=>'<option value="'+esc(n)+'"></option>').join('')}</datalist>
 <label>標籤<input maxlength="140" id="tags5" value="${esc(m.tags||'')}" placeholder="用空格或逗號分隔"></label>
 <label class="flag5"><input id="flag5" type="checkbox" ${m.important?'checked':''}>${mark31('star')}標為重要</label>
 ${guestMode()?'':'<label>私人關聯<select id="link5" aria-label="私人關聯"></select></label><small id="linksInfo5" role="status">可連結人物、保管箱、物品或其他功能。</small>'}
 </details>`
}
function bindLinks5(index){
 const picker=$('#link5')
 if(!picker||guestMode())return
 const current=relation5(modules.memos.items[index])
 const items=[null]
 relationPickers5.set(picker,items)
 picker.add(new Option('沒有關聯','0'))
 function add(group,entries,kind){
  if(!entries.length)return
  const groupEl=document.createElement('optgroup');groupEl.label=group
  for(const entry of entries){
   const ref={kind,...entry}
   const o=new Option(ref.name,String(items.length))
   items.push(ref);groupEl.append(o)
  }
  picker.append(groupEl)
 }
 if(current){
  picker.add(new Option('保留 · '+current.name,'1',true,true));items.push(current)
 }
 const anchor=new Map()
 for(const event of L().events)if(!anchor.has(event.person)&&event.id)anchor.set(event.person,event.id)
 add('人物',L().people.map((p,i)=>({name:p.name,anchor:anchor.get(i)||''})),'person')
 add('保管箱',db.boxes.map(b=>({name:b.name})),'box')
 add('功能',['itemsHome','display','weather','activity','library'].map(s=>({name:secondary[s],anchor:s})),'page')
 $('#details5').addEventListener('toggle',async function(){
  if(!this.open||!picker.isConnected||picker.dataset.loaded)return
  const hint=$('#linksInfo5')
  picker.dataset.loaded='1'
  try{
   const rows=await inventoryView.targets5()
   if(!picker.isConnected||guestMode()||!db)return
   add('物品',rows.map(x=>({name:x.data.名稱,anchor:x.key})),'item')
   hint.textContent='關聯只在擁有人登入後顯示。'
  }catch{if(hint.isConnected){hint.textContent='暫時讀不到物品，仍可選擇其他關聯。';delete picker.dataset.loaded}}
 })
}
function meta5(){
 const clean=id=>($(id)?.value||'').trim().replace(/[<>"']/g,'')
 const folder=clean('#folder5'),tags=tags5(clean('#tags5')).join(' ')
 return {...(folder?{folder}:{}),...(tags?{tags}:{}),...($('#flag5')?.checked?{important:true}:{})}
}
async function persistNote5(m,index,action){
 const picker=$('#link5'),refs=picker&&relationPickers5.get(picker)
 const ref=refs?.[+picker.value]
 const note=m.items[Math.max(0,index)]
 const previous=relation5(note)
 if(!await put('memos',m))return false
 if(!db||action!=='storeNote'||guestMode()||!refs||previous===ref||!ref&&!previous)return true
 const key=MemoModel.key(note)
 const links5=relations5().filter(x=>x.key!==key)
 if(ref)links5.push({...ref,key})
 try{
  if(await put('prefs',{...pref(),links5})){pref().links5=links5;return true}
 }catch{}
 if(!db)return false
 lostRelation5=true
 return true
}
let lostRelation5=false
document.addEventListener('input',e=>{
 if(e.target.matches('#flag5,#folder5,#tags5')&&layer==='note'&&dlg.open)saveForm()
})
document.addEventListener('change',e=>{
 if(e.target.id!=='memoFolder5'||!db)return
 folder5=e.target.value;memoLimit=50
 $('#memoList').innerHTML=memoList();$('#memoFolder5')?.focus({preventScroll:true})
})
document.addEventListener('session-locked',()=>{
 folder5='';importantOnly5=lostRelation5=false
})
// This database is local to this browser and keyed by deployment + signed-in
// owner. It is never queried from the memo-only or logged-out branch.
const deviceData5=(()=>{
 let connection
 function owner(){
  const uid=window.inventoryScope?.()
  if(!db||!uid||guestMode()||maskedDisplay())return null
  return new URL('./',location.href).pathname+'|'+uid
 }
 function open(){
  if(!connection)connection=new Promise((ok,no)=>{
   const req=indexedDB.open('personalos-private-v5',1)
   req.onupgradeneeded=()=>req.result.createObjectStore('copies')
   req.onerror=()=>{connection=null;no(req.error)}
   req.onsuccess=()=>ok(req.result)
  })
  return connection
 }
 async function transact(scope,key,change){
  if(!scope||owner()!==scope)throw Error('scope')
  const conn=await open()
  if(owner()!==scope)throw Error('scope')
  return new Promise((ok,no)=>{
   const tx=conn.transaction('copies',change?'readwrite':'readonly'),store=tx.objectStore('copies')
   const k=scope+'|'+key,req=store.get(k)
   let value
   req.onsuccess=()=>{
    if(owner()!==scope){tx.abort();return}
    try{
     value=change?change(req.result):req.result
     if(change){if(value==null)store.delete(k);else store.put(value,k)}
    }catch{tx.abort()}
   }
   tx.oncomplete=()=>owner()===scope?ok(value):no(Error('scope'))
   tx.onabort=()=>no(tx.error||Error('cancelled'))
  })
 }
 return {owner,transact}
})()

const versions5=(()=>{
 let current=0,timer=0,previous='',records=[]
 const owner=deviceData5.owner,transact=deviceData5.transact
 const reset=()=>{current++;clearTimeout(timer);previous='';records=[]}
 document.addEventListener('session-locked',reset)
 const msg=text=>{if($('#versionMsg5'))$('#versionMsg5').textContent=text}
 async function list(){
  const stage=$('#versionList5'),scope=owner(),ticket=++current
  if(!stage||!scope)return
  try{
   const rows=await transact(scope,'versions')
   if(!stage.isConnected||ticket!==current)return
   records=rows||[]
   stage.innerHTML=records.map(r=>line(time(r.created)+'<small>'+esc(r.note)+'</small>','核對','readVersion5:'+r.created)).join('')||'<small>目前還沒有可核對的版本。</small>'
  }catch{msg('無法讀取本機歷史版本，仍可手動下載備份。')}
 }
 async function capture(manual=false){
  const scope=owner()
  if(!scope)return
  try{
   if(pendingChanges().length||typeof backupPayload!=='function')throw Error('pending')
   const raw=backupPayload(),{data,created}=JSON.parse(raw)
   const value=JSON.stringify(data)
   if(!manual&&previous===value)return
   if(!Object.values(data).some(Boolean))throw Error('empty')
   const label='現金 '+db.log.length+' 筆 · 借還 '+L().events.length+' 筆 · 備忘 '+modules.memos.items.length+' 則'
   const note=(manual?'手動':'自動')+' · '+label
   await transact(scope,'versions',(rows=[])=>{
    if(rows.length&&JSON.stringify(JSON.parse(rows[0].raw).data)===value&&!manual)return rows
    const record={raw,created,note}
    return [record,...rows.filter(x=>x.created!==created)].slice(0,10)
   })
   previous=value
   if(manual){msg('已保留本機版本。');list()}
  }catch{if(manual)msg('未能建立版本，請核對同步狀態及瀏覽器可用空間。')}
 }
 function schedule(){
  if(!owner()||busy||dlg.open||typeof backupPayload!=='function')return
  clearTimeout(timer);timer=setTimeout(()=>capture(),1450)
 }
 function read(created){
  if(!owner()||sub!=='backup'||dlg.open)return
  const record=records.find(r=>r.created===created)
  if(!record)return
  try{previewRestore5(record.raw)}
  catch{forgetRestore();msg('這個版本未通過核對，沒有變更現有資料。')}
 }
 return {schedule,capture,list,read}
})()
function historyControls5(){
 return `<h2>本機歷史版本</h2><p class="info">在這台裝置保留最近 10 份已確認的現金、借還款、備忘與偏好。可核對差異後再還原。物品請使用物品操作紀錄復原。清除網站資料會移除本機版本。</p>${btn('saveVersion5',mark31('backup')+'儲存目前版本','line')}<small id="versionMsg5" role="status"></small><div id="versionList5"></div>`
}
