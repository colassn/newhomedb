const prefix='newhomedb-'+new URL(self.registration.scope).pathname+'-';const version=prefix+'v7'
const assets=['./','./cash.css?v=6','./cash.js?v=6','./cloud.js?v=6','./config.js','./outbox.js','./icons.js','./currency.js','./app.webmanifest','./icon-192.png','./icon-512.png']
const urls=assets.map(x=>new URL(x,self.registration.scope).href)
self.addEventListener('install',e=>e.waitUntil(caches.open(version).then(c=>c.addAll(urls))))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix+'v')&&k!==version).map(k=>caches.delete(k))))))
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!urls.includes(e.request.url))return
 e.respondWith(fetch(e.request).catch(()=>caches.open(version).then(c=>c.match(e.request))))
})
const marker=new URL('device-allowed',self.registration.scope).href
const consent=()=>caches.open(prefix+'consent')
self.addEventListener('message',e=>{
 if(!e.source?.url?.startsWith(self.registration.scope))return
 if(['allow','mute'].includes(e.data?.action))e.waitUntil(consent().then(c=>e.data.action==='allow'?c.put(marker,new Response('yes')):c.delete(marker)))
})
self.addEventListener('push',event=>{
 let message
 try{message=event.data?.json()}catch{return}
 if(message?.data?.kind!=='subscription')return
 event.waitUntil(consent().then(c=>c.match(marker)).then(ok=>ok&&self.registration.showNotification('有訂閱款項待核對',{tag:'pos-subscription',icon:'./icon-192.png'})))
})
self.addEventListener('notificationclick',event=>{
 event.notification.close()
 event.waitUntil(clients.matchAll({type:'window'}).then(all=>all.find(c=>c.url.startsWith(self.registration.scope))?.focus()||clients.openWindow(self.registration.scope)))
})
