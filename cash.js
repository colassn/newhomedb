import {connect,write,logout} from './cloud.js?v=4'
const $=s=>document.querySelector(s),main=$('main'),dlg=$('dialog'),I=k=>icons[k]
const tones=['var(--in)','var(--out)','var(--audit)','var(--move)'],opIcons=['arrow-down-left','arrow-up-right','list-checks','arrow-down-left']
const zero=()=>hkd.map(()=>0),sum=q=>q.reduce((s,n,i)=>s+n*hkd[i],0),money=v=>(v<0?'− ':'')+'HK$ '+(Math.abs(v)/100).toLocaleString('en-HK',{minimumFractionDigits:2}),esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const now=()=>Date.now(),day=86400000,date=t=>new Date(t+28800000).toISOString().slice(0,10),time=t=>date(t)+' '+new Date(t+28800000).toISOString().slice(11,16)
const palettes=['#198465','#4471db','#9762cc','#cc7046','#b94470']
let db,volatile=false,busy=false
function save(){return write(db)}
let tab=0,stockBox=0,cat=0,period=0,table=false,range=30,d=null,layer='',digit='',target,prev,stack=[],warning='',goalBox=-1
const name=i=>esc(db.boxes[i].name),total=()=>db.boxes.reduce((s,b)=>s+sum(b.q),0),dot=i=>'<i class="dot" style="background:'+palettes[i]+'"></i>'
const buttons=(names,active,action)=>'<div class="tabs">'+names.map((n,i)=>'<button data-act="'+action+':'+i+'" class="'+(i===active?'on':'')+'" aria-pressed="'+(i===active)+'">'+n+'</button>').join('')+'</div>'
const btn=(a,t,c='')=>'<button data-act="'+a+'" class="'+c+'">'+t+'</button>'
const line=(l,r,a='')=>(a?'<button data-act="'+a+'"':'<div')+' class="line"><span>'+l+'</span><b>'+r+'</b>'+(a?I('chevron-right')+'</button>':'</div>')
function track(x){return '<div class="track"><i style="background:var(--t);width:'+Math.min(100,x)+'%"></i></div>'}
function goal(i){
 const v=i<0?total():sum(db.boxes[i].q),g=i<0?db.goal:db.boxes[i].goal,p=g?v/g*100:0
 return '<button class="line" data-act="goal:'+i+'">'+(i<0?I('vault'):dot(db.boxes[i].color))+'<span>'+(i<0?'總儲蓄目標':name(i))+'<small>'+(g?'目標 '+money(g):'未設目標')+'</small></span><b>'+(i<0?p.toFixed(1)+'%':money(v))+(g?track(p):'')+'</b>'+I('chevron-right')+'</button>'
}
function at(t,i=-1){
 return db.boxes.reduce((s,b,j)=>{
 if(i!==-1&&j!==i)return s
 const ev=db.log.find(e=>e.at<=t&&(e.src===j||e.dst===j))
 const first=db.log.slice().reverse().find(e=>e.src===j||e.dst===j)
 const q=ev?(ev.src===j?ev.after:ev.destAfter):first?(first.src===j?first.before:first.destBefore):b.q
 return s+(t<(b.created||db.created)?0:sum(q))
 },0)
}
function history(limit){
 return db.log.slice(0,limit).map((e,i)=>line('<span style="color:'+tones[e.op]+'">'+cashOps[e.op]+'</span>　'+name(e.src)+(e.op===3?' → '+name(e.dst):'')+'<small>'+time(e.at)+'</small>',(e.op===0?'+ ':'')+money(e.op===3?-sum(e.delta):sum(e.delta)),'detail:'+i)).join('')
}
function boundary(){
 const t=new Date(now()+28800000)
 t.setUTCHours(0,0,0,0)
 if(period===0)t.setUTCDate(t.getUTCDate()-(t.getUTCDay()+6)%7)
 else if(period===1)t.setUTCDate(1)
 else t.setUTCMonth(0,1)
 return +t-28800000-1
}
function analysis(){
 const t=boundary(),valid=t>=db.created,base=at(t),dates=[...new Set([now(),...db.log.map(e=>e.at),db.created])].sort((a,b)=>b-a).filter(u=>u>t)
 if(valid)dates.push(t)
 const max=Math.max(1,...dates.map(u=>at(u)))
 const diff=hkd.map((v,i)=>db.log.filter(e=>e.at>t&&e.op!==3).reduce((s,e)=>s+e.delta[i],0))
 return '<h2>結餘變化</h2>'+buttons(['本週','本月','今年'],period,'period')+'<small>對比 '+date(t)+' 日終</small><strong class="big">'+(valid?money(total()-base):'資料不足')+'</strong>'+line('期間收入',money(db.log.filter(e=>e.at>t&&!e.op).reduce((s,e)=>s+sum(e.delta),0)))+line('期間支出',money(-db.log.filter(e=>e.at>t&&e.op===1).reduce((s,e)=>s+sum(e.delta),0)))+'<h2>面額變化</h2>'+(valid?diff.map((v,i)=>v?line(labelOf(i),(v>0?'+':'')+v+(i<6?' 張':' 枚')):'').join('')||'未有變化':'未有完整期初庫存')+'</section><section><h2>結餘歷史'+btn('table',table?'睇圖表':'睇表格','link')+'</h2>'+dates.map(u=>line(time(u),money(at(u))+(table?'':track(100*at(u)/max)))).join('')
}
function render(root=main){
 const all=total(),parts=units.map((_,j)=>db.boxes.reduce((s,b)=>s+sum(b.q.map((q,i)=>groupOf(i)===j?q:0)),0))
 const audit=db.log.find(e=>e.op===2)
 const ops='<div class="ops">'+cashOps.map((o,i)=>'<button data-act="op:'+i+'" style="--tone:'+tones[i]+'"><i>'+(i===3?I('arrow-up-right')+I('arrow-down-left'):I(opIcons[i]))+'</i>'+o+'</button>').join('')+'</div>'
 const overview='<div class="hero"><small>全部現金 · HKD</small><strong class="big"><span>HK$</span> '+money(all).slice(4)+'</strong>'+btn('tab:3','較上週末　'+money(all-at(boundaryWeek()))+I('chevron-right'),'link')+'</div>'+ops+(db.draft?btn('resume','繼續'+cashOps[db.draft.op]+'草稿 · '+name(db.draft.src)+I('chevron-right'),'link'):'')+'<h2>我的保管箱'+btn('new',I('plus')+'新增','link')+'</h2><div class="panel">'+db.boxes.map((_,i)=>goal(i)).join('')+'</div></section><section><h2>貨幣分布'+btn('tab:1','查看庫存 ›','link')+'</h2><div class="track">'+parts.map((v,i)=>'<i style="background:'+palettes[i]+';width:'+(all?100*v/all:0)+'%"></i>').join('')+'</div><div class="divide">'+parts.map((v,i)=>'<span>'+dot(i)+units[i]+' '+(v&&100*v/all<0.1?'低於 0.1':(all?100*v/all:0).toFixed(1))+'%</span>').join('')+'</div>'+line('上次盤點',audit?Math.floor((now()-audit.at)/day)+' 日前':'未盤點',audit?'detail:'+db.log.indexOf(audit):'')+goal(-1)+'<h2>最近紀錄'+btn('tab:2','全部 ›','link')+'</h2>'+history(3)
 const box=db.boxes[stockBox]
 const stock='<h2>選擇保管箱</h2>'+db.boxes.map((b,i)=>line((i===stockBox?'✓　':'')+name(i),money(sum(b.q)),'box:'+i)).join('')+ops+'</section><section><h2>'+name(stockBox)+'</h2>'+buttons(units,cat,'cat')+'<div class="denoms">'+box.q.map((v,i)=>groupOf(i)===cat?'<div class="line"><i class="unit">'+currencyIcon(i)+'</i><span>'+labelOf(i)+'<small>'+v+(i<6?' 張':' 枚')+'</small></span><b>'+money(v*hkd[i])+'</b></div>':'').join('')+'</div>'
 root.innerHTML='<header><div><small>PersonalOS　／　雲端</small><h1>現金管理</h1></div>'+btn('settings',I('settings-2')+'<small>設定</small>').replace('<button','<button aria-label="設定"')+'</header>'+(volatile?'<p class="error">瀏覽器未能保存，請勿關閉。</p>':'')+'<div class="columns"><section>'+[overview,stock,'<h2>交易紀錄</h2>'+history(),analysis()][tab]+'</section></div><nav>'+['總覽','庫存','紀錄','分析'].map((x,i)=>btn('tab:'+i,I(['wallet','vault','list-checks','chart-no-axes-combined'][i])+x,tab===i?'on':'')).join('')+'</nav>'
 document.documentElement.classList.toggle('dark',!!db.dark)
}
function boundaryWeek(){const p=period;period=0;const t=boundary();period=p;return t}
function sheet(title,body,foot='',wide=false){
 dlg.style.setProperty('--tone',d&&['edit','review','done','keypad','smart'].includes(layer)?tones[d.op]:'var(--t)')
 dlg.className=wide?'wide':''
 dlg.innerHTML='<header><h1>'+title+'</h1><button aria-label="關閉" data-act="close">'+I('x')+'</button></header><div class="content">'+body+'</div>'+(foot?'<footer>'+foot+'</footer>':'')
 const stepChanged=dlg.open && dlg.dataset.step!==layer
 dlg.dataset.step=layer
 if(!dlg.open)dlg.showModal()
 else if(stepChanged)dlg.querySelector('.content').classList.add('step-in')
}
function close(){dlg.close();layer='';render()}
function begin(op,src){
 d={op,src,dst:src?0:1,q:op===2?db.boxes[src].q.slice():zero(),cat:0}
 if(op===1||op===3)d.cat=groupOf(Math.max(0,db.boxes[src].q.findIndex(Boolean)))
 warning='';stack=[];edit()
}
const limited=()=>d.op===1||d.op===3
const delta=()=>d.q.map((q,i)=>d.op===2?q-db.boxes[d.src].q[i]:limited()?-q:q)
const amount=()=>d.op===2?sum(delta()):sum(d.q)
function draft(){db.draft=structuredClone(d);save()}
function edit(){
 layer='edit'
 const b=db.boxes[d.src],audit=d.op===2
 const picker='<section><small>'+(d.op===3?'來源保管箱':'保管箱')+'</small>'+line(name(d.src),money(sum(b.q)),'pick:0')+(d.op===3?'<h3>轉入保管箱</h3>'+line(name(d.dst),money(sum(db.boxes[d.dst].q)),'pick:1'):'')+(d.op===1?btn('smart',I('coins')+'智能配搭','link'):'')+(audit?'<div class="info">未改動嘅面額沿用帳面數量。</div>':'')+ '<div class="flex"><small>點面額加一 · 點數量用鍵盤</small>'+btn('undo','撤銷','link')+'</div></section>'
 sheet(cashOps[d.op],picker+'<section>'+buttons(units,d.cat,'category')+'<div id="rows"></div></section>','<div><small>'+(audit?'盤點差額':'合計')+'</small><b id="amount"></b></div>'+btn('review','核對'+cashOps[d.op],'primary'),true)
 update()
}
function update(rows=$('#rows'),category=d.cat){
 const b=db.boxes[d.src],audit=d.op===2
 const preview=!rows.isConnected
 d.q.forEach((q,i)=>{
 if(groupOf(i)!==category||limited()&&!b.q[i])return
 let r=rows.querySelector('#r'+i)
 if(!r){
 r=document.createElement('div');r.id='r'+i;r.className='count'
 r.innerHTML=btn('plus:'+i,'<i>'+currencyIcon(i)+'</i><span>'+labelOf(i)+'<small></small></span>')+btn('minus:'+i,'−','step')+btn('qty:'+i,'','qty')+btn('plus:'+i,'＋','step')
 rows.append(r)
 r.querySelectorAll('button').forEach((x,j)=>x.setAttribute('aria-label',labelOf(i)+['加一','減一','輸入數量','增加'][j]))
 }
 r.querySelector('small').textContent=(audit?'帳面 ':limited()?'餘下 ':'庫存 ')+(limited()?b.q[i]-q:b.q[i])+(i<6?' 張':' 枚')+(audit&&q!==b.q[i]?'　差 '+(q-b.q[i]):'')
 r.querySelector('.qty').textContent=q
 r.children[1].disabled=q===0
 r.children[3].disabled=q>=maxQty(i)
 })
 if(!rows.children.length)rows.textContent='呢個分類未有庫存'
 if(preview)return
 $('#amount').textContent=money(amount())
 $('[data-act=review]').disabled=!audit&&!sum(d.q)
 $('[data-act=undo]').disabled=!stack.length
}
const maxQty=i=>limited()?db.boxes[d.src].q[i]:9999
function change(i,n){
 if(n<0||n>maxQty(i)||n===d.q[i])return
 stack.push(d.q.slice());d.q[i]=n;draft();update()
 const el=$('#r'+i+' .qty');el.classList.remove('pop');void el.offsetWidth;el.classList.add('pop')
}
function keypad(i){
 target=i;layer='keypad';digit=''
 const mode=i<0
 sheet(mode?'智能提取':labelOf(i),'<small>'+(mode?'輸入需要提取嘅港幣金額':'輸入數量 · 最多 '+maxQty(i))+'</small><div class="amount">0</div><div class="pad">'+[1,2,3,4,5,6,7,8,9,mode?'.':'清除',0,'⌫'].map(v=>btn('digit:'+v,v)).join('')+'</div><small id="err" class="error"></small>',btn('edit','返回','secondary')+btn('enter',mode?'計算配搭':'套用','primary'))
}
function solve(q,value,reverse=false){
 if(value>sum(q))return null
 const order=hkd.map((_,i)=>i);if(reverse)order.reverse()
 const memo=new Set(),out=zero()
 function fill(j,n){
 if(!n){for(let k=j;k<13;k++)out[order[k]]=0;return true}
 if(j===13||memo.has(j+':'+n))return false
 const available=order.slice(j).reduce((s,i)=>s+q[i]*hkd[i],0)
 if(n>available)return false
 const i=order[j]
 const least=Math.max(0,Math.ceil((n-available+q[i]*hkd[i])/hkd[i]))
 for(let m=Math.min(q[i],Math.floor(n/hkd[i]));m>=least;m--){
 if(reverse&&j<12&&(n-m*hkd[i])%hkd[order[j+1]]&&hkd[order[j+1]]%hkd[i]===0&&hkd.slice(0,i).every(v=>v%hkd[order[j+1]]===0))continue
 out[i]=m
 if(fill(j+1,n-m*hkd[i]))return true
 }
 memo.add(j+':'+n);return false
 }
 return fill(0,value)?out:null
}
function description(q){return q.map((v,i)=>v?labelOf(i)+' × '+v:'').filter(Boolean).join('、')}
let proposals=[]
function smart(v){
 layer='smart'
 const q=db.boxes[d.src].q
 proposals=[]
 function offer(p){if(p&&!proposals.some(x=>String(x)===String(p)))proposals.push(p)}
 offer(solve(q,v));const smallFirst=solve(q,v,true);offer(smallFirst)
 if(proposals[0])proposals[0].forEach((n,i)=>{if(n&&proposals.length<4){const copy=q.slice();copy[i]=n-1;offer(solve(copy,v))}})
 proposals.sort((a,b)=>a.reduce((s,n)=>s+n,0)-b.reduce((s,n)=>s+n,0))
 let content=proposals.map((p,j)=>btn('use:'+j,'<span>'+(j===0?'建議配搭':String(p)===String(smallFirst)?'細面額優先':'方案 '+(j+1))+' · '+p.reduce((s,n)=>s+n,0)+' 張／枚<small>'+description(p)+'</small></span>'+I('chevron-right'),'line')).join('')
 if(!content){
 content='<div class="info">'+(sum(q)<v?'本箱餘額不足，尚差 '+money(v-sum(q)):'面額未能湊足。缺少或不足嘅面額：'+hkd.map((a,i)=>a<=v&&q[i]<Math.floor(v/a)?labelOf(i):'').filter(Boolean).join('、'))+'</div>'
 for(const [i,b] of db.boxes.entries()){
 if(i===d.src)continue
 const p=solve(q.map((n,j)=>n+b.q[j]),v)
 if(p){const a=p.map((n,j)=>Math.min(n,q[j])),other=p.map((n,j)=>n-a[j])
 content+='<h3>可分箱提取 · 請逐箱記錄</h3>'+line(name(d.src),money(sum(a)))+'<small>'+description(a)+'</small>'+line(name(i),money(sum(other)))+'<small>'+description(other)+'</small>';break}
 }
 }
 sheet('智能提取','<div class="amount">'+money(v)+'</div>'+content,btn('edit','手動選擇','secondary')+btn('smart','重新輸入','primary'))
}
function detail(e){
 return '<small>'+time(e.at)+'</small>'+line(name(e.src),money(sum(e.before))+' → '+money(sum(e.after)))+(e.op===3?line(name(e.dst),money(sum(e.destBefore))+' → '+money(sum(e.destAfter)))+'<p class="info">轉移不改變全部現金總額。</p>':'')+'<h3>'+(e.op===2?'帳面 → 實點':'面額明細')+'</h3>'+e.delta.map((v,i)=>!v?'':line(labelOf(i),e.op===2?e.before[i]+' → '+e.after[i]+'（'+(v>0?'+':'')+v+'）':Math.abs(v)+(i<6?' 張':' 枚'))).join('')+(e.delta.every(v=>!v)?'所有面額相符':'')
}
function event(){
 const before=db.boxes[d.src].q.slice(),diff=delta()
 const e={op:d.op,src:d.src,delta:diff,before,after:before.map((n,i)=>n+diff[i]),at:now()}
 if(d.op===3){e.dst=d.dst;e.destBefore=db.boxes[d.dst].q.slice();e.destAfter=e.destBefore.map((n,i)=>n-diff[i])}
 return e
}
function review(){
 layer='review'
 const e=event()
 sheet('核對'+cashOps[d.op],'<div class="center"><h2 style="display:block">'+name(d.src)+(d.op===3?' → '+name(d.dst):'')+'</h2><div class="amount">'+money(amount())+'</div></div>'+detail(e)+(Math.abs(amount())>=(db.limit||50000)?'<p class="info">已達大額門檻，請再核對箱名及金額。</p>':''),btn('edit','返回修改','secondary')+btn('commit','確認'+cashOps[d.op],'primary'))
}
async function commit(){
 if(layer!=='review')return
 const e=event(),value=amount()
 if(e.after.some(n=>n<0)||e.src===e.dst)return
 db.boxes[e.src].q=e.after.slice()
 if(e.op===3)db.boxes[e.dst].q=e.destAfter.slice()
 db.log.unshift(e);db.last=e.src;db.draft=null;busy=true;dlg.inert=true
 const ok=await save()
 busy=false;dlg.inert=false
 if(!ok)return
 render()
 layer='done'
 sheet(cashOps[e.op]+'完成','<div class="center"><i class="badge">✓</i><strong class="big">'+money(value)+'</strong><small>已記入雲端帳簿</small></div>'+line(name(e.src),money(sum(e.after)))+(e.op===3?line(name(e.dst),money(sum(e.destAfter))):'')+line('全部現金',money(total())),btn('again','再記一筆','secondary')+btn('finish','完成','primary'))
}
function goalForm(i){
 layer='goal';goalBox=i
 const b=db.boxes[i],v=b?sum(b.q):total(),g=b?b.goal:db.goal,progress=g?100*v/g:0
 const start=Math.max(now()-range*day,b?.created||db.created),base=at(start,i),gain=v-base
 const duration=(g-v)*(now()-start)/gain
 const eta=!g?'未設目標':v>=g?'已達標':gain>0&&duration<day*36500?date(now()+duration):'暫時未能估算'
 sheet(b?name(i):'總儲蓄目標','<small>現有 '+money(v)+'　·　'+progress.toFixed(1)+'%</small>'+track(progress)+line('預計達標',eta)+buttons(['30 日','90 日','全部'],range===30?0:range===90?1:2,'range')+'<small>按期間結餘變化估算 · 起點 '+money(base)+'</small>'+ (b?'<h3>名稱</h3><input id="boxname" maxlength="18" value="'+name(i)+'">'+colorsUI(b.color):'')+'<h3>目標金額（HK$）</h3><input id="goal" inputmode="decimal" value="'+g/100+'"><small class="error" id="err"></small>',btn('saveGoal','儲存設定','primary'))
}
function colorsUI(c){return '<div class="flex">'+palettes.map((p,i)=>btn('color:'+i,'<i style="background:'+p+';width:26px;height:26px;border-radius:50%;color:white">'+(i===c?'✓':'')+'</i>')).join('')+'</div>'}
function dismiss(){if(busy)return
 if(['keypad','smart','pick','review','abandon'].includes(layer))return edit()
 if(layer==='edit'&&db.draft){
 layer='abandon';sheet('保留今次點算？','<p class="info">草稿未入帳，可稍後繼續。</p>'+btn('edit','繼續輸入','link'),btn('discard','放棄草稿','secondary')+btn('keep','保留草稿','primary'));return
 }
 close()
}
function start(i){begin(i,tab===1?stockBox:db.last)}
let nextOp=0
function switchView(selector,change){
 const old=$(selector)
 const pos=old.getBoundingClientRect().left
 const focus=old.parentElement.contains(document.activeElement)
 const scroll=dlg.open?dlg.querySelector('.content').scrollTop:0
 change()
 const target=$(selector)
 if(dlg.open)dlg.querySelector('.content').scrollTop=scroll
 if(focus)target.focus({preventScroll:true})
 const distance=pos-target.getBoundingClientRect().left
 if(!distance)return
 target.style.setProperty('--travel',distance+'px')
 target.parentElement.parentElement.style.setProperty('--shift',-Math.sign(distance)*20+'px')
 target.classList.add('slide-choice')
}
function act(command){if(busy||!db)return
 const [a,arg]=command.split(':'),i=+arg
 switch(a){
 case 'logout':return logout()
 case 'tab':{
 const direction=Math.sign(i-tab)
 if(!direction)return;switchView("nav .on",()=>{tab=i;render()});scrollTo(0,0)
 if(direction){
  const pane=main.querySelector('.columns')
  pane.style.setProperty('--shift',direction*12+'px')
  pane.classList.add('page-in')
  main.querySelector('nav .on').classList.add('selected')
 }
 return
 }
 case 'box':stockBox=i;cat=0;break
 case 'cat':if(cat===i)return;return switchView('main .tabs .on',()=>{cat=i;render()})
 case 'table':table=!table;break
 case 'period':if(period===i)return;return switchView('main .tabs .on',()=>{period=i;render()})
 case 'settings':layer='settings';return sheet('設定',btn('theme',db.dark?'切換淺色':'切換深色','line')+'<h3>大額提示門檻（HK$）</h3><input id="limit" inputmode="decimal" value="'+(db.limit||50000)/100+'"><small id="err" class="error"></small><p class="info">獨立雲端帳簿</p>'+btn('logout','登出','line')+'<p></p>',btn('limit','儲存','primary'))
 case 'theme':db.dark=!db.dark;save();return close()
 case 'limit':case 'saveGoal':{
 const raw=$(a==='limit'?'#limit':'#goal').value.trim(),v=Math.round(+raw*100)
 if(!/^\d{1,9}(\.\d{1,2})?$/.test(raw)||(!v&&a==='limit')){$('#err').textContent='請輸入有效金額';return}
 if(a==='limit')db.limit=v
 else if(goalBox<0)db.goal=v
 else{
 const title=$('#boxname').value.trim()
 if(!title||db.boxes.some((b,j)=>j!==goalBox&&b.name===title)){$('#err').textContent='請輸入未使用嘅名稱';return}
 db.boxes[goalBox]={...db.boxes[goalBox],name:title,goal:v,color:[...dlg.querySelectorAll('[data-act^="color"]')].findIndex(x=>x.textContent==='✓'),q:db.boxes[goalBox]?.q||zero(),created:db.boxes[goalBox]?.created||(goalBox>=db.boxes.length?now():db.created)}
 }
 save();return close()}
 case 'goal':return goalForm(i)
 case 'range':{
 const g=$('#goal').value,n=$('#boxname')?.value,c=[...dlg.querySelectorAll('[data-act^="color"]')].findIndex(x=>x.textContent==='✓')
 range=[30,90,99999][i];goalForm(goalBox);$('#goal').value=g
 if(n!==undefined){$('#boxname').value=n;act('color:'+c)}
 return}
 case 'new':goalBox=db.boxes.length;layer='new';return sheet('新增保管箱','<h3>名稱</h3><input id="boxname" maxlength="18" placeholder="例如：儲蓄箱">'+colorsUI(0)+'<h3>目標金額（HK$）</h3><input id="goal" inputmode="decimal" value="0"><small class="error" id="err"></small>',btn('saveGoal','新增','primary'))
 case 'color':dlg.querySelectorAll('[data-act^="color"] i').forEach((el,j)=>el.textContent=i===j?'✓':'');return
 case 'op':if(db.draft){nextOp=i;layer='choice';return sheet('已有點算草稿','<p class="info">'+name(db.draft.src)+' · '+cashOps[db.draft.op]+'</p>',btn('replace','放棄並新開','secondary')+btn('resume','繼續草稿','primary'))}return start(i)
 case 'replace':db.draft=null;save();return start(nextOp)
 case 'resume':d=structuredClone(db.draft);stack=[];return edit()
 case 'category':if(d.cat===i)return;return switchView('dialog .tabs .on',()=>{d.cat=i;if(db.draft)draft();edit()})
 case 'pick':layer='pick';return sheet(i?'轉入保管箱':'選擇保管箱',db.boxes.map((b,j)=>i&&j===d.src?'':line(name(j),money(sum(b.q)),(i?'dest:':'src:')+j)).join(''))
 case 'dest':d.dst=i;draft();return edit()
 case 'src':if(i===d.src)return edit()
 if(db.draft){layer='pick';return sheet('切換保管箱？','<p class="info">逐箱分開記錄。切換會清除今次未入帳數量。</p>',btn('edit','返回','secondary')+btn('switch:'+i,'清除並切換','primary'))}
 case 'switch':db.draft=null;save();return begin(d.op,i)
 case 'plus':return change(i,d.q[i]+1)
 case 'minus':return change(i,d.q[i]-1)
 case 'undo':if(stack.length){d.q=stack.pop();draft();update()}return
 case 'qty':return keypad(i)
 case 'smart':return keypad(-1)
 case 'digit':{
 if(arg==='⌫')digit=digit.slice(0,-1)
 else if(arg==='清除')digit=''
 else if((target<0?/^\d{0,8}(\.\d{0,2})?$/:/^\d{0,4}$/).test(digit+arg))digit+=arg
 $('.amount').textContent=digit||'0';return}
 case 'enter':if(!digit||!Number.isFinite(+digit)||(target<0?+digit<=0||Math.round(+digit*100)%10:+digit>maxQty(target))){$('#err').textContent='請檢查數量或金額，港幣最小單位為一毫';return}
 if(target<0)return smart(Math.round(+digit*100))
 edit();return change(target,+digit)
 case 'use':stack.push(d.q.slice());d.q=proposals[i].slice();d.cat=groupOf(d.q.findIndex(Boolean));draft();return edit()
 case 'review':return review()
 case 'commit':return commit()
 case 'detail':layer='detail';return sheet(cashOps[db.log[i].op]+'紀錄',detail(db.log[i]),btn('finish','完成','primary'))
 case 'edit':return edit()
 case 'again':return start(d.op)
 case 'discard':db.draft=null;save()
 case 'finish':case 'keep':return close()
 case 'close':return dismiss()
 }
 render()
}
dlg.oncancel=e=>{e.preventDefault();dismiss()}

let timer,repeat,pressed=false,point
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
function stop(){clearTimeout(timer);clearInterval(repeat)}
function gesture(target){
 const tabs=target.closest('.tabs')
 if(dlg.open){
  if(layer!=='edit'||!target.closest('#rows,.tabs'))return
  if(target.closest('.step,.qty'))return
  return ['category',d.cat,3,$('#rows'),$('dialog .tabs')]
 }
 if(!main.querySelector('nav'))return
 if(tab===1&&(tabs||target.closest('.denoms')))return ['cat',cat,3,$('.denoms'),$('main .tabs')]
 if(tab===3&&tabs)return ['period',period,3,$('.columns'),$('main .tabs')]
 return ['tab',tab,4,$('.columns'),$('nav')]
}
// Build just the neighbouring view off-screen without touching a draft or saving.
function neighbor(g,index){
 if(g.kind==='category'){
  const rows=document.createElement('div')
  update(rows,index)
  return rows
 }
 const holder=document.createElement('div'),old=[tab,cat,period]
 try{
  if(g.kind==='tab')tab=index
  else if(g.kind==='cat')cat=index
  else period=index
  render(holder)
  return holder.querySelector(g.kind==='cat'?'.denoms':'.columns')
 }finally{[tab,cat,period]=old}
}
function move(g,x){
 const dir=-Math.sign(x),next=g.index+dir
 const valid=next>=0&&next<g.count&&dir!==0
 if(g.dir!==dir){
  g.preview?.remove()
  g.dir=dir;g.preview=null
  if(valid&&!reduced.matches){
   const clone=neighbor(g,next)
   clone.inert=true
   clone.setAttribute('aria-hidden','true')
   clone.querySelectorAll('[id]').forEach(n=>n.removeAttribute('id'))
   clone.classList.add('preview')
   g.preview=clone
   g.frame.append(clone)
  }
 }
 g.dx=valid?Math.max(-g.width,Math.min(g.width,x)):x*.14
 g.next=valid?next:g.index
 if(reduced.matches)return
 g.view.style.translate=g.dx+'px'
 if(g.preview)g.preview.style.translate=(g.dx+dir*g.width)+'px'
 g.indicator.style.setProperty('--drag',(-g.dx/g.width*g.pitch)+'px')
}
function finish(g,commit){
 if(!g.frame)return
 const go=commit&&g.next!==g.index&&g.view.isConnected
 const offset=g.dx+(go?g.dir*g.width:0)
 const travel=-offset/g.width*g.pitch
 g.indicator.classList.remove('dragging')
 g.indicator.style.removeProperty('--drag')
 g.view.style.translate=''
 g.frame.replaceWith(g.view)
 if(!g.view.isConnected)return
 if(go)act(g.kind+':'+g.next)
 if(reduced.matches)return
 const view=go?$(g.kind==='cat'?'.denoms':g.kind==='category'?'#rows':'.columns'):g.view
 const indicator=go?$(g.kind==='tab'?'nav .on':g.kind==='category'?'dialog .tabs .on':'main .tabs .on'):g.indicator
 if(!view||!indicator)return
 indicator.classList.remove('slide-choice')
 indicator.style.setProperty('--travel',travel+'px')
 void indicator.offsetWidth
 indicator.classList.add('slide-choice')
 view.classList.remove('page-in')
 view.classList.add('settling')
 view.animate([{translate:offset+'px'},{translate:'0px'}],{duration:205,easing:'cubic-bezier(.2,.8,.3,1)'})
}
function cancelDrag(){
 stop()
 const g=point;point=null
 if(g){pressed=true;finish(g,false)}
}
document.addEventListener('pointerdown',e=>{
 if(point)cancelDrag()
 if(!e.isPrimary||e.button!==0||busy||!db||e.target.closest('input,.entry'))return
 pressed=false
 const b=e.target.closest('[data-act]')
 point={id:e.pointerId,x:e.clientX,y:e.clientY,b,start:e.timeStamp,route:gesture(e.target)}
 if(b?.dataset.act.startsWith('plus:'))timer=setTimeout(()=>{pressed=true;act(b.dataset.act);repeat=setInterval(()=>act(b.dataset.act),160)},460)
})
document.addEventListener('pointermove',e=>{
 const g=point
 if(!g||g.id!==e.pointerId||g.vertical||pressed&&!g.frame)return
 const x=e.clientX-g.x,y=e.clientY-g.y
 if(!g.frame){
  if(Math.max(Math.abs(x),Math.abs(y))<8)return
  stop()
  if(Math.abs(x)<Math.abs(y)*1.2){g.vertical=true;return}
  if(!g.route)return
  const [kind,index,count,view,bar]=g.route
  if(!view?.isConnected||!bar?.isConnected)return cancelDrag()
  const frame=document.createElement('div'),indicator=bar.querySelector('.on')
  frame.className='swipe-frame'
  const pitch=bar.children[1].getBoundingClientRect().left-bar.children[0].getBoundingClientRect().left
  Object.assign(g,{kind,index,count,view,frame,indicator,pitch,width:view.offsetWidth||1})
  pressed=true
  document.body.setPointerCapture(e.pointerId)
  view.before(frame);frame.append(view)
  indicator.classList.add('dragging')
  g.speed=0
 }
 if(e.timeStamp-(g.lastTime??g.start)>=12){
  g.speed=(x-(g.lastX||0))/(e.timeStamp-(g.lastTime??g.start))
  g.lastX=x;g.lastTime=e.timeStamp
 }
 move(g,x)
})
document.addEventListener('pointercancel',cancelDrag)
window.addEventListener('blur',cancelDrag)
window.addEventListener('resize',cancelDrag)
document.addEventListener('pointerup',e=>{
 const g=point
 if(!g||g.id!==e.pointerId)return
 stop();point=null
 const x=e.clientX-g.x,y=e.clientY-g.y
 if(g.frame){
  move(g,x)
  const fast=e.timeStamp-g.lastTime<90&&g.speed*Math.sign(x)>.45
  finish(g,Math.abs(x)>Math.min(110,g.width*.25)||fast&&Math.abs(x)>28)
  return
 }
 if(pressed)return
 if(layer==='edit'&&g.y<dlg.getBoundingClientRect().top+65&&y>85){pressed=true;dismiss()}
 else if(Math.abs(x)>50&&Math.abs(y)<32&&g.b?.dataset.act.startsWith('plus:')){
  pressed=true;act((x<0?'minus:':'plus:')+g.b.dataset.act.split(':')[1])
 }
})
document.addEventListener('click',e=>{if(pressed&&e.detail){pressed=false;return}const b=e.target.closest('[data-act]');if(b)act(b.dataset.act)})
connect(state=>{
 db=state??{boxes:['主要保管箱','臨時保管箱'].map((name,color)=>({name,color,q:zero(),goal:0})),goal:0,last:0,draft:null,created:now(),log:[]}
 d=db.draft
 render()
})
