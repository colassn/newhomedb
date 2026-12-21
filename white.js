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
let handLoan=false,handPerson=0,handBox
function whiteHome(){
 const loan=handLoan&&L().people.length>0
 const b=db.boxes[handBox]?handBox:db.last
 const id=L().people[handPerson]?handPerson:0
 const recent=[...new Set([...L().events.map(x=>x.person),...L().people.map((_,i)=>i)])].slice(0,3)
 const pick=btn('handPick',(loan?I('users-round'):boxIcon(b))+(loan?personName(id):name(b))+' ﹀','who')
 const v=loan?remaining(id):total()
 const quick=loan?recent.map(i=>btn('handWho:'+i,personName(i),i===id?'chosen':'')).join(''):[2,3,4].map(i=>'<button aria-label="收入 '+labelOf(i)+'一張" data-act="bill:'+i+'">'+noteArt(i)+'</button>').join('')
 const tools=loan?[[ 'lend:'+id,'arrow-up-right','借出','out'],['receive:'+id,'arrow-down-left','收款','in'],['plans','repeat','訂閱','audit'],['split','users-round','代付','move']]:[['op:0','arrow-down-left','收入','in'],['op:1','arrow-up-right','支出','out'],['op:2','list-checks','盤點','audit'],['op:3','swap','轉移','move']]
 const actionBar='<div class="ops homeOps31">'+tools.map(([key,glyph,title,tone])=>'<button data-act="'+key+'" style="--tone:var(--'+tone+')"><i>'+mark31(glyph)+'</i>'+title+'</button>').join('')+'</div>'
 const toggles=buttons(['現金','借還'],+loan,'hand')
 const overview=loan?pick+loanValue(v)+'<small>尚欠 · '+debts(id).filter(debt).length+' 筆未清</small>':trend32()
 const draftLink=db.draft&&!loan?btn('resume','繼續點算草稿 · '+name(db.draft.src),'link'):loan&&L().draft?btn('resumeLoan','繼續借還草稿','link'):''
 const fast='<h2 class="quick31">'+(loan?'最近往來':'快速點算')+btn('handPick',loan?'選擇人物':name(b)+I('chevron-right'),'link')+'</h2><div class="bills">'+quick+'</div><div class="quickFoot31"><small>'+(loan?'揀選人物後再借出或收款':'點紙幣開始收入')+'</small>'+btn(loan?'page:2':'inventory',loan?'全部人物 ›':'庫存 ›','link')+'</div>'
 const display=btn('open:display',I('monitor')+'<span>展示模式<small>'+(pref().privateDisplay?'遮罩已開':'顯示私人資料')+'</small></span>','display31')
 return '<div class="columns white home32"><section><div class="head32">'+(loan?'': '<b>全部現金</b>')+display+'</div>'+overview+draftLink+
 '<div class="tool32">'+toggles+(loan?'':btn('handPick',boxIcon(b)+name(b)+I('chevron-right'),'link'))+'</div>'+actionBar+
 '<h2>待收款項</h2>'+receivables32()+'</section>'+
 '<section><h2>我的保管箱'+btn('inventory','查看庫存 ›','link')+'</h2><div class="vaultList">'+db.boxes.map((_,i)=>goal(i)).join('')+'</div>'+fast+'</section>'+
 '<section><h2>今日待辦</h2>'+todo()+'<h2>尚未收回</h2>'+unpaid()+reminders()+btn('open:weather','<span class="weather">'+weatherText+'</span>','link')+'</section>'+
 '<section><h2>我的捷徑'+btn('open:layout','編輯','link')+'</h2>'+tiles(pref().quick)+'<h2>常用功能'+btn('open:library','全部功能 '+I('chevron-right'),'link')+'</h2>'+tiles(pref().order)+(pref().recent?.length?'<h2>最近使用</h2>'+tiles(pref().recent):'')+'<h2>最近現金操作</h2>'+(cashHistory(3)||'<small>暫無紀錄</small>')+'</section></div>'
}
const pathsWhite={search:'M17 17l5 5M18 10a8 8 0 1 0-16 0 8 8 0 1 0 16 0',back:'M16 4l-8 8 8 8'}
function whiteHeader(){
 const icon=k=>'<svg viewBox="0 0 24 24" stroke="currentColor" stroke-linecap="round" fill="none"><path d="'+pathsWhite[k]+'"/></svg>'
 if(sub==='display')return '<header class="hubHeader"><button aria-label="退出展示" data-act="exit">'+icon('back')+'退出</button><h1>展示模式</h1>'+(hidden?'<span></span>':btn('settings',I('settings-2')).replace('<button','<button aria-label="設定"'))+'</header>'
 return '<header><button aria-label="'+(sub?'返回':'搜尋')+'" data-act="'+(sub?'back':'open:search')+'">'+icon(sub?'back':'search')+'</button><h1>'+esc(sub?secondary[sub]:pages[page])+'</h1>'+(sub==='settings'||maskedDisplay()?'<span></span>':'<button aria-label="設定" data-act="settings">'+I('settings-2')+'</button>')+'</header>'+(!sub?'<div class="flex sync312"><small>'+date(now())+'</small>'+btn('refresh312',mark31('sync')+'更新資料','link')+btn('pending',syncLabel(),'link')+'</div>':'')
}
const fanKeys=['op:0','op:1','note','lend','receive']
let finger=null,fanIndex=-1
function quick(){
 if(maskedDisplay()||!db||guestMode())return
 if($('#fan'))return fold()
 const plus=$('nav .add')||$('[data-act=quick]'),r=plus.getBoundingClientRect(),x=innerWidth/2,y=sub?innerHeight-50:r.y+r.height/2
 const w=Math.min(innerWidth,470),h=Math.min(y-55,Math.max(162,w*.48))
 const fan=document.createElement('div');fan.id='fan'
 fan.innerHTML=fanKeys.map((k,i)=>'<button data-fan="'+i+'" style="--tone:'+['var(--in)','var(--out)','#885600','var(--out)','var(--in)'][i]+'"><i>'+I(['banknote','coins','notebook-pen','arrow-up-right','arrow-down-left'][i])+'</i>'+['收入','支出','備忘','借出','收款'][i]+'</button>').join('')
 document.body.append(fan);$('.screen').inert=true;syncHistory()
 plus.setAttribute('aria-expanded','true');plus.setAttribute('aria-label','收起快捷操作')
 fanIndex=-1
 Array.from(fan.children).forEach((el,i)=>{
 const dx=w*[-.393,-.202,0,.202,.393][i],dy=-h*[.54,.91,1.06,.91,.54][i]
 el.style.left=x+dx+'px';el.style.top=y+dy+'px'
 if(!reduced.matches)fanMotion(el,dx,dy,i)
 })
}
function fold(i=-1){
 const el=document.querySelector('#fan');if(!el)return
 el.removeAttribute('id');el.classList.add('fading');el.inert=true
 for(const b of el.children)if(b.flight){b.flight.playbackRate=-2;b.flight.play()}
 setTimeout(()=>el.remove(),reduced.matches?0:185)
 $('.screen').inert=false
 const plus=$('nav .add')||$('[data-act=quick]');plus.setAttribute('aria-expanded','false');plus.setAttribute('aria-label','快捷操作');plus.focus({preventScroll:true})
 if(i>=0)act(fanKeys[i]);syncHistory();document.dispatchEvent(new Event('transition-ready'))
}
function aimWhite(i){fanIndex=i;Array.from($('#fan').children).forEach((b,j)=>b.classList.toggle('aim',j===i))}
document.addEventListener('pointerdown',e=>{
 if(!e.isPrimary||e.button!==0)return
 const a=e.target.closest('nav .add')
 if(a){e.stopImmediatePropagation();finger={x:e.clientX,y:e.clientY,open:!!$('#fan')};a.setPointerCapture(e.pointerId);if(!finger.open)quick()}
 else if($('#fan'))e.stopImmediatePropagation()
},true)
document.addEventListener('pointermove',e=>{
 if(!finger||!$('#fan'))return
 if(Math.hypot(e.clientX-finger.x,e.clientY-finger.y)>9)finger.drag=true
 if(finger.drag)aimWhite(Array.from($('#fan').children).findIndex(b=>Math.hypot(parseFloat(b.style.left)-e.clientX,parseFloat(b.style.top)-e.clientY-6)<38))
},true)
document.addEventListener('pointerup',()=>{
 if(!finger)return
 if(finger.drag)fold(fanIndex);else if(finger.open)fold()
 finger=null
},true)
for(const k of ['resize','blur','pointercancel'])window.addEventListener(k,()=>{finger=null;fold()})
document.addEventListener('click',e=>{
 if(e.target.closest('nav .add')){e.stopImmediatePropagation();if(!e.detail)quick();return}
 if($('#fan')){e.stopImmediatePropagation();fold(Number(e.target.closest('[data-fan]')?.dataset.fan??-1))}
},true)
document.addEventListener('keydown',e=>{
 if($('#fan')){
 if(e.key==='Escape')fold()
 else if(e.key==='Tab'||e.key.startsWith('Arrow')){const reverse=e.shiftKey||['ArrowLeft','ArrowUp'].includes(e.key);aimWhite(reverse?(fanIndex<1?4:fanIndex-1):(fanIndex+1)%5);$('#fan').children[fanIndex].focus()}
 else return
 e.preventDefault()
 }else if(e.key==='Escape'&&!dlg.open&&sub)backPage()
})
function fanMotion(el,dx,dy,index){
 const origin=el.offsetHeight/2-el.querySelector('i').offsetHeight/2
 el.style.transformOrigin='50% calc(50% - '+origin+'px)'
 const frames=Array.from({length:25},(_,i)=>{
  const t=i/24, p=i===24?1:1-Math.exp(-6.6*t)*(Math.cos(4.4*t)+1.5*Math.sin(4.4*t))
  const x=-dx*(1-p)*(1+.42*p), y=(origin-dy)*(1-p)*(1-.24*p)
  return {transform:'translate('+x+'px,'+y+'px) scale('+(.36+.64*p)+')',opacity:Math.min(1,p*1.72)}
 })
 const delay=index*13
 el.flight=el.animate(frames,{duration:285,delay,fill:'both',easing:'linear'})
}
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
 const depth=(page&&!guestMode()?1:0)+trail.length+(dlg.open||$('#fan')?1:0)+(activePad?.nested?1:0)
 const from=window.history.state?.level||0
 if(from>depth){rewind=true;window.history.go(depth-from);return}
 for(let n=from+1;n<=depth;n++)window.history.pushState({level:n},'')
}
addEventListener('popstate',()=>{
 if(rewind){rewind=false;syncHistory();return}
 if($('#fan'))fold()
 else if(dlg.open)dismiss()
 else if(sub)backPage()
 else if(page&&!guestMode())go(0)
 syncHistory()
})
let drag31
document.addEventListener('pointerdown',e=>{
 if(!e.isPrimary||e.button||!db||busy||dlg.open||$('#fan')||maskedDisplay())return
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
