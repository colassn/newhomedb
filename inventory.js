const inventoryView=(()=>{
 const api='https://script.google.com/macros/s/AKfycbyXdKF0LO7tTwGNBWNOew5UPVjvRMd1JFrUn7ud05qnXxTCsA58TM4qRfoFoD3eMlit/exec' // 部署後填入受信任的 HTTPS API 根網址
 let item='',epoch=0
 let recent=null
 function getItems(){
  const owner=window.inventoryScope?.()
  if(!owner)return Promise.reject(Error('請先登入'))
  if(recent?.owner===owner&&Date.now()<recent.until)return recent.value
  const slot={owner,until:Date.now()+15000,value:request('/items')}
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
  const filters=node(root,'section'),inputs=['日期','物品','位置','操作類型','裝置','來源'].map((name,i)=>{
   const n=node(filters,'input');n.placeholder=name;n.setAttribute('aria-label',name)
   if(!i)n.type='date'
   n.oninput=draw;return n
  })
  button(root,'匯出全部紀錄 · JSON',()=>{
   const a=document.createElement('a');a.download='PersonalOS-history.json'
   a.href=URL.createObjectURL(new Blob([JSON.stringify(events,null,2)],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
  })
  filters.className='invFilters'
  const list=node(root,'article');list.className='invTiles timelineTiles'
  function draw(){
   list.replaceChildren()
   if(item)button(list,'顯示全部物品',()=>{item='';draw()})
   let count=0
   for(const e of events){
    const time=e.time||e.observed
    if(item&&e.itemId!==item||![time,[e.name,e.before?.名稱,e.itemId],[e.from,e.to],e.type,e.device,e.source].every((v,i)=>String(v??'').toLowerCase().includes(inputs[i].value.toLowerCase())))continue
    count++
    const d=node(list,'details')
    const summary=node(d,'summary')
    if(typeof mark31==='function')node(summary,'i').innerHTML=mark31(e.type==='取用'?'arrow-up-right':e.type==='歸位'?'arrow-down-left':'clock-3')
    node(summary,'small',(e.time?'':'觀測 ')+time)
    node(summary,'strong',e.name)
    node(summary,'b',e.type)
    node(d,'p',e.source+' · '+(e.result==='失敗'?e.error:'已儲存')+' · '+(e.delivery?.done?'已同步':'待同步')+' '+e.note)
    for(const [k,v] of Object.entries(e.changes))node(d,'p',k+'　'+JSON.stringify(v.舊)+' → '+JSON.stringify(v.新))
    button(d,'只看這件物品',()=>{item=e.itemId;draw()})
    d.ontoggle=()=>{if(d.open&&!d.querySelector('pre'))node(d,'pre',JSON.stringify(e,null,2))}
   }
   if(!count)node(list,'p','沒有符合的紀錄')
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
  const grid=node(root,'div');grid.className='invTiles'
  const symbols={itemFind:'search',inventory:'plus',itemTake:'arrow-up-right',itemBack:'arrow-down-left',itemMore:'layout-grid',itemPlaces:'house',itemTags:'tag',itemCheck:'list-checks',audit:'clock-3',itemSync:'swap'}
  for(const [route,title] of pairs){
   const tile=button(grid,'',()=>{
   if(route==='inventory')editing=null
   if(route==='audit')item=''
   openPage(route)
  })
   tile.dataset.route=route
   if(typeof mark31==='function')node(tile,'i').innerHTML=mark31(symbols[route])
   node(tile,'span',title)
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
 function register(root,items){
  const old=editing&&items.find(i=>i.key===editing)
  if(editing&&!old){node(root,'p','物品已變更，請返回重新選擇');return}
  const a=old?.data||{},form=node(root,'form')
  const name=field(form,'名稱',a.名稱),pos=field(form,'位置',a.位置??place?.name??'')
  const locations=node(form,'datalist');locations.id='invLocations';pos.setAttribute('list',locations.id)
  for(const name of new Set(items.map(i=>i.data.位置).filter(Boolean)))node(locations,'option').value=name
  if(place&&!old)pos.readOnly=true
  name.required=pos.required=true
  const count=field(form,'數量',a.數量??1,'number')
  count.min=1;count.required=true
  const extra=node(form,'details');node(extra,'summary','更多資料')
  const other={}
  for(const k of ['別名','點算日期','類別','包裝袋','原購價','單位','備註'])other[k]=field(extra,k,a[k]??'')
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
  form.onsubmit=e=>{
   e.preventDefault()
   if(composing)return
   const finish=e.submitter?.value==='finish'
   const patch={名稱:name.value.trim(),位置:pos.value.trim(),數量:Number(count.value)}
   for(const [k,input] of Object.entries(other)){
    if(String(a[k]??'')===input.value&&k!=='配件')continue
    patch[k]=k==='配件'&&input.value?input.value==='是':input.value.trim()
   }
   const move=!!a.取用中&&a.位置!==patch.位置
   if(move&&!confirm('物品仍在取用中，確定變更位置？'))return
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
  const search=field(root,'搜尋名稱、別名、包裝袋或位置','','search')
  const results=node(root,'article');results.className='invTiles'
  function show(){
   results.replaceChildren()
   for(const {key,data:a,version,last,synced,at,issue} of items){
    if(![a.名稱,a.別名,a.位置,a.包裝袋].join(' ').toLowerCase().includes(search.value.trim().toLowerCase()))continue
    const d=node(results,'details'),base={itemId:key,version}
    const title=node(d,'summary')
    if(typeof mark31==='function')node(title,'i').innerHTML=mark31(a.已刪除?'x':a.取用中?'arrow-up-right':'box')
    node(title,'strong',a.名稱)
    node(title,'small',a.已刪除?'已刪除':(a.位置||'位置未定')+' · '+(a.狀況||'未評估'))
    if(!a.已刪除)node(title,'b','在位 '+a.在位+' · 取用 '+a.取用中)
    node(d,'small','網站已儲存 · '+(issue?issue.error:synced?'試算表已同步 '+at:'試算表待同步'))
    for(const k of ['別名','類別','包裝袋','原購價','單位','備註'])if(a[k]!==undefined&&a[k]!=='')node(d,'p',k+'　'+a[k])
    button(d,'歷史紀錄',()=>{item=key;openPage('audit')})
    button(d,a.已刪除?'復原':'撤銷最近操作',()=>submit(root,{...base,action:a.已刪除?'復原':'撤銷',related:last},()=>load(root,'itemFind')))
    if(a.已刪除)continue
    button(d,'修改',()=>{editing=key;openPage('inventory')})
    if(!a.取用中)button(d,'移到已刪除物品',()=>{if(confirm('移到已刪除物品？'))submit(root,{...base,action:'刪除'},()=>load(root,'itemFind'))})
   }
   if(!results.childElementCount)node(results,'p','找不到物品')
  }
  search.oninput=show;show()
 }
 function stock(root,page,items){
  const action={itemTake:'取用',itemBack:'歸位',itemCheck:'盤點'}[page]
  const rows=[]
  links(root,[['itemTake','取用'],['itemBack','歸位'],['inventory','快速登記']].filter(([key])=>key!==page))
  const destination=page==='itemTake'?field(root,'去向（選填）'):null
  const grid=node(root,'div');grid.className='invTiles stockGrid'
  for(const {key,data:a,version} of items){
   const loans=Object.entries(a.借出)
   if(page==='itemTake'&&!a.在位||page==='itemBack'&&!loans.length)continue
   const line=node(grid,'article');if(typeof mark31==='function')node(line,'i').innerHTML=mark31('box')
   node(line,'strong',a.名稱+' · '+a.位置+' · 在位 '+a.在位)
   const select=page==='itemBack'?node(line,'select'):null
   if(select)for(const [id,n] of loans)node(select,'option','取用 '+id.slice(0,8)+' · 未還 '+n).value=id
   const count=field(line,page==='itemCheck'?'實盤（留空略過）':'件數',page==='itemCheck'?'':0,'number')
   const max=()=>select?a.借出[select.value]:a.在位
   if(page!=='itemCheck')count.max=max()
   if(select)select.onchange=()=>{count.max=max();count.value=0;update()}
   const controls=node(line,'section')
   button(controls,'−',()=>{count.stepDown();update()})
   button(controls,'＋',()=>{count.stepUp();update()})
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
  const selected=()=>rows.map(read=>read()).filter(Boolean)
  const confirmButton=button(bar,'',()=>{
   const operations=selected()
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
     if(loc.key&&!confirm('同步更新此位置及所屬物品？'))return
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
    button(d,'解除綁定',guard(root,()=>confirm('停用此標籤？')&&change(tag.key,false)))
   }
  }
 }
 async function load(root,page){
  const current=epoch,seq=root.dataset.seq=crypto.randomUUID()
  root.dataset.page=page
  bindScope()
  try{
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
    links(root,home?[['itemFind','找物品'],['inventory','快速登記'],['itemTake','取用'],['itemBack','歸位'],['itemMore','更多']]:[['itemPlaces','位置管理'],['itemTags','實體標籤'],['itemCheck','盤點'],['audit','操作紀錄'],['itemSync','同步狀態']])
    if(home){
     const rows=await getItems()
     if(!live())return
     root.querySelector('[data-route=itemBack] span').textContent='歸位 · '+active(rows).reduce((s,i)=>s+Object.keys(i.data.借出).length,0)+' 筆'
     if(rows.some(i=>i.issue))links(root,[['itemSync','待確認']])
    }
    return
   }
   const sync=page==='itemSync'
   const [{revision,status,last},items,issues]=await Promise.all([request('/revision'),sync?request('/items'):getItems(),sync?request('/issues'):[]])
   if(!live())return
   root.replaceChildren();root.dataset.dirty=''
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
      if(!confirm('只復原此批未再修改的物品，並保留操作歷史？'))return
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
    const busy=()=>document.hidden||root.inert||root.dataset.dirty||root.querySelector('details[open],input:focus')||root.querySelector('input[type=search]')?.value
    if(!busy()){
     try{
      const next=await request('/watch?since='+encodeURIComponent(revision))
      if(next.revision!==revision&&root.isConnected&&root.dataset.seq===seq&&!busy()){recent=null;return load(root,page)}
     }catch{if(!root.querySelector('.notice'))node(root,'p','無法確認同步，稍後重試').className='notice'}
    }
    setTimeout(watch,api.startsWith('https://script.google.com/')?30000:3000)
   }
   setTimeout(watch,30000)
  }catch(e){if(root.dataset.seq===seq&&current===epoch){if(root.querySelector('form,.invTiles'))node(root,'p',e.message);else root.textContent=e.message}}
 }
 async function resume(){
  if(!location.hash.startsWith('#tag/')||!window.inventoryScope?.()||typeof maskedDisplay==='function'&&maskedDisplay())return
  const hash=location.hash
  const match=hash.match(/^#tag\/([A-Za-z0-9_-]{1,120})$/)
  if(tagId===match?.[1]&&place)return
  const run=++scan
  place=null;tagId='';entry=null
  try{
   if(!match)throw Error()
   const [tag,data]=await Promise.all([request('/tags/'+match[1]),request('/directory')])
   if(run!==scan||location.hash!==hash)return
   const loc=data.locations.find(l=>l.key===tag.locationId)
   if(!tag.enabled||!loc)throw Error()
   tagId=match[1];place=loc
   openPage('itemTake')
   const panel=document.querySelector('#inventoryPanel')
   if(panel?.dataset.page==='itemTake')await load(panel,'itemTake')
  }catch{
   if(run===scan){resetTag();openPage('itemMore');window.alert('無法驗證標籤，請檢查網路或標籤狀態。')}
  }
 }
 window.addEventListener('hashchange',()=>{if(location.hash.startsWith('#tag/'))resume();else resetTag()})
 const view=page=>{
  const id=crypto.randomUUID()
  queueMicrotask(()=>{const root=document.querySelector('#inventoryPanel');if(root?.dataset.view===id)load(root,page)})
  return '<div id="inventoryPanel" data-view="'+id+'">讀取中…</div>'
 }
 view.resume=resume
 return view
})()
