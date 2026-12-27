const inventoryView=(()=>{
 const api='https://script.google.com/macros/s/AKfycbyXdKF0LO7tTwGNBWNOew5UPVjvRMd1JFrUn7ud05qnXxTCsA58TM4qRfoFoD3eMlit/exec' // 部署後填入受信任的 HTTPS API 根網址
 let item='',epoch=0,selected5=''
 let recent=null,filterText='',scopeMode=0,locationName='',question=null
 function ask(title,explanation,yes='確定'){
  if(dlg.open||!db||guestMode()||maskedDisplay())return Promise.resolve(false)
  const origin=document.activeElement,scope=epoch
  return new Promise(resolve=>{
   layer='itemDecision'
   question={resolve,origin,scope}
   sheet(esc(title),'<p class="info">'+esc(explanation)+'</p>',btn('close','取消','secondary')+btn('approveItem',esc(yes),'primary'))
  })
 }
 function answer(confirmed=false){
  if(!question)return
  const {resolve,origin,scope}=question;question=null
  if(layer==='itemDecision'){dlg.close();layer='';returnControl=null;syncHistory()}
  if(origin?.isConnected)origin.focus({preventScroll:true})
  resolve(confirmed&&scope===epoch)
 }
 function resetFind(){selected5='';filterText=locationName='';scopeMode=0}
 document.addEventListener('session-locked',()=>{resetFind();answer(false)})
// A cached owner read is separate from the server revision. Replay only
 // explicitly submitted commands, with their original version and operation ID.
 let replaying5=null,refreshQueue5
 const itemStore5=(scope,key,change)=>deviceData5.transact(scope,'items-'+key,change)
 const scope5=()=>deviceData5.owner()
 function remember5(rows){
  const owner=scope5()
  if(owner&&Array.isArray(rows))itemStore5(owner,'latest',()=>({at:Date.now(),rows})).catch(()=>{})
  return rows
 }
 async function pending5(root){
  const scope=scope5()
  if(!scope||!root?.isConnected)return
  try{
   const saved=await itemStore5(scope,'queued')||[]
   if(!root.isConnected||scope!==scope5())return
   const expanded=new Set([...root.querySelectorAll('.outbox5 details[open]')].map(x=>x.dataset.operation))
   root.querySelector('.outbox5')?.remove()
   if(!saved.length)return
   const bar=node(root,'aside');bar.className='outbox5';root.prepend(bar)
   node(bar,'strong','這台裝置有 '+saved.length+' 筆物品操作待確認')
   for(const task of saved){
    const row=node(bar,'details')
    row.dataset.operation=task.payload.id
    row.open=expanded.has(task.payload.id)
    node(row,'summary',(task.payload.patch?.名稱||'庫存操作')+' · '+(task.error||'等待網路'))
    node(row,'p',time(task.at)+' · 尚未列入下方已確認庫存。')
    if(task.payload.patch)for(const [k,v] of Object.entries(task.payload.patch))node(row,'p',k+'　'+photoLabel5(k,v))
    if(task.payload.operations)for(const op of task.payload.operations)node(row,'p',op.action+' × '+op.amount)
    if(task.error){
     button(row,'保留本機副本',()=>exportCopy(JSON.stringify(task)))
     button(row,'我已核對，移除待確認操作',async()=>{
      if(!await ask('移除待確認操作？','只移除這筆尚未確認的本機操作。正式紀錄不會變更。','移除'))return
      await itemStore5(scope,'queued',xs=>(xs||[]).filter(x=>x.payload.id!==task.payload.id))
      pending5(root)
     })
    }
   }
   button(bar,'重新核對',()=>replay5(true))
  }catch{}
 }
 async function enqueue5(payload,root){
  const scope=scope5()
  if(!scope)throw Error('請重新登入')
  const task={payload,at:Date.now(),error:''}
  await itemStore5(scope,'queued',(xs=[])=>xs.some(x=>x.payload.id===payload.id)?xs:xs.concat(task))
  if(scope!==scope5())return
  clearPending()
  if(!root.isConnected)return
  root.inert=false;editing=null
  root.replaceChildren()
  node(root,'p','已保留在這台裝置，尚未同步。連線後會核對原操作與版本。')
  await pending5(root)
  button(root,'返回物品管理',()=>{if(trail.at(-1)?.[0]==='itemsHome')backPage();else openPage('itemsHome')})
  if(navigator.onLine)replay5()
 }
 async function replay5(manual=false){
  const scope=scope5(),current=epoch
  if(!scope||!navigator.onLine||replaying5)return
  replaying5=scope
  try{
   const tasks=await itemStore5(scope,'queued')
   // A pending conflict needs an explicit decision. Leave its controls and focus intact.
   if(!tasks?.length||(!manual&&tasks.every(task=>task.error)))return
   let changed=false
   for(const task of tasks){
    if(!navigator.onLine||scope!==scope5()||epoch!==current)break
    if(task.error&&!manual)continue
    const body=task.payload
    try{
     await request(body.operations?'/batch':'/items',body)
     if(scope!==scope5()||epoch!==current)return
     await itemStore5(scope,'queued',xs=>(xs||[]).filter(x=>x.payload.id!==body.id))
     changed=true
    }catch(err){
     await itemStore5(scope,'queued',xs=>(xs||[]).map(x=>x.payload.id===body.id?{...x,error:err.status===409?'版本衝突，請核對':'未確認，請重試'}:x))
     if(err.status!==409)break
    }
   }
   if(scope!==scope5()||current!==epoch)return
   if(changed)await getItems().catch(()=>{})
   const root=document.querySelector('#inventoryPanel')
   if(!root)return
   if(changed&&!root.dataset.dirty&&!root.querySelector('form,input:focus,details[open]')&&!dlg.open){
    if(root.dataset.page==='inventory'){
     root.replaceChildren();node(root,'p','已確認物品操作。試算表狀態請到同步狀態查看。')
     button(root,'物品管理',()=>openPage('itemsHome'))
    }else await load(root,root.dataset.page)
   }
   pending5(root)
  }catch{}finally{replaying5=null}
 }
 function recheck5(){
  clearTimeout(refreshQueue5)
  if(!navigator.onLine||!scope5())return
  refreshQueue5=setTimeout(()=>replay5(),350)
 }
 addEventListener('online',recheck5)
 document.addEventListener('session-locked',()=>{clearTimeout(refreshQueue5)})
 async function cached5(root,page,seq){
  const scope=scope5()
  if(!scope)return
  const last=await itemStore5(scope,'latest').catch(()=>null)
  if(!root.isConnected||scope!==scope5()||root.dataset.seq!==seq)return
  const rows=last?.rows||[]
  root.replaceChildren()
  const state=node(root,'p',(last?'離線 · 上次確認於 '+time(last.at):'離線 · 還沒有本機庫存副本')+'。連線後請重新核對庫存。')
  state.className='notice'
  recovery(root,page);pending5(root)
  if(page==='inventory'){
   if(editing&&!rows.length)return
   return register(root,rows)
  }
  if(page==='itemsHome'){
   resetTag();editing=null;item=''
   if(last)inventoryHome(root)(rows)
   else button(root,'快速登記',()=>openPage('inventory'))
  }else if(page==='itemFind'&&last)find(root,rows)
  else if(['itemTake','itemBack','itemCheck'].includes(page)&&last)stock(root,page,filterScope5(root,active(rows)))
  else if(page==='itemMore')links(root,[['inventory','快速登記'],['itemCheck','盤點']])
  else node(root,'p','這個操作需要連線後使用。')
  button(root,'重新讀取',()=>load(root,page))
 }

 const filterScope5=(root,rows)=>scope(root,rows)
 function getItems(){
  const owner=window.inventoryScope?.()
  if(!owner)return Promise.reject(Error('請先登入'))
  if(!navigator.onLine)return itemStore5(scope5(),'latest').then(v=>v?.rows||[])
  if(recent?.owner===owner&&Date.now()<recent.until)return recent.value
  const slot={owner,until:Date.now()+15000,value:request('/items').then(rows=>owner===window.inventoryScope?.()?remember5(rows):[])}
  recent=slot
  slot.value.then(()=>{if(recent===slot)recent=null},()=>{if(recent===slot)recent=null})
  return slot.value
 }
 let pushTimer
 let pendingKey=''
 function bindScope(){
  const scope=window.inventoryScope?.()
  if(scope)pendingKey='inventory-pending:'+location.pathname+':'+scope
 }
 function clearPending(){try{sessionStorage.removeItem(pendingKey)}catch{}}
 document.addEventListener('session-locked',()=>{recent=null;clearTimeout(pushTimer);epoch++;scan++;place=null;tagId='';editing=null;item='';clearPending();document.querySelector('#inventoryPanel')?.replaceChildren()})
 async function request(path,body){
  if(body)recent=null
  if(!api)throw Error('尚未連接物品服務')
  if(api.startsWith('https://script.google.com/')){
   const route=path.startsWith('/watch?')?'/revision':path
   const response=await fetch(api,{method:'POST',credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({path:route,body,token:await inventoryToken()})})
   const result=await response.json()
   if(body||result.status!==200)recent=null
   if(result.status!==200){
    const error=Error(result.status===403?'請重新登入或檢查擁有者權限':result.error||'未確認')
    error.status=result.status
    throw error
   }
   if(body&&['/items','/batch','/locations','/tags','/resolve','/rollback'].includes(route)){
    clearTimeout(pushTimer)
    pushTimer=setTimeout(()=>request('/retry',{auto:true}).catch(()=>{}),900)
   }
   return result.data
  }
  const r=await fetch(api+path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+await inventoryToken(),'Content-Type':'application/json'},body:JSON.stringify(body),cache:'no-store',redirect:'error'})
  if(!r.ok){
   const error=Error(r.status===403?'沒有權限':(await r.json().catch(()=>({}))).error||'未確認')
   error.status=r.status
   throw error
  }
  return r.json()
 }
 function node(parent,tag,text){
  const n=document.createElement(tag);parent.append(n)
  if(text!=null)n.textContent=text
  return n
 }
 function button(parent,text,fn){
  const b=node(parent,'button',text);b.type='button';b.className='line';b.onclick=fn;return b
 }
 function historyView(root,events){
  const summary=node(root,'div');summary.className='invHistoryHead'
  const resultCount=node(summary,'strong');resultCount.setAttribute('role','status')
  const box=node(root,'details');box.className='historyOptions'
  node(box,'summary','篩選操作紀錄')
  const filters=node(box,'section'),inputs=['日期','物品','位置','操作類型','裝置','來源'].map((name,i)=>{
   const n=node(filters,'input');n.placeholder=name;n.setAttribute('aria-label',name)
   if(!i)n.type='date'
   n.oninput=draw;return n
  })
  button(summary,'匯出全部 · JSON',()=>{
   const a=document.createElement('a');a.download='PersonalOS-history.json'
   a.href=URL.createObjectURL(new Blob([JSON.stringify(events,null,2)],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
  })
  filters.className='invFilters'
  const list=node(root,'article');list.className='invTiles timelineTiles'
  let limit=40
  inputs.forEach(n=>n.oninput=()=>{limit=40;draw()})
  function draw(){
   list.replaceChildren()
   if(item)button(list,'顯示全部物品',()=>{item='';draw()})
   let count=0
   for(const e of events){
    const time=e.time||e.observed
    if(item&&e.itemId!==item||![time,[e.name,e.before?.名稱,e.itemId],[e.from,e.to],e.type,e.device,e.source].every((v,i)=>String(v??'').toLowerCase().includes(inputs[i].value.toLowerCase())))continue
    count++
    if(count>limit)continue
    const d=node(list,'details')
    const summary=node(d,'summary')
    if(typeof mark31==='function')node(summary,'i').innerHTML=mark31(e.type==='取用'?'arrow-up-right':e.type==='歸位'?'arrow-down-left':'clock-3')
    node(summary,'small',(e.time?'':'觀測 ')+time)
    node(summary,'strong',e.name||e.itemId)
    node(summary,'b',e.type)
    node(d,'p',e.source+' · '+(e.result==='失敗'?e.error:'已儲存')+' · '+(e.delivery?.done?'已同步':'待同步')+' '+(e.note||''))
    for(const [k,v] of Object.entries(e.changes||{}))node(d,'p',k+'　'+JSON.stringify(photoLabel5(k,v.舊))+' → '+JSON.stringify(photoLabel5(k,v.新)))
    button(d,'只看這件物品',()=>{item=e.itemId;draw()})
    d.ontoggle=()=>{if(d.open&&!d.querySelector('pre'))node(d,'pre',JSON.stringify(e,photoLabel5,2))}
   }
   resultCount.textContent='共 '+count+' 筆'
   if(!count)node(list,'p','沒有符合的紀錄')
   if(count>limit)button(list,'顯示更多 · 還有 '+(count-limit)+' 筆',()=>{limit+=40;draw()})
  }
  draw()
 }
 function problems(root,issues){
  bindScope()
  const alert=node(root,'aside');alert.className='invTiles'
  for(const problem of issues){
   const d=node(alert,'details')
   node(d,'summary',problem.error+' · '+(problem.row?.名稱||problem.current?.名稱||problem.itemId))
   node(d,'pre',JSON.stringify({網站:problem.current,試算表:problem.row},null,2))
   function choose(label,choice){
    button(d,label,async()=>{
     try{
      await request('/resolve',{key:problem.key,choice})
      d.replaceChildren('已確認，等待下次同步')
     }catch(e){node(d,'p',e.message)}
    })
   }
   if(problem.error==='同欄衝突'){choose('保留網站衝突欄位','web');choose('採用試算表衝突欄位','sheet')}
   if(problem.error==='未知位置待確認')choose('建立此位置','location')
  }
 }
 let editing=null,place=null,entry='網站',tagId='',scan=0
 const msgError=(root,e)=>node(root,'p',e.message||'操作失敗')
 const active=items=>items.filter(i=>!i.data.已刪除)
 function field(parent,label,value='',type='text'){
  const n=node(node(parent,'label',label),'input')
  n.type=type;n.value=value
  if(type==='number'){n.min=0;n.step=1;n.inputMode='numeric'}
  return n
 }
 function links(root,pairs){
  const grid=node(root,'div');grid.className='invTiles invLinks'
  const symbols={itemFind:'search',inventory:'plus',itemTake:'arrow-up-right',itemBack:'arrow-down-left',itemMore:'layout-grid',itemPlaces:'house',itemTags:'tag',itemCheck:'list-checks',audit:'clock-3',itemSync:'swap'}
  for(const [route,title] of pairs){
   const tile=button(grid,'',()=>{
   if(route==='inventory')editing=null
   if(route==='itemFind')resetFind()
   if(route==='audit')item=''
   openPage(route)
  })
   tile.dataset.route=route
   if(typeof mark31==='function')node(tile,'i').innerHTML=mark31(symbols[route])
   node(tile,'span',title)
  }
  return grid
 }
 function inventoryHome(root){
  const lead=node(root,'div');lead.className='invLead'
  const status=node(lead,'div','讀取庫存中…')
  status.setAttribute('role','status')
  const lookup=button(lead,'',()=>{resetFind();openPage('itemFind')})
  lookup.className='invLookup'
  lookup.dataset.route='itemFind'
  node(lookup,'i').innerHTML=mark31('search');node(lookup,'span','搜尋物品、位置或類別')
  links(root,[['inventory','快速登記'],['itemTake','取用'],['itemBack','歸位'],['itemCheck','盤點']]).classList.add('invPrimary')
  const places=node(root,'div');places.className='placeIndex'
  node(root,'h2','管理工具')
  links(root,[['audit','操作紀錄'],['itemSync','同步狀態'],['itemPlaces','位置管理'],['itemTags','實體標籤'],['itemMore','更多']])
  return rows=>{
   const live=active(rows),counts=new Map()
   let out=0,stock=0,issues=0,pending=0
   for(const {data:a} of live){
    out+=a.取用中||0;stock+=a.在位||0
    if(a.位置)counts.set(a.位置,(counts.get(a.位置)||0)+1)
   }
   for(const row of rows){if(row.issue)issues++;if(!row.synced)pending++}
   status.replaceChildren()
   const stats=node(status,'div');stats.className='invStats'
   for(const [text,n,mode] of [['物品種類',live.length,0],['在位件數',stock,1],['取用件數',out,2]]){
    const link=button(stats,'',()=>{resetFind();scopeMode=mode;openPage('itemFind')})
    node(link,'small',text);node(link,'b',n.toLocaleString('zh-HK'))
   }
   const state=button(status,issues?issues+' 筆待確認':pending?pending+' 筆待同步':'查看同步狀態',()=>openPage('itemSync'))
   state.className='invState';node(state,'i').innerHTML=mark31('chevron-right')
   const locations=[...counts].sort((a,b)=>b[1]-a[1])
   if(!locations.length){node(places,'p',live.length?'還沒有指定位置':'尚無物品，可從快速登記開始。');return}
   const head=node(places,'h2','存放位置')
   button(head,'全部 '+locations.length+' 處',()=>{resetFind();openPage('itemFind')}).className='link'
   for(const [name,n] of locations.slice(0,4)){
    const row=button(places,'',()=>{resetFind();locationName=name;openPage('itemFind')})
    node(row,'i').innerHTML=mark31('house');node(row,'span',name);node(row,'small',n+' 種');node(row,'i').innerHTML=mark31('chevron-right')
   }
  }
 }
 function scope(root,items){
  if(!place)return items
  node(root,'p','目前位置 · '+place.name)
  button(root,'查看所有位置',()=>{resetTag();load(root,root.dataset.page)})
  return items.filter(i=>i.data.locationId===place.key)
 }
 function resetTag(){
  scan++;place=null;entry='網站';tagId=''
  if(location.hash.startsWith('#tag/'))history.replaceState(history.state,'',location.pathname+location.search)
 }
 function guard(root,fn){
  return async()=>{
   if(root.inert)return
   root.inert=true
   try{await fn()}catch(e){msgError(root,e)}finally{root.inert=false}
  }
 }
 async function submit(root,q,success){
  if(root.inert)return
  const key=JSON.stringify(q),owner=pendingKey
  let pending
  try{pending=JSON.parse(sessionStorage.getItem(owner))}catch{}
  if(pending&&pending.key!==key){msgError(root,Error('請先處理未確認的操作'));return}
  pending??={key,id:crypto.randomUUID(),entry,tagId}
  try{sessionStorage.setItem(owner,JSON.stringify(pending))}catch{}
  root.inert=true
  try{
   const {id}=pending
   const payload={id,entry:pending.entry,tagId:pending.tagId||null,...q}
   if(!q.operations&&!q.itemId)payload.itemId=id
   if(!navigator.onLine&&(q.operations||q.patch)){
    await enqueue5(payload,root);return
   }
   const result=await request(q.operations?'/batch':'/items',payload)
   if(owner!==pendingKey)return
   clearPending()
   if(root.isConnected){root.inert=false;await success(result)}
  }catch(e){
   if(e.status===409)clearPending()
   msgError(root,e)
   if(!e.status||e.status>=500)button(root,'用原操作 ID 重試',()=>submit(root,q,success))
  }finally{root.inert=false}
 }
 function recovery(root,page){
  let saved
  try{saved=JSON.parse(sessionStorage.getItem(pendingKey))}catch{}
  if(!saved)return
  const alert=node(root,'aside'),q=JSON.parse(saved.key)
  node(alert,'p','未確認 · '+(q.action||q.patch?.名稱||'批量操作'))
  button(alert,'用原操作 ID 重試',()=>submit(root,q,()=>load(root,page)))
  button(alert,'已核對，放棄重試',()=>{clearPending();load(root,page)})
 }
// Capture a small re-encoded JPEG. Avoid retaining metadata or the source file.
 function safePhoto(value){
  return typeof value==='string'&&value.length<=20000&&/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/.test(value)
 }
 function attachImage(extra,a){
  const zone=node(extra,'section');zone.className='photo5'
  let image=safePhoto(a.照片)?a.照片:'',ticket=0,loading=false
  const preview=node(zone,'img');preview.alt='物品照片'
  const input=field(zone,'選擇物品照片','','file')
  input.accept='image/png,image/jpeg,image/webp'
  const remove=button(zone,'移除照片',()=>{ticket++;image='';input.value='';status.textContent='';loading=false;show()})
  const status=node(zone,'small','只儲存壓縮縮圖，原圖不會上傳。');status.setAttribute('role','status')
  function show(){
   preview.hidden=remove.hidden=!image
   if(image)preview.src=image
   else preview.removeAttribute('src')
  }
  input.onchange=async()=>{
   const file=input.files[0]
   if(!file)return
   const id=++ticket
   let bitmap
   try{
    loading=true;status.textContent='處理照片中…'
    if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>18*1024*1024)throw Error()
    bitmap=await createImageBitmap(file)
    if(ticket!==id||!zone.isConnected)return
    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
    for(const side of [400,310,238,168,110]){
     const scale=Math.min(1,side/Math.max(bitmap.width,bitmap.height))
     canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale))
     ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height)
     const jpeg=canvas.toDataURL('image/jpeg',.76)
     if(safePhoto(jpeg)){image=jpeg;status.textContent='已準備縮圖，儲存物品後生效。';show();return}
    }
    throw Error()
   }catch{if(id===ticket){input.value='';status.textContent='無法讀取，請改用 18 MB 以內的 JPEG、PNG 或 WebP 圖片。'}}
   finally{bitmap?.close();if(id===ticket)loading=false}
  }
  show()
  return patch=>{
   if(loading){status.textContent='照片仍在處理中，請稍候。';return false}
   if(image!==(a.照片||''))patch.照片=image
   return true
  }
 }
 function itemDates5(form,obj,fields){
  const details=node(form,'details');details.className='buy5'
  node(details,'summary','照片、價格與保固')
  const price=fields.原購價=field(details,'原購價（HK$）',obj.原購價??'')
  price.inputMode='decimal'
  const purchase=fields.購買日期=field(details,'購買日期',obj.購買日期??'','date')
  const expires=fields.保固到期日=field(details,'保固到期日',obj.保固到期日??'','date')
  const image=attachImage(details,obj)
  const warning=node(details,'small');warning.setAttribute('role','alert')
  return patch=>{
   warning.textContent=''
   if(price.value!==String(obj.原購價??'')&&price.value.trim()&&!/^\d{1,10}(\.\d{1,2})?$/.test(price.value.trim())){
    details.open=true;price.focus();warning.textContent='原購價請填寫非負金額，最多兩位小數。';return false
   }
   if(purchase.value&&expires.value&&purchase.value>expires.value){
    details.open=true;expires.focus();warning.textContent='保固到期日不可早於購買日期。';return false
   }
   if(!image(patch)){details.open=true;return false}
   return true
  }
 }
 function photoLabel5(k,v){return k==='照片'?(v?'已附照片':'無照片'):v}
 function itemSummary5(d,a){
  if(safePhoto(a.照片)){
   const img=node(d,'img');img.className='itemPhoto5';img.src=a.照片;img.alt=a.名稱+' 的照片';img.loading='lazy'
  }
  if(a.原購價!==''&&a.原購價!=null)node(d,'p','原購價　HK$ '+a.原購價)
  if(a.購買日期)node(d,'p','購買日期　'+a.購買日期)
  if(a.保固到期日){
   const left=(Date.parse(a.保固到期日)-Date.parse(date(now())))/day
   const label=left<0?'已到期':left===0?'今天到期':'還有 '+left+' 天'
   const line=node(d,'p','保固到期日　'+a.保固到期日+' · '+label)
   if(left<=30)line.className='expiry5'
  }
 }

 // Build a readable path without changing the existing location ID or tag contract.
 function placeEditor5(form,pos){
  if(pos.readOnly)return
  const toggle=button(form,'分層填寫',()=>{
   const opened=editor.hidden
   editor.hidden=!opened
   toggle.setAttribute('aria-expanded',String(opened))
   toggle.textContent=opened?'收起分層':'分層填寫'
   if(!opened){editor.replaceChildren();return}
   const parts=pos.value.split('›').map(v=>v.trim())
   const fields=['房間','櫃子','抽屜或層架'].map((title,i)=>{
    const f=field(editor,title,i===2?parts.slice(i).join(' › '):parts[i]||'')
    f.oninput=()=>{pos.value=fields.map(x=>x.value.trim()).filter(Boolean).join(' › ')}
    return f
   })
   fields.find(f=>!f.value)?.focus()
  })
  const editor=node(form,'div')
  editor.className=editor.id='placeSteps5';editor.hidden=true
  toggle.className='placeToggle5'
  toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-controls',editor.id)
  const label=pos.parentElement,row=document.createElement('div')
  label.before(row);label.after(pos);row.append(label,toggle)
  row.className='placeLabel5';label.htmlFor=pos.id='itemPosition5'
  pos.oninput=()=>{if(!editor.hidden)toggle.click()}
 }
 function register(root,items){
  const old=editing&&items.find(i=>i.key===editing)
  if(editing&&!old){node(root,'p','物品已變更，請返回重新選擇');return}
  const a=old?.data||{},form=node(root,'form')
  const name=field(form,'名稱',a.名稱),pos=field(form,'位置',a.位置??place?.name??'')
  const locations=node(form,'datalist');locations.id='invLocations';pos.setAttribute('list',locations.id)
  for(const name of new Set(items.map(i=>i.data.位置).filter(Boolean)))node(locations,'option').value=name
  if(place&&!old)pos.readOnly=true
  name.required=pos.required=true
  placeEditor5(form,pos)
  const count=field(form,'數量',a.數量??1,'number')
  const countLabel=count.parentElement
  count.id='inventoryCount';countLabel.htmlFor=count.id
  const adjust=node(form,'div');adjust.className='amountAdjust'
  for(const [op,title] of [[-1,'減少一件'],[1,'增加一件']]){
   const control=button(adjust,op<0?'−':'＋',()=>{op<0?count.stepDown():count.stepUp();form.dataset.dirty='1'})
   control.setAttribute('aria-label',title)
   if(op<0)adjust.append(count)
  }
  count.min=1;count.required=true
  const other={},checkDetails=itemDates5(form,a,other)
  const extra=node(form,'details');node(extra,'summary','更多資料')
  for(const k of ['別名','點算日期','類別','包裝袋','單位','備註'])other[k]=field(extra,k,a[k]??'')
  for(const [k,options] of [['配件',['','是','否']],['狀況',['','佳','中','劣']]]){
   const select=other[k]=node(node(extra,'label',k),'select')
   options.forEach(x=>{node(select,'option',x||'未指定').value=x})
   select.value=k==='配件'?(a[k]===false?'否':a[k]===true?'是':''):a[k]||''
  }
  const bar=node(form,'div');bar.className='invBar'
  const save=node(bar,'button',old?'儲存修改':'儲存並繼續')
  if(!old){
   const finish=node(bar,'button','完成')
   finish.value='finish'
   finish.onclick=e=>{if(!name.value.trim()&&!form.dataset.dirty){e.preventDefault();backPage()}}
  }
  let composing=false
  form.oncompositionstart=()=>composing=true
  form.oncompositionend=()=>composing=false
  form.onkeydown=e=>{if((e.isComposing||composing)&&e.key==='Enter')e.preventDefault()}
  form.oninput=()=>{form.dataset.dirty='1'}
  form.onsubmit=async e=>{
   e.preventDefault()
   if(composing)return
   const finish=e.submitter?.value==='finish'
   const patch={名稱:name.value.trim(),位置:pos.value.trim(),數量:Number(count.value)}
   for(const [k,input] of Object.entries(other)){
    if(String(a[k]??'')===input.value&&k!=='配件')continue
    patch[k]=k==='配件'&&input.value?input.value==='是':input.value.trim()
   }
   if(!checkDetails(patch))return
   const move=!!a.取用中&&a.位置!==patch.位置
   if(move&&!await ask('變更存放位置？','這件物品仍在取用中。原位置為 '+a.位置+'，新位置為 '+patch.位置+'。','變更位置'))return
   submit(root,{...(old?{itemId:old.key}:{}),version:old?.version||0,patch,confirmMove:move},async result=>{
    editing=null
    if(finish||old){backPage();return}
    await load(root,'inventory')
    const inputs=root.querySelectorAll('form input')
    if(!inputs.length)return
    inputs[1].value=patch.位置;inputs[0].focus()
    const info=document.createElement('aside');root.prepend(info)
    node(info,'p',patch.名稱+' × '+patch.數量+' · 網站已儲存，試算表待同步')
    button(info,'撤銷',()=>submit(root,{itemId:result.itemId,version:result.version,action:'撤銷',related:result.id},()=>load(root,'inventory')))
   })
  }
  if(!old&&!place)name.focus()
 }
 function find(root,items){
  const search=field(root,'找物品',filterText,'search')
  search.placeholder='名稱、別名、類別、包裝袋或位置'
  const places=node(root,'select');places.setAttribute('aria-label','存放位置')
  node(places,'option','所有位置').value=''
  const names=new Set(items.map(i=>i.data.位置).filter(Boolean))
  if(locationName&&!names.has(locationName))names.add(locationName)
  for(const n of [...names].sort((a,b)=>a.localeCompare(b,'zh-HK')))node(places,'option',n).value=n
  places.value=locationName
  const filters=node(root,'div');filters.className='scopeFilters'
  const choices=['全部','在位','取用中','已刪除'].map((title,i)=>{
   const el=button(filters,title,()=>{const dir=i-scopeMode;scopeMode=i;limit=40;show();if(dir)revealSelection(results,dir)});el.className='';return el
  })
  let limit=40
  const count=node(root,'small');count.setAttribute('role','status')
  const results=node(root,'article');results.className='invTiles invResults'
  function show(){
   results.replaceChildren()
   const needle=search.value.trim().toLocaleLowerCase()
   let hits=0
   choices.forEach((b,i)=>b.setAttribute('aria-pressed',scopeMode===i))
   for(const {key,data:a,version,last,synced,at,issue} of items){
    if(scopeMode===3?!a.已刪除:a.已刪除)continue
    if((scopeMode===1&&!a.在位)||(scopeMode===2&&!a.取用中)||(locationName&&a.位置!==locationName))continue
    if(selected5&&key!==selected5)continue
    if(![a.名稱,a.別名,a.類別,a.位置,a.包裝袋,a.備註,a.保固到期日,a.購買日期].join(' ').toLocaleLowerCase().includes(needle))continue
    if(++hits>limit)continue
    const d=node(results,'details'),base={itemId:key,version}
    const title=node(d,'summary')
    if(selected5===key)d.open=true
    if(typeof mark31==='function')node(title,'i').innerHTML=mark31(a.已刪除?'x':a.取用中?'arrow-up-right':'box')
    if(safePhoto(a.照片)){
     const el=title.querySelector('i')||node(title,'i')
     el.replaceChildren();const image=node(el,'img');image.src=a.照片;image.alt='';image.loading='lazy'
    }
    node(title,'strong',a.名稱)
    node(title,'small',a.已刪除?'已刪除':(a.位置||'位置未定')+' · '+(a.狀況||'未評估'))
    if(!a.已刪除)node(title,'b','在位 '+a.在位+' · 取用 '+a.取用中)
    node(d,'small','網站已儲存 · '+(issue?issue.error:synced?'試算表已同步 '+at:'試算表待同步'))
    itemSummary5(d,a)
    for(const k of ['別名','類別','包裝袋','單位','備註'])if(a[k]!==undefined&&a[k]!=='')node(d,'p',k+'　'+a[k])
    button(d,'歷史紀錄',()=>{item=key;openPage('audit')})
    button(d,a.已刪除?'復原':'撤銷最近操作',()=>submit(root,{...base,action:a.已刪除?'復原':'撤銷',related:last},()=>load(root,'itemFind')))
    if(a.已刪除)continue
    button(d,'修改',()=>{editing=key;openPage('inventory')})
    if(!a.取用中)button(d,'移到已刪除物品',async()=>{if(await ask('移到已刪除物品？',a.名稱+' 的操作紀錄會保留，之後可從「已刪除」復原。','移動'))submit(root,{...base,action:'刪除'},()=>load(root,'itemFind'))})
   }
   count.textContent='找到 '+hits+' 種物品'
   if(!hits)node(results,'p','找不到物品，請調整關鍵字、位置或狀態。')
   if(hits>limit)button(results,'顯示更多 · 還有 '+(hits-limit)+' 種',()=>{limit+=40;show()})
  }
  search.oninput=()=>{selected5='';limit=40;filterText=search.value;show()}
  places.onchange=()=>{limit=40;locationName=places.value;show();revealSelection(results)}
  show()
 }
 function stock(root,page,items){
  const action={itemTake:'取用',itemBack:'歸位',itemCheck:'盤點'}[page]
  const rows=[]
  links(root,[['itemTake','取用'],['itemBack','歸位'],['inventory','快速登記']].filter(([key])=>key!==page))
  const needle=field(root,'搜尋物品或位置','','search')
  const destination=page==='itemTake'?field(root,'去向（選填）'):null
  const matched=node(root,'small')
  const cards=[]
  const grid=node(root,'div');grid.className='invTiles stockGrid'
  for(const {key,data:a,version} of items){
   const loans=Object.entries(a.借出)
   if(page==='itemTake'&&!a.在位||page==='itemBack'&&!loans.length)continue
   const line=node(grid,'article');if(typeof mark31==='function')node(line,'i').innerHTML=mark31('box')
   node(line,'strong',a.名稱+' · '+a.位置+' · 在位 '+a.在位)
   line.dataset.id=key;cards.push([line,[a.名稱,a.位置,a.類別,a.別名].join(' ').toLocaleLowerCase()])
   const select=page==='itemBack'?node(line,'select'):null
   if(select)select.setAttribute('aria-label','選擇取用紀錄')
   if(select)for(const [id,n] of loans)node(select,'option','取用 '+id.slice(0,8)+' · 未還 '+n).value=id
   const count=field(line,page==='itemCheck'?'實盤（留空略過）':'件數',page==='itemCheck'?'':0,'number')
   const max=()=>select?a.借出[select.value]:a.在位
   if(page!=='itemCheck')count.max=max()
   if(select)select.onchange=()=>{count.max=max();count.value=0;update()}
   const controls=node(line,'section')
   count.setAttribute('aria-label',a.名稱+' · '+(page==='itemCheck'?'實盤數量，留空略過':'件數'))
   button(controls,'−',()=>{count.stepDown();update()}).setAttribute('aria-label',a.名稱+' 減少一件')
   button(controls,'＋',()=>{count.stepUp();update()}).setAttribute('aria-label',a.名稱+' 增加一件')
   button(line,page==='itemCheck'?'相符':'全部',()=>{count.value=max();update()})
   const diff=node(line,'small')
   count.oninput=update
   rows.push(()=>{const amount=Number(count.value)
    diff.textContent=page==='itemCheck'&&count.value!==''?'差異 '+(amount-a.在位):''
    if(!count.checkValidity()||count.value===''||!amount&&page!=='itemCheck')return
    return {itemId:key,version,action,amount,related:select?.value||null,note:destination?.value||''}
   })
  }
  const bar=node(root,'div');bar.className='invBar'
  needle.oninput=()=>{
   const q=needle.value.trim().toLocaleLowerCase()
   for(const [card,text] of cards)card.hidden=!text.includes(q)
   matched.textContent=q?'符合 '+cards.filter(([card])=>!card.hidden).length+' 項，其他已選數量仍保留。':''
   update()
  }
  const selected=()=>rows.map(read=>read()).filter(Boolean)
  const confirmButton=button(bar,'',async()=>{
   const operations=selected()
   const ids=new Set(operations.map(op=>op.itemId))
   const hidden=cards.filter(([el])=>el.hidden&&ids.has(el.dataset.id)).length
   if(hidden&&!await ask('包含搜尋範圍外的物品','本次'+action+'共 '+operations.length+' 種物品，其中 '+hidden+' 種未顯示在搜尋結果中。','全部確認'))return
   if(operations.length)submit(root,{operations},async()=>{await load(root,page);node(root,'p','已儲存，試算表待同步')})
  })
  function update(){
   const ops=selected()
   confirmButton.disabled=!ops.length||!!root.querySelector('input:invalid')
   confirmButton.textContent='確認'+action+' '+(page==='itemCheck'?ops.length:ops.reduce((s,q)=>s+q.amount,0))+' 件'
   root.dataset.dirty=ops.length?'1':''
  }
  update()
  if(!rows.length)node(root,'p','目前沒有可'+action+'的物品')
 }
 async function directory(root,page){
  const seq=root.dataset.seq,current=epoch
  const {locations,tags}=await request('/directory')
  if(!root.isConnected||current!==epoch||root.dataset.seq!==seq)return
  const board=node(root,'div');board.className='invTiles'
  function heading(d,text,icon){
   const title=node(d,'summary')
   if(typeof mark31==='function')node(title,'i').innerHTML=mark31(icon)
   node(title,'strong',text)
  }
  if(page==='itemPlaces'){
   for(const loc of [{key:null,name:'',parent:''},...locations]){
    const d=node(board,'details');heading(d,loc.key?[loc.parent,loc.name].filter(Boolean).join(' › '):'新增位置',loc.key?'house':'plus')
    const name=field(d,'名稱',loc.name),parent=field(d,'上層位置',loc.parent)
    const id=crypto.randomUUID()
    button(d,'儲存位置',guard(root,async()=>{
     if(loc.key&&!await ask('同步修改位置？','這個位置和所屬物品將一起更新。','更新位置'))return
     await request('/locations',{id,locationId:loc.key,name:name.value.trim(),parent:parent.value.trim(),previous:{name:loc.name,parent:loc.parent}})
     await load(root,page)
    }))
   }
   return
  }
  if(!locations.length)links(root,[['itemPlaces','先建立位置']])
  for(const loc of locations){
   const d=node(board,'details');heading(d,loc.name,'tag')
   const change=async(tagId,enabled)=>{
    await request('/tags',{tagId,enabled,locationId:loc.key})
    await load(root,page)
   }
   const next=crypto.randomUUID()
   button(d,'新增標籤',guard(root,()=>change(next,true)))
   for(const tag of tags.filter(t=>t.locationId===loc.key)){
    if(!tag.enabled){node(d,'p','已停用 · '+tag.key.slice(0,8));continue}
    const url=new URL('./',location.href);url.hash='tag/'+tag.key
    const paper=node(d,'article');paper.className='invPrint'
    node(paper,'strong',[loc.parent,loc.name].filter(Boolean).join(' › '))
    const code=qrcode(0,'M');code.addData(url.href);code.make()
    const size=code.getModuleCount(),canvas=node(paper,'canvas')
    canvas.width=canvas.height=(size+8)*6
    const c=canvas.getContext('2d')
    c.fillStyle='white';c.fillRect(0,0,canvas.width,canvas.height);c.fillStyle='black'
    for(let i=0;i<size;i++)for(let j=0;j<size;j++)if(code.isDark(i,j))c.fillRect(24+j*6,24+i*6,6,6)
    node(paper,'small',tag.key.slice(0,8))
    button(d,'複製 QR / NFC 網址',guard(root,async()=>{await navigator.clipboard.writeText(url.href);node(d,'small','已複製')}))
    button(d,'列印標籤',()=>{paper.classList.add('printing');window.print();paper.classList.remove('printing')})
    button(d,'解除綁定',guard(root,async()=>await ask('停用此標籤？','原本的 QR 和 NFC 網址將失效。','停用')&&change(tag.key,false)))
   }
  }
 }
 async function load(root,page){
  const current=epoch,seq=root.dataset.seq=crypto.randomUUID()
  root.dataset.page=page
  bindScope()
  try{
   if(!navigator.onLine)return await cached5(root,page,seq)
   pending5(root)
   recheck5()
   if(page==='audit'){
    const events=await request('/history')
    if(current===epoch&&root.isConnected){root.replaceChildren();historyView(root,events)}
    return
   }
   const live=()=>root.isConnected&&current===epoch&&root.dataset.seq===seq
   if(['itemsHome','itemMore','inventory','itemPlaces','itemTags'].includes(page)){
    root.replaceChildren();recovery(root,page)
    if(page==='itemPlaces'||page==='itemTags')return await directory(root,page)
    if(page==='inventory'&&editing){const rows=await getItems();if(live())register(root,rows);return}
    if(page==='inventory'){
     register(root,[])
     const rows=await getItems()
     if(live())for(const pos of new Set(rows.map(i=>i.data.位置).filter(Boolean)))node(root.querySelector('datalist'),'option').value=pos
     return
    }
    const home=page==='itemsHome'
    if(home){resetTag();editing=null;item=''}
    if(!home){
     links(root,[['itemPlaces','位置管理'],['itemTags','實體標籤'],['itemCheck','盤點'],['audit','操作紀錄'],['itemSync','同步狀態']])
     return
    }
    const showHome=inventoryHome(root)
    const rows=await getItems()
    if(live())showHome(rows)
    return
   }
   const sync=page==='itemSync'
   const [{revision,status,last},items,issues]=await Promise.all([request('/revision'),sync?request('/items'):getItems(),sync?request('/issues'):[]])
   if(!live())return
   root.replaceChildren();root.dataset.dirty='';pending5(root)
   recovery(root,page)
   if(sync){
    node(root,'p','網站已儲存 '+items.length+' 筆 · 待同步 '+items.filter(i=>!i.synced).length+' 筆')
    if(status||last)node(root,'p','上次比對結果 · '+(status||'未知')+' · 最近成功時間（香港） '+(last||'尚無紀錄'))
    problems(root,issues)
    button(root,'更新狀態',()=>load(root,page))
    button(root,'重新同步',guard(root,async()=>{await request('/retry',{});node(root,'p','已請求同步，請核對狀態')}))
    for(const group of await request('/imports')){
     node(root,'p','匯入批次 '+group.id.slice(0,8)+' · '+group.count+' 筆')
     button(root,'復原未變更的匯入物品',guard(root,async()=>{
      if(!await ask('復原匯入？','只復原此批未再修改的物品，保留操作歷史。','復原'))return
      const result=await request('/rollback',{id:group.id})
      node(root,'p','已復原 '+result.reverted.length+' 筆，略過 '+result.skipped.length+' 筆')
     }))
    }
    const grid=node(root,'div');grid.className='invTiles'
    for(const i of items){const tile=node(grid,'section');if(typeof mark31==='function')node(tile,'i').innerHTML=mark31('box');node(tile,'strong',i.data.名稱);node(tile,'small',i.issue?.error||(i.synced?'已同步 '+i.at:'待同步'))}
   }else if(page==='itemFind')find(root,items)
   else stock(root,page,scope(root,active(items)))
   const watch=async()=>{
    if(!root.isConnected||current!==epoch||root.dataset.seq!==seq)return
    const busy=()=>document.hidden||root.inert||root.dataset.dirty||root.querySelector('details[open],input:focus')||root.querySelector('input[type=search]')?.value||dlg.open
    if(!busy()){
     try{
      const next=await request('/watch?since='+encodeURIComponent(revision))
      if(next.revision!==revision&&root.isConnected&&root.dataset.seq===seq&&!busy()){recent=null;return load(root,page)}
     }catch{if(!root.querySelector('.notice'))node(root,'p','無法確認同步，稍後重試').className='notice'}
    }
    setTimeout(watch,api.startsWith('https://script.google.com/')?30000:3000)
   }
   setTimeout(watch,30000)
  }catch(e){
   if(root.dataset.seq!==seq||current!==epoch||!root.isConnected)return
   const status=root.querySelector('.invLead [role=status]')
   if(status)status.textContent='目前無法讀取庫存'
   if(!root.querySelector('form,.invTiles'))root.replaceChildren()
   const alert=node(root,'aside');alert.setAttribute('role','alert')
   node(alert,'p',e.message||'暫時無法讀取，請稍後重試。')
   if(!root.querySelector('form'))button(alert,'重新讀取',()=>load(root,page))
  }
 }
 async function resume(){
  if(!location.hash.startsWith('#tag/')||!window.inventoryScope?.()||typeof maskedDisplay==='function'&&maskedDisplay())return
  const hash=location.hash
  const match=hash.match(/^#tag\/([A-Za-z0-9_-]{1,120})$/)
  if(tagId===match?.[1]&&place)return
  const run=++scan
  const allowed=()=>run===scan&&location.hash===hash&&!maskedDisplay()&&!!db&&!guestMode()&&!!window.inventoryScope?.()
  place=null;tagId='';entry=null
  try{
   if(!match)throw Error()
   const [tag,data]=await Promise.all([request('/tags/'+match[1]),request('/directory')])
   if(!allowed())return
   const loc=data.locations.find(l=>l.key===tag.locationId)
   if(!tag.enabled||!loc)throw Error()
   tagId=match[1];place=loc
   // On a cold start the URL belongs to the new location, not the home
   // entry below it. A refresh after Back must stay at the home page.
   const cold=!page&&!sub&&!dlg.open&&!history.state?.level
   if(cold)history.replaceState(history.state,'',location.pathname+location.search)
   const alreadyOpen=sub==='itemTake'
   openPage('itemTake')
   if(cold)history.replaceState(history.state,'',hash)
   if(alreadyOpen){
    const panel=document.querySelector('#inventoryPanel')
    if(panel)await load(panel,'itemTake')
   }
  }catch{
   if(allowed()){resetTag();openPage('itemMore');queueMicrotask(()=>{const root=$('#inventoryPanel');if(root){const text=document.createElement('p');text.setAttribute('role','alert');text.textContent='無法驗證標籤，請檢查網路或標籤狀態。';root.prepend(text)}})}
  }
 }
 window.addEventListener('hashchange',()=>{if(location.hash.startsWith('#tag/'))resume();else resetTag()})
 const view=page=>{
  const id=crypto.randomUUID()
  queueMicrotask(()=>{const root=document.querySelector('#inventoryPanel');if(root?.dataset.view===id)load(root,page)})
  return '<div id="inventoryPanel" data-view="'+id+'">讀取中…</div>'
 }
 // A shortcut must never reuse a previously edited item or a filtered history.
 view.startNew=()=>{
  if(guestMode()||!db||maskedDisplay())return
  editing=null
  openPage('inventory')
  queueMicrotask(()=>document.querySelector('#inventoryPanel form input')?.focus({preventScroll:true}))
 }
 view.targets5=async()=>{
  const scope=window.inventoryScope?.()
  if(!db||guestMode()||!scope||maskedDisplay())return []
  const rows=await getItems()
  return scope===window.inventoryScope?.()&&!guestMode()&&db&&!maskedDisplay()?active(rows):[]
 }
 view.find5=(term='',id='')=>{
  if(!db||guestMode()||maskedDisplay())return
  resetFind();filterText=term;selected5=id
  openPage('itemFind')
 }
 view.history=()=>{item='';openPage('audit')}
 view.resume=()=>{recheck5();return resume()}
 view.answer=answer
 return view
})()
