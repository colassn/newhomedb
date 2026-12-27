// Display only the summary on the landscape clock. The detail views retain
// their regular permission checks and the active trail back to the clock.
function displayHeader(backIcon){
 const tool=(cmd,title,key)=>`<button data-act="${cmd}" title="${title}" aria-label="${title}">${mark31(key)}</button>`
 return `<header class="hubHeader">
  <button aria-label="退出展示" data-act="exit">${backIcon}退出</button>
  <h1>展示模式</h1><small id="wakeMsg" role="status">${wakeLabel()}</small>
  <div>${tool('mask',hidden?'顯示資料':'隱藏資料',hidden?'closedEye':'eye')}
  ${tool('full','切換全螢幕','expandView')}
  ${hidden?'':tool('settings','設定','settings-2')}</div></header>`
}
glyph31.expandView='M9 4H4v5m11-5h5v5M9 20H4v-5m11 5h5v-5'
glyph31.stopwatch='M20 14a8 8 0 1 1-16 0 8 8 0 1 1 16 0M9 2h6m-3 0v3m6 3 2-2m-8 8 3-4'
function clockDial(instant){
 const t=new Date(instant+28800000)
 const hand=(key,height,angle)=>`<path id="${key}" d="M50 50v-${height}" transform="rotate(${angle} 50 50)"/>`
 const marks=Array.from({length:12},(_,i)=>`<path d="M50 7V12" transform="rotate(${i*30} 50 50)"/>`).join('')
 return `<svg class="dial" aria-hidden="true" viewBox="0 0 100 100"><circle cx="50" cy="50" r="48"/>${marks}
 ${hand('hourHand',22,t.getUTCHours()*30+t.getUTCMinutes()/2)}
 ${hand('minuteHand',31,t.getUTCMinutes()*6+t.getUTCSeconds()/10)}
 ${hand('secondHand',38,t.getUTCSeconds()*6)}
 <circle cx="50" cy="50" r="2" fill="currentColor"/></svg>`
}
function updateDial(current){
 const typed=time(current).slice(11)
 const seconds=new Date(current).getUTCSeconds()
 const digits=$('#clockHM')
 if(!digits)return
 if(digits.textContent!==typed){
  digits.textContent=typed
  $('#hourHand').setAttribute('transform','rotate('+(+typed.slice(0,2)*30+Number(typed.slice(3))/2)+' 50 50)')
 }
 $('#clockSS').textContent=String(seconds).padStart(2,'0')
 $('#minuteHand').setAttribute('transform','rotate('+(Number(typed.slice(3))*6+seconds/10)+' 50 50)')
 $('#secondHand').setAttribute('transform','rotate('+seconds*6+' 50 50)')
}
function stopPanel(){
 return `<div class="watchPanel"><div class="flex"><h2>秒錶</h2>${btn('watchToggle','返回時鐘','link')}</div>
  <strong id="watch">${watch()}</strong>
  <div class="watchControls">${btn('reset','重設','secondary')}${btn('watch',running?'暫停':'開始','primary')}${btn('lap','分段','secondary')}</div>
  <div class="lapList">${laps.map((x,i)=>line('第 '+(i+1)+' 段',x)).reverse().join('')}</div></div>`
}
function timePanel(){
 const instant=now(),t=new Date(instant+28800000)
 const dateLabel=`${t.getUTCMonth()+1} 月 ${t.getUTCDate()} 日　星期${'日一二三四五六'[t.getUTCDay()]}`
 if(!hidden&&showWatch31)return stopPanel()
 const clock=`<div class="clockTop"><span>香港 · ${dateLabel}</span>${hidden?'':btn('watchToggle',mark31('stopwatch')+(running?'計時中':'秒錶'),'clockWatch')}</div>
 <div class="dialRow"><div class="clock" aria-label="香港時間"><span id="clockHM">${time(instant).slice(11)}</span><span id="clockSS">${String(t.getUTCSeconds()).padStart(2,'0')}</span></div>${clockDial(instant)}</div>`
 return `<div class="skyScene">${skyline32()}${clock}
 <button class="skyReading" data-act="${hidden?'refresh':'open:weather'}" aria-label="${hidden?'更新觀測資料':'香港天氣與警告'}">
 <span class="weather">${weatherText}</span><span class="alertWeather">${warningBrief()}</span></button></div>`
}
function displayPage(){
 if(sub==='weather')return '<div class="hero weather">'+weatherText+'</div><section id="weatherDetail">'+weatherDetail+'</section><section id="weatherWarnings">'+warningDetail()+'</section>'+(net?.lab?'':btn('refresh','更新觀測資料','primary'))
 const timePanelView=timePanel()
 if(hidden)return `<div class="standby hub masked">${timePanelView}
 <div class="maskPanel">${mark31('shield')}<h2>已隱藏私人資料</h2>
 <p role="status" id="maskMsg">${localStorage.getItem(credentialKey)?'顯示資料或退出前，請先驗證裝置。':''}</p>
 ${btn('mask','顯示資料','primary')}</div></div>`
 const [income,expense]=dailyCash()
 const loans=listPeople()
 const amount=loans.reduce((s,p)=>s+p[2],0)
 const fee=L().plans.reduce((s,p)=>s+cumulativeDue(p),0)
 const tasks=modules.memos.items.map((m,i)=>({m,i})).filter(({m})=>!m.done)
 tasks.sort((a,b)=>Number(!!b.m.pinned)-Number(!!a.m.pinned)||Number(!!a.m.general)-Number(!!b.m.general)||b.m.at-a.m.at)
 const notes=tasks.slice(0,4).map(({m,i})=>btn('note:'+i,mark31(m.pinned?'pin':m.general?'notebook-pen':'task')+'<span>'+esc(m.text)+'</span>'+I('chevron-right'),'deskMemo')).join('')
 const metric=(cmd,label,value)=>btn(cmd,'<span>'+label+I('chevron-right')+'</span><b>'+money(value)+'</b>','deskMetric')
 const subLabel=pref().remind===false?'訂閱管理':'訂閱待收'
 const action=(cmd,icon,text)=>btn(cmd,mark31(icon)+text,'deskAction')
 return `<div class="standby hub">${timePanelView}
 <div class="dayBoard">
 <div class="deskStats">
  <button class="deskCash" data-act="hubBoxes"><span>全部現金${I('chevron-right')}</span><strong>${money(total())}</strong>
  <small>今日收入 ${money(income)}　支出 ${money(expense)}</small></button>
  <div>${metric('hubLoans','借出待收 · '+loans.length+' 人',amount)}${metric('plans',subLabel,fee)}</div>
 </div>
 <section class="deskList">
  <h2>備忘與待辦 · ${tasks.length}${btn('allnotes','全部備忘'+I('chevron-right'),'link')}</h2>
  ${notes||btn('note',I('plus')+'寫下今天的第一件事','deskMemo')}
 </section>
 <div class="deskBar">
  ${action('quickCash:1','arrow-up-right','支出')}${action('note','notebook-pen','備忘')}${action('receive','coins','收款')}
  ${action('quick','plus','新增')}
 </div>
 <div class="deskBottom"><small data-status>${esc(syncLabel())}</small>${btn('open:library','功能庫'+I('chevron-right'),'link')}</div>
 </div></div>`
}
function hubLoans(){
 const rows=loanPositions().filter(x=>x.due>0).sort((a,b)=>b.due-a.due).map(borrower).join('')
 layer='hubLoans'
 sheet('借出待收',rows||'<p class="emptyLabel">已全部收回</p>',btn('lend','借出','secondary')+btn('page:2','借還款','primary'))
}
