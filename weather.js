// Only HKO observations, no inferred weather. Cache is separate from all user records.
const hkoURL='https://data.weather.gov.hk/weatherAPI/opendata/weather.php?dataType=rhrread&lang=tc'
const weatherIcons=new Set([50,51,52,53,54,60,61,62,63,64,65,70,71,72,73,74,75,76,77,80,81,82,83,84,85,90,91,92,93])
const weatherKey='personalos:hko:observation:v1'
let weatherText='香港天文台資料暫缺',weatherDetail='',weatherLoading=false,observed
function observation(data){
 const site=reading=>reading?.data?.find(x=>x.place==='香港天文台')
 const station=site(data.temperature),humidity=site(data.humidity)
 const at=Date.parse(data.temperature?.recordTime)
 if(!Number.isFinite(station?.value)||station.unit!=='C'||!Number.isFinite(at)||at>now()+600000)throw Error('HKO')
 return {at,value:station.value,code:weatherIcons.has(data.icon?.[0])?data.icon[0]:null,
  humidity:humidity?.unit==='percent'&&Number.isFinite(humidity.value)?humidity.value:null,
  humidityAt:Date.parse(data.humidity?.recordTime)||null}
}
function paintWeather(o,cached=false){
 const valid=o&&Number.isFinite(o.at)&&Number.isFinite(o.value)&&o.at<=now()+600000&&now()-o.at<day
 if(valid){
  const label=cached||now()-o.at>90*60000?'快取 · ':''
  const icon=weatherIcons.has(o.code)?'<img width="38" height="38" alt="香港天文台天氣圖示" src="weather-'+o.code+'.png">':''
  weatherText=icon+'<b>'+o.value+'°C</b><small>'+label+'香港天文台 '+time(o.at)+'</small>'
  weatherDetail='<h2>香港天文台</h2>'+line('氣溫',o.value+'°C')+line('觀測時間',time(o.at))+(Number.isFinite(o.humidity)&&Number.isFinite(o.humidityAt)?line('相對濕度<small>'+time(o.humidityAt)+'</small>',o.humidity+'%'):'')+(label?'<p class="info">顯示上次取得的觀測，請留意時間。</p>':'')
 }else{
  weatherText='香港天文台資料暫缺'
  weatherDetail='<p class="info">未能取得有效觀測，連線後可再次更新。</p>'
 }
 for(const el of document.querySelectorAll('.weather'))el.innerHTML=weatherText
 const detail=$('#weatherDetail');if(detail)detail.innerHTML=weatherDetail
}
async function weather(){
 if(net?.lab){weatherText='同步測試不連接天文台';return}
 if(weatherLoading||document.hidden)return
 weatherLoading=true
 const refresh=$('[data-act=refresh]:not(.line)')
 if(refresh){refresh.disabled=true;refresh.textContent='正在取得觀測…'}
 const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),8500)
 try{
  const r=await fetch(hkoURL,{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:abort.signal})
  if(!r.ok)throw Error('HKO')
  const latest=observation(await r.json())
  if(observed&&latest.at<observed.at)throw Error('stale')
  observed=latest
  try{localStorage.setItem(weatherKey,JSON.stringify(observed))}catch{}
  paintWeather(observed)
 }catch{
  if(!observed)try{observed=JSON.parse(localStorage.getItem(weatherKey))}catch{}
  paintWeather(observed,true)
 }finally{
  clearTimeout(timer);weatherLoading=false
  if(refresh){refresh.disabled=false;refresh.textContent='更新觀測資料'}
 }
}
window.addEventListener('online',()=>{if(db&&!guestMode())weather()})
