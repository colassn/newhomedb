function quantityShare(boxIndex){
 const q=db.boxes[boxIndex].q
 const value=sum(q),items=units.map((_,j)=>q.reduce((s,n,i)=>s+(groupOf(i)===j?n*hkd[i]:0),0))
 const last=db.log.find(e=>e.src===boxIndex&&e.op===2)
 return '<div class="track" aria-hidden="true">'+items.map((v,i)=>'<i style="background:'+palettes[i]+';width:'+(value?v/value*100:0)+'%"></i>').join('')+'</div><div class="divide">'+items.map((v,i)=>'<span>'+dot(i)+units[i]+' '+(v&&v/value<.001?'低於 0.1':(value?v/value*100:0).toFixed(1))+'%</span>').join('')+'</div>'+line('本箱上次盤點',last?time(last.at):'未盤點',last?'detail:'+db.log.indexOf(last):'')
}
function cashSnapshotSeries(i,since){
 const start=Math.max(since,db.boxes[i]?.created||db.created),end=now()
 let balance=i<0?total():sum(db.boxes[i].q)
 const points=[{t:end,v:balance}]
 // One observation per timestamp, even for a single transaction across boxes.
 for(const e of db.log){
  if(e.at<=start)break
  const sign=i<0?(e.op===3?0:1):e.src===i?1:e.dst===i?-1:0
  if(sign===0)continue
  if(points[points.length-1].t!==e.at)points.push({t:e.at,v:balance})
  balance-=sign*sum(e.delta)
 }
 if(start<points[points.length-1].t)points.push({t:start,v:at(start,i)})
 return points
}
function balancePlot(points,scope){
 const rows=points.slice().reverse()
 if(rows.length<2)return '<small>累積更多交易後可查看走勢。</small>'
 const min=Math.min(...rows.map(x=>x.v)),max=Math.max(...rows.map(x=>x.v))
 const span=rows.at(-1).t-rows[0].t
 const y=v=>Math.round((max===min?62:112-100*(v-min)/(max-min))*100)/100
 const x=t=>Math.round(30800*(t-rows[0].t)/span)/100+6
 const path=rows.map(({t,v},i)=>i?'H'+x(t)+'V'+y(v):'M'+x(t)+' '+y(v)).join('')
 const area=['home','loans'].includes(scope)?'<defs><linearGradient id="fill32" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".17"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs><path fill="url(#fill32)" d="'+path+'V122H6Z"/>':''
 const json=rows.map(r=>[r.t,r.v,x(r.t),y(r.v)])
 return '<div class="balanceGraph" data-kind="'+scope+'"><div class="flex"><small>最高 '+money(max)+'</small><small>最低 '+money(min)+'</small></div>'+
  '<div class="plotArea" role="slider" aria-label="'+(scope==='loans'?'尚欠走勢':'結餘走勢')+'" tabindex="0" aria-valuemin="0" aria-valuemax="'+(rows.length-1)+'" aria-valuenow="'+(rows.length-1)+'" aria-valuetext="'+time(rows.at(-1).t)+' '+money(rows.at(-1).v)+'" data-points="'+JSON.stringify(json)+'">'+
  '<svg viewBox="0 0 320 124" preserveAspectRatio="none" aria-hidden="true"><path class="gridlines" d="M5 12H315 M5 62H315 M5 112H315"/>'+area+'<path class="priceLine" d="'+path+'"/><line class="probe" x1="314" x2="314" y1="7" y2="117"/><circle cx="314" cy="'+y(rows.at(-1).v)+'" r="4"/></svg></div>'+
  '<div class="flex"><small>'+date(rows[0].t)+'</small><small>'+date(rows.at(-1).t)+'</small></div><div class="line plotReading"><span>'+time(rows.at(-1).t)+'</span><b>'+money(rows.at(-1).v)+'</b></div></div>'
}
function selectGraph(el,rows,index){
 const j=Math.max(0,Math.min(rows.length-1,index))
 const [t,v,x,y]=rows[j]
 el.setAttribute('aria-valuenow',String(j))
 el.setAttribute('aria-valuetext',time(t)+' '+money(v))
 el.querySelector('.probe').setAttribute('x1',x)
 el.querySelector('.probe').setAttribute('x2',x)
 el.querySelector('circle').setAttribute('cx',x)
 el.querySelector('circle').setAttribute('cy',y)
 const result=el.parentElement.querySelector('.plotReading')
 result.querySelector('span').textContent=time(t)
 result.querySelector('b').textContent=money(v)
}
let chartDrag
function readGraph(e){
 if(!chartDrag||chartDrag.id!==e.pointerId)return
 const {el,rows}=chartDrag
 if(!el.isConnected){chartDrag=null;return}
 const r=el.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*320
 const index=rows.reduce((best,row,i)=>Math.abs(row[2]-x)<Math.abs(rows[best][2]-x)?i:best,0)
 selectGraph(el,rows,index)
}
document.addEventListener('pointerdown',e=>{
 const el=e.target.closest('.plotArea')
 if(!el||!e.isPrimary||e.button!==0)return
 chartDrag={id:e.pointerId,el,rows:JSON.parse(el.dataset.points)}
 el.setPointerCapture(e.pointerId)
 readGraph(e)
})
document.addEventListener('pointermove',readGraph)
for(const event of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(event,e=>{if(chartDrag?.id===e.pointerId)chartDrag=null})
document.addEventListener('keydown',e=>{
 const el=e.target.closest('.plotArea')
 if(!el)return
 const action={ArrowUp:1,ArrowDown:-1,ArrowRight:1,ArrowLeft:-1,Home:-Infinity,End:Infinity}[e.key]
 if(action===undefined)return
 e.preventDefault()
 selectGraph(el,JSON.parse(el.dataset.points),Number(el.getAttribute('aria-valuenow'))+action)
})
function cashSummary(){
 const t=boundary(),index=analysisBox,balance=index<0?total():sum(db.boxes[index].q)
 const valid=t>=(db.boxes[index]?.created||db.created)
 const rows=cashSnapshotSeries(index,t)
 const diff=zero()
 let income=0,outgo=0,adjustments=0,moved=0
 for(const e of db.log){
  if(e.at<=t)break
  const sign=index<0?(e.op===3?0:1):e.src===index?1:e.dst===index?-1:0
  if(!sign)continue
  const v=sign*sum(e.delta)
  if(e.op===0)income+=v
  if(e.op===1)outgo+=v
  if(e.op===2)adjustments+=v
  if(e.op===3)moved+=v
  for(let i=0;i<diff.length;i++)diff[i]+=e.delta[i]*sign
 }
 const change=balance-at(t,index)
 const comparison=valid?(change>0?'+ ':'')+money(change):'資料不足'
 const details=line('期間收入','<span style="color:var(--in)">+ '+money(income)+'</span>')+line('期間支出','<span style="color:var(--out)">'+money(outgo)+'</span>')+
  (adjustments?line('盤點調整',money(adjustments)):'')+(moved?line('轉移淨額',money(moved)):'')
 const denominations=diff.map((v,i)=>v?line(labelOf(i),(v>0?'+':'')+v+(i<6?' 張':' 枚')):'').join('')
 return '<h2>結餘變化</h2><div class="picks">'+[-1,...db.boxes.keys()].map(j=>btn('analysisBox:'+j,j<0?'全部保管箱':name(j),index===j?'primary':'secondary')).join('')+'</div>'+buttons(['本週','本月','今年'],period,'period')+
  '<small>對比 '+date(t)+' 日終</small><strong class="big">'+comparison+'</strong>'+details+
  '<h2>面額變化</h2>'+(valid?denominations||'<small>未有變化</small>':'<small>未有完整期初庫存</small>')+
  '</section><section><h2>結餘歷史'+btn('table',table?'睇圖表':'睇圖示格','link')+'</h2>'+
  (table?rows.map(r=>line(time(r.t),money(r.v))).join(''):balancePlot(rows,'overview'))
}
