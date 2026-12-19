// Three-way reconciliation for owner modules. Only the pending outbox uses it.
// Never let resolving a disagreement discard the other device's new entries.
globalThis.LedgerModel=(()=>{
 const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
 const clone=x=>x==null?x:JSON.parse(JSON.stringify(x))
 const fail=message=>{throw Error(message)}
 const same=(a,b,why)=>{if(!equal(a,b))fail(why)}
 const pick=(base,a,b)=>{
  if(equal(a,b)||equal(base,b))return clone(a)
  if(equal(base,a))return clone(b)
  fail('兩邊修改了相同設定或草稿')
 }
 const mergeProps=(base,a,b,skip=[])=>{
  const out={}
  for(const k of new Set([...Object.keys(base),...Object.keys(a),...Object.keys(b)])){
   if(skip.includes(k)||['__proto__','prototype','constructor'].includes(k))continue
   const v=pick(base[k],a[k],b[k])
   if(v!==undefined)out[k]=v
  }
  return out
 }
 const additions=(before,x)=>{
  if(!Array.isArray(x)||x.length<before.length)fail('歷史已更換')
  same(before,x.slice(0,before.length),'原有資料已修訂')
  return x.slice(before.length)
 }
 const validQty=q=>Array.isArray(q)&&q.length===13&&q.every(x=>Number.isSafeInteger(x)&&x>=0)
 function cash(base,a,b){
  const r=mergeProps(base,a,b,['boxes','log','last'])
  if(base.boxes.length!==a.boxes.length||a.boxes.length!==b.boxes.length)fail('保管箱數量有變動，請先核對分箱')
  r.boxes=base.boxes.map((box,i)=>({...mergeProps(box,a.boxes[i],b.boxes[i],['q']),q:box.q.slice()}))
  const added=doc=>additions([...base.log].reverse(),[...doc.log].reverse())
  const A=added(a),B=added(b),touched=(entry,i)=>entry.src===i||entry.dst===i
  const replay=(data,e)=>{
   const x=clone(e)
   if(!data.boxes[x.src]||!Array.isArray(x.delta)||x.delta.length!==13||!x.delta.every(Number.isSafeInteger))fail('未能核對庫存')
   x.before=data.boxes[x.src].q.slice()
   x.after=x.before.map((n,j)=>n+x.delta[j])
   if(!validQty(x.after))fail('合併後有面額庫存不足')
   data.boxes[x.src].q=x.after.slice()
   if(x.op===3){
    if(!data.boxes[x.dst]||x.dst===x.src)fail('轉移目標已改動')
    x.destBefore=data.boxes[x.dst].q.slice()
    x.destAfter=x.destBefore.map((n,j)=>n-x.delta[j])
    if(!validQty(x.destAfter))fail('轉入數量不適用')
    data.boxes[x.dst].q=x.destAfter.slice()
   }
   return x
  }
  for(const [side,events,other] of [[a,A,B],[b,B,A]]){
   const check=clone(base)
   for(const e of events){
    if(e.op===2&&other.some(x=>touched(x,e.src)))fail('盤點期間另一裝置已更改該箱庫存')
    same(e,replay(check,e),'原紀錄與庫存不符')
   }
   same(check.boxes.map(x=>x.q),side.boxes.map(x=>x.q),'缺少相應庫存紀錄')
  }
  const events=B.slice()
  for(const e of A){
   const shared=B.find(x=>e.id&&e.id===x.id)
   if(shared)same(shared,e,'同一交易曾經修改')
   else if(!e.id&&B.some(x=>equal(x,e)))fail('可能有重複交易')
   else events.push(e)
  }
  if(r.draft?.op===2&&events.some(e=>touched(e,r.draft.src)))fail('盤點草稿的帳面數量已更新')
  r.log=events.sort((x,y)=>x.at-y.at).map(e=>replay(r,e)).reverse().concat(base.log)
  r.last=A.length||B.length?r.log[0].src:pick(base.last,a.last,b.last)
  return r
 }
 function loans(base,a,b){
  const r=mergeProps(base,a,b,['people','events','plans'])
  const names=additions(base.people,a.people)
  additions(base.people,b.people)
  r.people=clone(b.people)
  const remap=base.people.map((_,i)=>i)
  for(const p of names){
   if(r.people.some(x=>x.name===p.name))fail('兩部裝置新增了相同姓名，請先確認人物')
   remap.push(r.people.push(clone(p))-1)
  }
  const index=i=>{if(remap[i]===undefined)fail('人物已變更');return remap[i]}
  if(r.draft&&equal(r.draft,a.draft)&&r.draft.id!==undefined)r.draft.id=index(r.draft.id)
  const normalize=x=>x.type==='lend'?{...x,paid:0}:clone(x)
  const key=e=>e.id||JSON.stringify(e)
  const map=new Map()
  for(const x of b.events)map.set(key(x),normalize(x))
  for(const entry of base.events){
   const normal=normalize(entry)
   same(normal,map.get(key(entry)),'借還紀錄已修改')
   same(normal,a.events.filter(x=>key(x)===key(entry)).map(normalize)[0],'借還紀錄已修改')
  }
  for(const entry of a.events){
   const event={...normalize(entry),person:index(entry.person)}
   if(map.has(key(event)))same(map.get(key(event)),event,'相同交易的內容有差異')
   else map.set(key(event),event)
  }
  r.events=[...map.values()].sort((x,y)=>y.at-x.at)
  for(const e of r.events.filter(x=>x.type==='receive')){
   if(!e.parts?.length||e.parts.reduce((s,x)=>s+x.amount,0)!==e.amount)fail('收款分配不符')
   for(const part of e.parts){
    const lend=map.get(part.id)
    if(!lend||lend.type!=='lend'||lend.person!==e.person||part.amount<=0||lend.at>e.at)fail('指定借款已改動')
    lend.paid+=part.amount
    if(lend.paid>lend.amount)fail('兩邊收款合計超過原借款，請核對分配')
   }
  }
  if(a.plans.length<base.plans.length||b.plans.length<base.plans.length)fail('訂閱清單已更換')
  r.plans=base.plans.map((p,i)=>pick(p,a.plans[i],b.plans[i]))
  r.plans.push(...clone(b.plans.slice(base.plans.length)))
  for(const p of a.plans.slice(base.plans.length)){
   const person=index(p.person)
   if(r.plans.some(x=>x.person===person&&x.title.trim().toLowerCase()===p.title.trim().toLowerCase()))fail('同一朋友已有相同服務')
   r.plans.push({...p,person})
  }
  return r
 }
 function review(key,base,local,remote){
  try{
   if(equal(local,remote))return {result:remote,unchanged:true}
   if(equal(remote,base))return {result:local}
   if(equal(local,base))return {result:remote,unchanged:true}
   if(!base||!local||!remote)fail('無法確認共同的原始版本')
   const fn={cash,loans,prefs:mergeProps}[key]
   if(!fn)fail('不支援此資料類別')
   return {result:fn(base,local,remote),combined:true}
  }catch(e){return {blocked:true,reason:e.name==='Error'?e.message:'未能核對原始紀錄'}}
 }
 return {review}
})()
