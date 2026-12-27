// PersonalOS 5 · 香港電車街景與私人桌面。
function hkScene5(){
 const times=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
 const svg=(v,body,extra)=>`<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" viewBox="0 0 ${v}" ${extra}>${body}</svg>`
 const skyline=[[146,104,10],[160,94,12],[176,80,7],[186,65,16],[205,91,9],[213,81,12],[228,95,20],[260,67,13],[280,76,15],[310,60,8],[321,46,16],[342,33,12],[361,52,10],[373,16,24]];
 return svg('390 188',`
 <defs>
   <linearGradient id="pos5forest" x1="0" x2="1" y1="0" y2="0"><stop stop-color="var(--skyPaper)"/><stop offset=".45" stop-color="#cedbca"/><stop offset="1" stop-color="#9abbab"/></linearGradient>
   <linearGradient id="pos5paint" x1="0" x2="0.9" y1="0" y2="1"><stop stop-color="#218472"/><stop offset="1" stop-color="#096053"/></linearGradient>
 </defs>
 <circle cx="250" cy="68" r="44" class="hkSun" fill="var(--skySun)"/>
 <g fill="var(--skyPaper)"><path d="M206 61h49l-19-2-2-3-7-2-3-3-6 2-4 4-6 1zm66-12h34l-22-4-7 2Z"/></g>
 <path d="M110 135 145 116 156 115 184 92 197 94 204 90 215 93 237 76 252 83 283 58 302 66 333 53 372 77 400 69V154H110Z" fill="#e1e6d6"/>
 <g fill="#bccfbe">${skyline.map(([x,y,w],i)=>`<path d="M${x} 149V${y}h${w}V149Z"/>${i%2?`<path d="M${x+2} ${y+1}v-4h5v5" />`:''}<path d="M${x+2} ${y+3}v49" stroke="#f8f5e8" stroke-opacity=".6"/>`).join('')}</g>
 <path fill="#94b7a7" d="M210 130V70l9-10v-9l10-6v85Z"/>
 <path d="M219 63V31m8 17V27m-16 46 17 20-17 19m17-50-17 20 17 21m-9-40 9-10" fill="none" stroke="#f8f2d9" stroke-width="1.25"/>
 <path d="M93 155 140 134l16-9 10 1 36-19 35 4 25-6 28-23 32 14 29-20 41 16v68Z" fill="url(#pos5forest)"/>
 <g fill="none" stroke="#284b43" stroke-linecap="round">
 <path d="M121 8q92 39 272-3M192 0q68 29 212 31M360-1l-1 135m-3 15 3-81m-44-44 44 14m-44-14 37 2m-126-7 132 10m-180 60 41-15" stroke-width=".92"/>
 <path d="M166 40q4-1 7 3 2-5 7-5m-32 19q4 0 6 3 2-4 5-4m20-30q3-1 6 2 3-3 6-2" stroke-width="1.4"/>
 <path d="m272 63 39-41 4 1-41 42" stroke-width="1.4" fill="#164838"/>
 </g>
 <g fill="#789f88"><path d="M171 143v-27h15v27m-26 0v-17h11v18m18-1v-34h35v35m4-8V99h21v45m70-3V97h19v43"/>
 ${times(5,i=>`<path d="M${191+i*6} 113v22m2-22v22" stroke="#d7ddba" stroke-dasharray="3 3"/>`)}
 </g>
 <path d="M94 151Q207 142 395 136V176L273 163 62 155Z" fill="#e3dfc5"/>
 <path fill="#799189" d="M27 171q110-16 210-22Q119 160 60 171ZM140 186q80-19 168-33-69 14-148 33Zm52-13q36-8 71-15-51 12-71 15M64 159l120-10-113 11Zm281-7 42 3v2Z"/>
 <g fill="#3c725f"><path d="M324 143q30-8 70-6v7Z"/><circle cx="375" cy="98" r="23"/><circle cx="389" cy="114" r="22"/><circle cx="352" cy="110" r="15"/><circle cx="342" cy="130" r="12"/><circle cx="393" cy="83" r="16"/></g>
 <path d="M371 139q4-23 3-47m-2 30-12-13m14 4 12-12" stroke="#234f44" stroke-width="2" fill="none"/>
 <path fill="#143c34" d="m202 149 53-7 86 8-47 10-69-7Z"/>
 <g stroke="#183e36" stroke-linejoin="round" stroke-width="1.3">
 <path d="m227 72 46-22q10-3 38-1 12 1 13 10l-2 86-47 5-48-7Z" fill="#113d35"/>
 <path d="m227 72 46-17 3 93-48-8Z" fill="#31665a"/>
 <path d="M225 72q10-9 48-23 32-6 47 1l4 4-51 2Z" fill="#efe9ca"/>
 <path d="M272 57q27-6 51-2v89q-6 9-50 7Z" fill="url(#pos5paint)"/>
 <path d="M272 69q24-6 51-3v26l-51 2Z" fill="#f3e7c2"/>
 <path d="M228 76l43-8v27l-43 4Z" fill="#c6cdaf"/>
 <path d="m227 101 45-7 52-2v5l-52 3-45 3Z" fill="#fcda87"/>
 <path d="M228 106l42-4v24l-42-1Z" fill="#c0c6a9"/>
 <path d="M273 104q19-4 50-3v24l-50 1Z" fill="#ffebba"/>
 <path d="M273 137h50v6q-8 5-50 4Z" fill="#105044"/>
 <path d="M278 59q19-4 39-2v7l-39 2Z" fill="#102d27"/>
 <path d="M226 132l45 2v3l-45-3Z" fill="#ebbb69"/>
 </g>
 <g fill="#1a423d">${times(5,i=>`<path d="M${230+i*8} ${78-i*1.6}l6-1.1v${18+i*.9}l-6 .65Z" /><path d="M${230+i*8} ${108-i*.62}l5.8-.45V122h-5.8Z"/>`)}
 ${times(3,i=>`<rect x="${276+i*15.6}" y="${71-i}" width="12.5" height="${19+i*.25}" rx="1.5"/><rect x="${276+i*15.6}" y="${106-i*.9}" width="12.5" height="${16+i*.7}" rx="1.4"/>`)}</g>
 <g fill="#87b4ac"><path d="M276 71h12l-12 15Zm16-1h12l-12 15Zm16-1h10l-10 14Z"/><path d="M276 106h11l-11 13Zm16-1h12l-12 12Zm16-1h11l-11 12Z"/></g>
 <g fill="#fcf1d3"><circle cx="298" cy="134" r="4" stroke="#163730" stroke-width="2"/><circle cx="278" cy="132" r="1.6"/><circle cx="318" cy="131" r="1.6"/>
 <text x="281" y="64" font-size="5.6" font-family="Arial,sans-serif" letter-spacing="1">CENTRAL</text><text x="280" y="144" font-size="6.5" font-weight="bold">27</text></g>
 <g stroke="#234e42" fill="#214f42"><path d="M202 144V84h-10m4 0 6 5" stroke-width="1.5"/><path d="M189 86q2-4 7 0Z"/></g>
 <g stroke="#28574b" stroke-width="1.3"><path d="M338 161v-32m18 35v-34m25 37v-36m-50 .5 64 1m-64 4 64 2m-64 5 64 4" fill="none"/></g>
 <g fill="#1c5745"><path d="M342 158q7-11 16-6-2-9 11-7 4-13 22-10v45Z"/><path fill="#628864" d="M370 169q1-13 12-10-1-8 11-10v25Z"/></g>
 `,'class="hkTram"');
}
Object.assign(glyph31,{
 folder:'M2.5 7V5A1.5 1.5 0 0 1 4 3.5h6L13 7h7a1.5 1.5 0 0 1 1.5 1.5v10A1.5 1.5 0 0 1 20 20H4a1.5 1.5 0 0 1-1.5-1.5Zm0 2.5h19',
 star:'m12 2 3.1 6.5L22 9.6l-5 5 .9 7-5.9-3-6 3 1-7-5-5 6.9-1.1Z',
 tie:'m10 8 3-3a4.3 4.3 0 0 1 6 6l-3 3m-2 2-3 3a4.3 4.3 0 0 1-6-6l3-3m1 5 6-6',
 spark:'M11 4q0 8-8 9 8 0 8 9 0-9 8-9-8-1-8-9Zm7-2v6m-3-3h6',
 safe5:'M5 3h14q2 0 2 2v13q0 2-2 2H5q-2 0-2-2V5q0-2 2-2Zm5 6a3 3 0 1 0 0 6 3 3 0 0 0 0-6Zm7 0v6M7 20v2m10-2v2',
 down5:'M6 9l6 6 6-6',clock5:'M21 12a9 9 0 1 0-18 0 9 9 0 0 0 18 0M12 6v6l4 2',
 cloud5:'M5 18a4 4 0 0 1 0-8 6 6 0 0 1 12 0 4 4 0 0 1 1 8Z'
})
const blockLabels5={short:'常用捷徑',funds:'現金與待收',pins:'置頂備忘',due:'今日事項',recent:'最近使用',activity:'近期活動'}
const dockLabels5=['首頁','財務','備忘','更多']
function order5(values,all){
 const list=Array.isArray(values)?values:[]
 return [...new Set([...list,...all])].filter(x=>all.includes(x))
}
const blocks5=()=>order5(pref().homeBlocks,Object.keys(blockLabels5))
const tabs5=()=>order5(pref().dockOrder,[0,1,2,3])
const brand5='<svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true"><path d="M2 9C2 4.6 5.6 1 10 1h11L2 20Z"/><path d="M2 24 24 2c8 2 8 15-1 18-3 1-5 .3-9 1L4 31H2Z"/><circle cx="23" cy="27" r="4"/></svg>'
function nav5(){
 const ids=[0,financePage,3,4]
 const buttons=tabs5().map(idx=>{
  const id=ids[idx]
  return `<button data-act="page:${id}" ${page===id?'class="on" aria-current="page"':''}>${mark31(['house','wallet','notebook-pen','other'][idx])}${dockLabels5[idx]}</button>`
 })
 buttons.splice(2,0,`<button class="add" data-act="quick" aria-haspopup="dialog" aria-label="快速新增">${I('plus')}</button>`)
 return `<nav class="dock" aria-label="主導覽">${buttons.join('')}</nav>`
}
function hello5(){
 const h=new Date(now()+28800000).getUTCHours()
 const title=h<5?'夜深了':h<12?'早安':h<18?'午安':'晚上好'
 return title+(pref().nickname5?'，'+esc(pref().nickname5):'')
}
function weatherAlert5(){
 const brief=warningBrief()
 return brief.includes('<b>')?btn('open:weather',brief,'alertWeather'):''
}
function lobby5(){
 const t=new Date(now()+28800000)
 const stamp=`${t.getUTCMonth()+1} 月 ${t.getUTCDate()} 日　星期${'日一二三四五六'[t.getUTCDay()]}`
 return `<section class="lobby5">
  <button data-act="open:display" class="scene5" aria-label="開啟展示模式">${hkScene5()}</button>
  <div class="hi5"><b>${hello5()}</b><span>${stamp}</span></div>
  <button data-act="open:weather" class="weather5" aria-label="香港天氣與警告"><span class="weather">${weatherText}</span>${I('chevron-right')}</button>
  <div class="warn5">${weatherAlert5()}</div>
 </section>`
}
function split5(q){
 const count=(a,b)=>q.slice(a,b).reduce((s,n)=>n+s,0)
 return [count(0,6),count(6,10),count(10,13)]
}
function counts5(q,small=false){
 if(amountsHidden&&!sub&&!page)return '已隱藏數量'
 const [paper,coin,fraction]=split5(q)
 return small?`${paper} 張 · ${coin+fraction} 枚`:`紙幣 ${paper} 張　硬幣 ${coin+fraction} 枚`
}
function allUnits5(){
 const result=zero()
 for(const b of db.boxes)b.q.forEach((v,i)=>{result[i]+=v})
 return result
}
function financial5(fees){
 const q=allUnits5(),people=loanPositions().filter(p=>p.due>0).sort((a,b)=>b.due-a.due)
 const subs=fees.reduce((n,r)=>n+r.due,0),sumDue=people.reduce((n,r)=>n+r.due,0)
 const boxes=db.boxes.map((box,i)=>btn('contents5:'+i,boxIcon(i)+`<span>${name(i)}<small>${counts5(box.q,true)}</small></span><b>${homeMoney(sum(box.q))}</b>${I('chevron-right')}`,'line5')).join('')
 const rows=people.slice(0,3).map(x=>btn('person:'+x.id,`<i class="avatar5" style="--hue:${palettes[x.id%5]}">${esc(Array.from(x.p.name)[0]||'人')}</i><span>${personName(x.id)}<small>${x.open} 筆未清</small></span><b>${homeMoney(x.due)}</b>${I('chevron-right')}`,'line5')).join('')
 return `<section class="finance5">
 <div class="summary boxGroup5">
 <h2>${btn('financeCash',mark31('safe5')+'保管箱'+I('chevron-right'),'jump5')}
 <button data-act="maskHome" aria-pressed="${amountsHidden}" class="icon5" aria-label="${amountsHidden?'顯示':'隱藏'}金額">${mark31(amountsHidden?'closedEye':'eye')}</button></h2>
 ${btn('contents5:-1',`<strong>${homeMoney(total())}</strong><span>${counts5(q)}</span>`,'cashTotal total5')}
 ${boxes}</div>
 <div class="receivables dueGroup5">
 <h2>${btn('financeLoans',mark31('users-round')+'借出待收'+I('chevron-right'),'jump5')}${btn('lend','＋ 借出','link')}</h2>
 ${btn('financeLoans',`<strong>${homeMoney(sumDue)}</strong><span>${people.length} 人未清</span>`,'total5')}
 ${rows||btn('lend','目前沒有待收款項','line5 noDue5')}
 ${people.length>3?btn('financeLoans','查看全部 '+people.length+' 人','link'):''}
 ${btn('plans',mark31('repeat')+'<span>訂閱待收</span><b>'+homeMoney(subs)+'</b>'+I('chevron-right'),'line5 planRow5')}
 </div>
 </section>`
}
function contents5(index=-1,group=-1){
 if(!db||guestMode()||maskedDisplay()||!Number.isInteger(index)||index< -1||index>=db.boxes.length)return
 layer='contents5'
 const q=index<0?allUnits5():db.boxes[index].q
 const tab=(title,i)=>btn('contents5:'+i+','+(group+1),title,i===index?'primary':'secondary')
 const groupNames=['全部面額','紙幣','硬幣','毫子']
 const parts=groupNames.map((title,i)=>`<button data-act="group5:${index},${i-1}" aria-pressed="${i===group+1}">${title}</button>`)
 const counts=split5(q)
 const visible=q.map((v,i)=>group!==-1&&groupOf(i)!==group?'':`<div class="piece5"><i>${currencyIcon(i)}</i><span>${labelOf(i)}</span><b>${v} ${i<6?'張':'枚'}</b><span>${money(v*hkd[i])}</span></div>`).join('')
 const totalShown=group<0?sum(q):q.reduce((n,v,i)=>n+(groupOf(i)===group?v*hkd[i]:0),0)
 const controls=index<0?btn('financeCash','現金管理','primary'):btn('boxView:'+index,'管理此箱','secondary')+btn('count5:'+index,'點算此箱','primary')
 sheet('現金面額',`<div class="picks pick5">${tab('全部保管箱',-1)}${db.boxes.map((b,i)=>tab(name(i),i)).join('')}</div>
 <div class="count5"><b>${money(totalShown)}</b><small>${group<0?`紙幣 ${counts[0]} 張 · 硬幣 ${counts[1]} 枚 · 毫子 ${counts[2]} 枚`:units[group]+' '+counts[group]+(group?' 枚':' 張')}</small></div>
 <div class="scopeFilters group5">${parts.join('')}</div><div class="pieceList5">${visible}</div>`,controls)
 const selected=dlg.querySelector('.pick5 .primary')
 if(selected)selected.parentNode.scrollLeft=selected.offsetLeft-selected.parentNode.offsetLeft
}
function tile5(id,label){
 const [title,key,cmd]=shortcuts[id]
 return `<button data-act="${cmd}" data-sid="${id}" aria-label="${esc(label||title)}" style="--hue:var(--${shortcutTone(id)})"><i>${mark31(id===5?'sun':key)}</i>${pref().iconsOnly?'':'<span>'+esc(label||title)+'</span>'}</button>`
}
function short5(){
 const quick=Array.from(new Set(tileOrder('quick'))).filter(i=>shortcuts[i]).slice(0,4)
 return `<section class="homeActions"><h2>常用捷徑${btn('open:layout',mark31('edit')+'編輯','link')}</h2>
 ${quick.length?`<div style="--count:${quick.length}">${quick.map(i=>tile5(i,({7:'記借款',8:'寫備忘'})[i])).join('')}</div>`:btn('open:layout','選擇首頁捷徑','toolRow')}</section>`
}
function recent5(){
 const ids=tileOrder('recent').filter(i=>shortcuts[i]).slice(0,4)
 const top=new Set(tileOrder('quick').slice(0,4))
 const score=Array.isArray(pref().frequency5)?pref().frequency5:[]
 const ranked=shortcuts.map((_,i)=>i).filter(id=>!top.has(id)&&!ids.includes(id))
 const hour=new Date(now()+28800000).getUTCHours()
 const hints=[...(modules.memos.items.some(x=>x.pinned&&!x.done)?[2]:[]),...(outstanding()?[1]:[]),...(hour<12?[5]:[15]),3,0,2,5,15,19,13]
 const weight=id=>Math.min(25,Number(score[id])||0)*3+(hints.includes(id)?12-hints.indexOf(id):0)
 ranked.sort((a,b)=>weight(b)-weight(a))
 const items=[...new Set(ids.concat(ranked))].slice(0,4)
 return `<section class="suggested5"><h2>${ids.length?'最近使用':'建議功能'}${btn('open:library','功能庫'+I('chevron-right'),'link')}</h2><div style="--count:4">${items.map(i=>tile5(i)).join('')}</div></section>`
}
function pins5(){
 const rows=modules.memos.items.map((x,i)=>({x,i})).filter(({x})=>!x.done&&(x.pinned||x.important)).sort((a,b)=>Number(!!b.x.pinned)-Number(!!a.x.pinned))
 return `<section class="pins5"><h2>置頂備忘${btn('page:3','全部備忘'+I('chevron-right'),'link')}</h2>${rows.slice(0,3).map(({x,i})=>btn('note:'+i,mark31(x.pinned?'pin':'star')+'<span>'+esc(x.text)+'</span>'+I('chevron-right'),'line5')).join('')||btn('note',mark31('note5')+'寫下備忘或待辦','write5')}</section>`
}
glyph31.note5=glyph31.edit
function home5(){
 const fees=L().plans.map((p,i)=>({p,i,due:Math.max(0,cumulativeDue(p))}))
 const today=todaySection(fees),recent=activities(3,true).html
 const welcome=!today&&!recent&&!total()&&!L().plans.length?`<section class="welcome"><h2>開始第一筆記錄</h2>${btn('firstRecord',I('plus')+'快速新增','primary')}</section>`:''
 const content={short:short5(),funds:financial5(fees),pins:pins5(),recent:recent5(),due:today||welcome,
 activity:recent?`<section class="timeline5"><h2>近期活動${btn('open:activity','全部'+I('chevron-right'),'link')}</h2>${recent}</section>`:''}
 return `<div class="dashboard desktop5">${lobby5()}${blocks5().map(x=>content[x]).join('')}</div>`
}
function arrange5(){
 const group=(mode,arr,title,labels)=>`<h2>${title}</h2><section class="panel">${arr.map((key,i)=>`<div class="flex sort5"><span>${labels[key]}</span>
  <div>${[-1,1].map(n=>`<button aria-label="${labels[key]}${n===1?'下移':'上移'}" data-act="arrange5:${mode},${i},${n}" ${i+n<0||i+n>=arr.length?'disabled':''}>${mark31('down5')}</button>`).join('')}</div></div>`).join('')}</section>`
 return `<div class="setting5"><label>首頁稱呼<input id="nickname5" maxlength="18" autocomplete="off" value="${esc(pref().nickname5||'')}" placeholder="留空只顯示問候語"></label>${btn('name5','儲存','primary')}</div>
 ${group('homeBlocks',blocks5(),'桌面排列',blockLabels5)}
 ${group('dockOrder',tabs5(),'浮動 Dock · 中央保留新增',dockLabels5)}
 <small>橫向大螢幕使用側欄。長按首頁捷徑可以置頂、替換或調整位置。</small>`
}
function orderChange5(str){
 const [key,index,offset]=str.split(','),from=Number(index),to=from+Number(offset)
 if(!['homeBlocks','dockOrder'].includes(key))return
 const arr=key==='homeBlocks'?blocks5():tabs5()
 if(arr[from]==null||arr[to]==null)return
 arr.splice(to,0,arr.splice(from,1)[0]);pref()[key]=arr
 syncPref();revealSelection($('.setting5')?.parentElement,Number(offset))
}
function shortHold5(b){
 if(!b.isConnected||!db||guestMode()||maskedDisplay()||dlg.open)return
 const id=Number(b.dataset.sid),item=shortcuts[id]
 if(!item)return
 pressed=true
 const inList=tileOrder('quick').slice(0,4).includes(id)
 layer='short5'
 sheet(esc(item[0]),btn('run5:'+id,mark31(item[1])+'開啟功能','line')+btn('pin5:'+id,mark31('pin')+(inList?'移到第一個':'加入首頁第一個捷徑'),'line')+btn('open:layout',mark31('edit')+'編輯桌面與 Dock','line'))
}
function appendUsage5(k){
 if(k<0||guestMode()||!db||maskedDisplay())return
 const current=tileOrder('recent')
 const score=Array.isArray(pref().frequency5)?pref().frequency5:[]
 const next=shortcuts.map((x,i)=>Math.min(255,Math.max(0,Number(score[i])||0)+Number(i===k)))
 if(next[k]>=255)next.forEach((v,i)=>next[i]=Math.round(v/2))
 pref().frequency5=next
 saveTileOrder('recent',[k,...current.filter(n=>n!==k)].slice(0,4))
 put('prefs')
}
function recentAction5(b){
 if(guestMode()||!db||maskedDisplay()||!b||b.disabled)return
 const code=b.dataset.act
 const k=shortcuts.findIndex(x=>x[2]===code)
 const known={'quickCash:0':6,'quickCash:1':9,financeCash:0,financeLoans:1}
 if(b.closest('.homeActions,.suggested5,.quickChoices,.toolsPage,.ops,.deskBar,nav,.desktop5,.financeSwitch'))appendUsage5(k<0?(known[code]??-1):k)
}
function personalAction5(a,arg,i){
 switch(a){
 case 'contents5':{
  if(amountsHidden&&!dlg.open&&!sub&&page===0){layer='hidden5';return sheet('已隱藏金額','<p>顯示面額前，請先取消首頁的金額遮罩。</p>',btn('finish','返回','primary'))}
  const [box,part]=arg.split(',');return contents5(+box,part===undefined?-1:+part-1)
 }
 case 'group5':{const [box,n]=arg.split(',');return contents5(+box,+n)}
 case 'count5':if(db.boxes[i]){handBox=i;stockBox=i;return act('op:2')}return
 case 'pin5':if(shortcuts[i]){saveTileOrder('quick',[i,...tileOrder('quick').filter(x=>x!==i)]);close();syncPref()}return
 case 'run5':if(shortcuts[i]){close();appendUsage5(i);return act(shortcuts[i][2])}return
 case 'arrange5':return orderChange5(arg)
 case 'name5':pref().nickname5=$('#nickname5').value.trim().replace(/[<>"']/g,'');syncPref();return
 case 'paper5':pref().paper5=i===1;return syncPref()
 case 'lock5':openPage('display');hidden=true;updatePrivacy();return render()
 case 'saveVersion5':return versions5.capture(true)
 case 'readVersion5':return versions5.read(i)
 case 'related5':return openRelation5(i)
 case 'findItem5':return inventoryView.find5($('#find')?.value||'')
 }
}
const localActions5=new Set(['contents5','group5','count5','pin5','run5','arrange5','name5','paper5','lock5','saveVersion5','readVersion5','related5','findItem5'])
document.addEventListener('contextmenu',e=>{
 const b=e.target.closest(':is(.homeActions,.suggested5) [data-sid]')
 if(b){e.preventDefault();stop();shortHold5(b)}
})
