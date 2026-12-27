const prefix='white-web-'+self.registration.scope
const version=prefix+'v9f332206e0'
const weatherIcons=[50,51,52,53,54,60,61,62,63,64,65,70,71,72,73,74,75,76,77,80,81,82,83,84,85,90,91,92,93].map(n=>new URL('weather-'+n+'.png',self.registration.scope).href)
const urls=['./','./index.html','./cash.css','./white.css','./white.js','./dashboard.css','./studio.css','./dashboard.js','./standby.js','./personal.js','./organize.js','./personal.css','./network.js','./memo-model.js','./ledger-model.js','./weather.js','./display-device.js','./sync-ui.js','./upgrade.js','./qr-local.js','./inventory.js','./cash.js','./cash-insights.js','./form-drafts.js','./loan-insights.js','./field-pad.js','./friends.js','./currency.js','./icons.js','./app.webmanifest','./icon-192.png','./icon-512.png'].map(f=>new URL(f,self.registration.scope).href)
self.addEventListener('install',e=>e.waitUntil(caches.open(version).then(c=>c.addAll(urls.map(url=>new Request(url,{cache:'reload'}))))))
// A second app installed below this scope may share the origin. Its version
// follows its own path and must survive activation of the parent worker.
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 const old=(await caches.keys()).filter(k=>k.startsWith(prefix)&&/^v[a-f0-9]+$/.test(k.slice(prefix.length))&&k!==version)
 await Promise.all(old.map(k=>caches.delete(k)))
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 if(weatherIcons.includes(e.request.url)&&e.request.method==='GET'){
  e.respondWith((async()=>{
   const cache=await caches.open(version)
   const hit=await cache.match(e.request)
   if(hit)return hit
   const result=await fetch(e.request)
   if(result.ok&&result.headers.get('Content-Type')?.startsWith('image/png'))await cache.put(e.request,result.clone())
   return result
  })())
  return
 }
 // Keep HTML and scripts from the same installation until the last old tab
 // closes. Matching by name avoids recreating a retired cache during handover.
 if(urls.includes(e.request.url)&&e.request.method==='GET'){
  e.respondWith(caches.match(e.request,{cacheName:version}).then(hit=>hit||fetch(e.request)))
 }
})

// Only a boolean per app scope is stored. Never cache tokens, accounts or messages.
async function notificationPermission(scope,value){
 const db=await new Promise((ok,no)=>{
  const req=indexedDB.open('personalos-notification-opt-in',1)
  req.onupgradeneeded=()=>req.result.createObjectStore('preference')
  req.onsuccess=()=>ok(req.result);req.onerror=()=>no(req.error)
 })
 try{
  return await new Promise((ok,no)=>{
   const tx=db.transaction('preference',value===undefined?'readonly':'readwrite')
   const store=tx.objectStore('preference')
   const req=value===undefined?store.get(scope):store.put(value===true,scope)
   tx.oncomplete=()=>ok(req.result===true);tx.onabort=()=>no(tx.error)
  })
 }finally{db.close()}
}
self.addEventListener('message',event=>{
 if(!event.source?.url?.startsWith(self.registration.scope))return
 // Only the owner flow may opt in after successful device registration.
 if(event.data?.action==='mute')event.waitUntil(notificationPermission(self.registration.scope,false))
})
self.addEventListener('push',event=>{
 let message
 try{message=event.data?.json()}catch{return}
 if(message?.data?.kind!=='subscription')return
 event.waitUntil((async()=>{
  if(!await notificationPermission(self.registration.scope).catch(()=>false))return
  const title='有訂閱款項待核對'
  const windows=await clients.matchAll({type:'window'})
  const active=windows.find(c=>c.url.startsWith(self.registration.scope)&&c.focused&&c.visibilityState==='visible')
  if(active){active.postMessage({kind:'subscription'});return}
  await self.registration.showNotification(title,{tag:'pos-subscription',icon:new URL('icon-192.png',self.registration.scope).href})
 })())
})
self.addEventListener('notificationclick',event=>{
 event.notification.close()
 event.waitUntil(clients.matchAll({type:'window'}).then(all=>all.find(c=>c.url.startsWith(self.registration.scope))?.focus()||clients.openWindow(self.registration.scope)))
})
