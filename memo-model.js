// Three-way merge. Missing items only propagate if the other side did not edit them.
globalThis.MemoModel=(()=>{
 const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
 const validTime=n=>Number.isSafeInteger(n)&&n>0&&n<8640000000000000-28800000
 function check(m){
  if(!m||!Array.isArray(m.items)||m.items.some(x=>!x||typeof x.text!=='string'||!validTime(x.at)||
   ['general','pinned'].some(k=>k in x&&typeof x[k]!=='boolean')||(x.id!==undefined&&(typeof x.id!=='string'||!x.id))||(x.done!=null&&x.done!==0&&!validTime(x.done)))||
   (m.draft!=null&&(typeof m.draft.text!=='string'||m.draft.itemId!=null&&typeof m.draft.itemId!=='string')))throw Error('invalid memos')
  for(const x of [...m.items,...(m.draft?[m.draft]:[])]){
   if(['tags','folder'].some(k=>k in x&&(typeof x[k]!=='string'||x[k].length>(k==='tags'?140:40)))||'important' in x&&typeof x.important!=='boolean')throw Error('invalid memo details')
  }
  if(new Set(m.items.map(key)).size!==m.items.length)throw Error('duplicate memo id')
  return m
 }
 const key=x=>x.id||'at-'+x.at
 function merge(base,local,remote,choose){
  const maps=[base,local,remote].map(m=>{
   const items=check(m||{items:[]}).items
   return new Map(items.map(x=>[key(x),x]))
  })
  const conflicts=[]
  function resolve(id,b,l,r){
   if(equal(l,r)||equal(b,r))return l
   if(equal(b,l))return r
   conflicts.push({id,local:l,remote:r})
   return choose==='local'?l:r
  }
  const items=[]
  for(const id of new Set([...maps[1].keys(),...maps[2].keys(),...maps[0].keys()])){
   const [b,l,r]=maps.map(m=>m.get(id))
   let x
   if(b&&l&&r){
    x={...r}
    for(const field of ['text','done','pinned','general','tags','folder','important'])if(field in b||field in l||field in r){
     const value=resolve(id+'-'+field,b[field],l[field],r[field])
     if(value===undefined)delete x[field];else x[field]=value
    }
   }else x=resolve(id,b,l,r)
   if(x)items.push(x)
  }
  const result={...remote,items:items.sort((a,b)=>b.at-a.at)}
  const draft=resolve('draft',base?.draft,local?.draft,remote?.draft)
  if(draft)result.draft=draft
  else delete result.draft
  return {result,conflicts}
 }
 return {check,key,merge,equal}
})()
