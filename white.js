function noteArt(i){
 const ink=['#885100','#743b2c','#872d3b','#005b44','#134885','#4f327f'][i]
 const paper=['#f4bc5b','#daaa8d','#fa8e90','#84dcb5','#92c8f7','#bcabf9'][i]
 const id='bill'+(++serial)
 const waves=Array.from({length:34},(_,j)=>`<path d="M-10 ${100-j*2.6} Q49 ${18-j*1.5} 90 ${64-j*.8}T241 ${6+j*1.8}"/>`).join('')
 return `<svg class="bill" viewBox="0 0 216 108" aria-hidden="true"><defs><clipPath id="${id}"><rect width="216" height="108" rx="10"/></clipPath></defs>
 <g clip-path="url(#${id})"><rect width="216" height="108" fill="${paper}"/><path fill="white" opacity=".22" d="M0 0h143L80 108H0Z"/>
 <g stroke="${ink}" stroke-width=".65" fill="none" opacity=".27">${waves}</g>
 <g transform="translate(165 52)" stroke="${ink}" stroke-width=".75" opacity=".44" fill="none">${Array.from({length:28},(_,k)=>`<ellipse rx="38" ry="16" transform="rotate(${k*6.43})"/>`).join('')}</g>
 <path fill="none" stroke="#fff" opacity=".48" stroke-width="6" d="M112 0V108" stroke-dasharray="11 6"/>
 <g fill="${ink}"><text x="15" y="24" font-size="10" font-weight="700" letter-spacing="1.5">HKD</text><text x="14" y="78" font-weight="720" letter-spacing="-2" font-size="${i?47:39}">${hkd[i]/100}</text></g></g></svg>`
}
let handBox
function whiteHeader(){
 if(!sub)return primaryHeader()
 const backIcon='<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-linecap="round" fill="none"><path d="M16 4l-8 8 8 8"/></svg>'
if(sub==='display')return displayHeader(backIcon)
 return '<header><button aria-label="返回" data-act="back">'+backIcon+'</button><h1>'+esc(secondary[sub])+'</h1>'+
  (sub==='settings'?'<span></span>':'<button aria-label="設定" data-act="settings">'+I('settings-2')+'</button>')+'</header>'
}
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!dlg.open&&sub)backPage()
})
let ledgerBox=-1,ledgerOp=-1,ledgerPeriod=0,datingCash=false
function filterControls(){
 return '<div class="picks">'+[-1,...db.boxes.keys()].map(i=>btn('filterBox:'+i,i<0?'全部保管箱':name(i),ledgerBox===i?'primary':'secondary')).join('')+'</div>'+buttons(['全部',...cashOps],ledgerOp+1,'filterOp')+buttons(['不限時間','本週','本月','今年'],ledgerPeriod,'filterTime')
}
function cashBatch(){
 const source={...(d.parts||{}),[d.src]:d.q}
 return Object.entries(source).filter(([,q])=>sum(q)>0).map(([id,q])=>{
  const src=Number(id),before=db.boxes[src].q.slice()
  const delta=q.map(n=>d.op===1?-n:n)
  return {op:d.op,src,before,delta,after:before.map((n,i)=>n+delta[i]),at:d.reviewTime}
 })
}
function entriesForReview(){
 const events=d.op===0||d.op===1&&d.parts?cashBatch():[cashEvent()]
 if(events.length>1){const batch=crypto.randomUUID();events.forEach(e=>e.batch=batch)}
 return events
}
function checkCashTime(events){
 if(events.some(e=>e.at>now()))return '交易時間不可遲於現在'
 if(events.some(e=>e.at<(db.boxes[e.src].created||db.created)||e.at<(db.log[0]?.at||0)))return '時間早於建箱或最近紀錄，請核對時間以保留庫存次序'
 return ''
}
function switchCashBox(i){
 d.parts??={};d.parts[d.src]=d.q.slice();d.q=d.parts[i]?.slice()||zero();d.src=i;stack=[];if(db.draft||amount())draft();edit()
}
function homeSize(){
 const v=document.querySelector('.balance')
 if(v&&v.clientWidth){v.style.fontSize='';if(v.scrollWidth>v.clientWidth)v.style.fontSize=Math.floor(parseFloat(getComputedStyle(v).fontSize)*v.clientWidth/v.scrollWidth*.98)+'px'}
}
window.addEventListener('resize',homeSize)
let rewind=false
window.history.replaceState({level:0},'')
function syncHistory(){
 if(rewind)return
 const depth=(page&&!guestMode()?1:0)+trail.length+(dlg.open?1:0)+(activePad?.nested?1:0)
 const from=window.history.state?.level||0
 if(from>depth){rewind=true;window.history.go(depth-from);return}
 for(let n=from+1;n<=depth;n++)window.history.pushState({level:n},'')
}
addEventListener('popstate',event=>{
 // A new same-document tag URL also emits popstate, but it is a forward
 // navigation. Reserve that history entry for the verified location view.
 if(event.state==null&&location.hash.startsWith('#tag/')){
  const depth=(page&&!guestMode()?1:0)+trail.length
  history.replaceState({level:depth+1},'')
  return
 }
 if(rewind){rewind=false;syncHistory();return}
 if(dlg.open)dismiss()
 else if(sub)backPage()
 else if(page&&!guestMode())go(0)
 syncHistory()
})
let drag31
document.addEventListener('pointerdown',e=>{
 if(!e.isPrimary||e.button||!db||busy||dlg.open||maskedDisplay())return
 const row=e.target.closest('.memoRow')
 const mode=sub&&sub!=='display'&&e.clientX<=23?'back':row?'memo':!scrollY&&e.target.closest('.screen>header h1')?'pull':''
 if(mode)drag31={mode,x:e.clientX,y:e.clientY,el:row||$('.screen'),id:e.pointerId,t:e.timeStamp}
})
document.addEventListener('pointermove',e=>{
 const g=drag31
 if(!g||g.id!==e.pointerId)return
 const dx=e.clientX-g.x,dy=e.clientY-g.y,pull=g.mode==='pull'
 const n=pull?dy:dx
 if(!g.moved){
  if(Math.max(Math.abs(dx),Math.abs(dy))<9)return
  if(Math.abs(n)<Math.abs(pull?dx:dy)*1.15||g.mode!=='memo'&&n<0){drag31=null;return}
  pressed=true;stop();g.moved=true
 }
 g.offset=g.mode==='memo'?Math.sign(dx)*Math.min(86,Math.abs(dx)*.8):Math.max(0,pull?Math.min(72,n*.5):n*.87)
 if(g.mode==='memo')memoHint312(g)
 if(!reduced.matches&&!pref().still)g.el.style.translate=pull?'0 '+g.offset+'px':g.offset+'px'
})
function release31(e){
 const g=drag31
 drag31=null
 if(!g?.moved)return
 g.hint?.remove()
 const from=g.el.style.translate
 g.el.style.translate=''
 if(from)g.el.animate([{translate:from},{translate:'0px'}],{duration:180,easing:'ease-out'})
 if(e.type!=='pointerup'||!g.el.isConnected||dlg.open||busy)return
 if(g.mode==='back'&&sub&&(g.offset>70||g.offset>35&&e.timeStamp-g.t<170))return backPage()
 if(g.mode==='memo'&&Math.abs(g.offset)>55)return act(g.el.querySelector(g.offset>0?'.memoMark':'.memoText').dataset.act)
 if(g.mode==='pull'&&g.offset>48)refresh31()
}
for(const ev of ['pointerup','pointercancel'])window.addEventListener(ev,release31,true)
window.addEventListener('blur',release31)


// Keep the title anchored when scrolling and keep bottom actions above the IME.
let resizeToken,previousInset,previousTop
function fitSurface(event){
 cancelAnimationFrame(resizeToken)
 resizeToken=requestAnimationFrame(()=>{
  const vv=window.visualViewport
  const inset=vv&&vv.scale<=1.02?Math.max(0,Math.round(innerHeight-vv.height-vv.offsetTop)):0
  const top=vv&&vv.scale<=1.02?Math.max(0,Math.round(vv.offsetTop)):0
  const changed=previousInset!==inset||previousTop!==top
  if(changed){
   document.documentElement.style.setProperty('--pan-top',top+'px')
   document.documentElement.style.setProperty('--usable',Math.floor(innerHeight-inset-top)+'px')
   document.documentElement.classList.toggle('shortInput',innerHeight-inset-top<265)
   previousTop=top
   document.documentElement.style.setProperty('--keyboard',inset+'px')
   document.documentElement.classList.toggle('typing',inset+top>96)
   previousInset=inset
  }
  const field=document.activeElement
  if((changed||event?.type==='focusin'||event?.type==='resize')&&vv?.scale<=1.02&&field?.matches('input,textarea')){
   const body=field.closest('dialog .content')
   if(body){
    const box=body.getBoundingClientRect(),r=field.getBoundingClientRect()
    const space=Math.max(0,(box.height-r.height)/2)
    if(r.top<box.top||r.bottom>box.bottom)body.scrollTop+=r.top-box.top-Math.min(16,space)
   }else if(inset+top>96){
    const r=field.getBoundingClientRect()
    const header=document.querySelector('.screen>header')
    const low=top+(header?.offsetHeight||0)+6
    const high=innerHeight-inset-(field.closest('#pairForm')?60:6)
    if(r.top<low||r.bottom>high)window.scrollBy(0,r.top-low-Math.max(0,(high-low-r.height)/2))
   }
  }
  document.documentElement.classList.toggle('scrolled',scrollY>14)
 })
}
document.addEventListener('focusin',fitSurface)
window.addEventListener('resize',()=>{previousInset=undefined;fitSurface()})
window.visualViewport?.addEventListener('resize',fitSurface)
window.visualViewport?.addEventListener('scroll',fitSurface)
addEventListener('scroll',fitSurface,{passive:true})
fitSurface()

let lastControl,returnControl
document.addEventListener('click',e=>{
 const el=e.target.closest('main button[data-act]')
 if(el)lastControl=el.dataset.act
},true)
function restoreFocus(){
 const key=returnControl
 returnControl=null
 if(!key)return
 queueMicrotask(()=>{
  if(dlg.open||!db)return
  const button=main.querySelector('[data-act="'+CSS.escape(key)+'"]')
  button?.focus({preventScroll:true})
 })
}
function settleSheet(g){
 if(!g?.dragSheet)return
 const y=g.dragSheet
 dlg.style.translate=''
 if(!reduced.matches&&dlg.open)dlg.animate([{translate:'0 '+y+'px'},{translate:'0 -3px',offset:.77},{translate:'0 0'}],{duration:190,easing:'cubic-bezier(.18,.72,.27,1)'})
}
