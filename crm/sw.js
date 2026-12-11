// Service worker for the workshop CRM: installable app, offline shell, and push notifications.
const CACHE='crm-v3';
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(['./','./manifest.webmanifest','./icon-192.png','./icon-512.png'])).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  if(e.request.mode!=='navigate')return;
  e.respondWith(fetch(e.request.url,{cache:'no-store',credentials:'same-origin'}).then(r=>{const copy=r.clone();caches.open(CACHE).then(c=>c.put('./',copy));return r}).catch(()=>caches.match('./')));
});
// Push from Firebase Cloud Messaging (data message): {data:{title,body,url,tag,yes,yesTitle}}
self.addEventListener('push',e=>{
  let p={};try{p=e.data?e.data.json():{}}catch{}
  const d=p.data||p.notification||p||{};
  const opts={body:d.body||'',icon:'icon-192.png',badge:'icon-192.png',tag:d.tag||undefined,renotify:!!d.tag,data:{url:d.url||'./#moi',yes:d.yes||''}};
  if(d.yes)opts.actions=[{action:'yes',title:d.yesTitle||'Так'},{action:'open',title:'Відкрити'}];
  e.waitUntil(self.registration.showNotification(d.title||'Заявки майстерні',opts));
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  const d=e.notification.data||{};
  let url=d.url||'./#moi';
  if(e.action==='yes'&&d.yes)url='./?yes='+encodeURIComponent(d.yes)+'#moi';
  const abs=new URL(url,self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{
    for(const c of cs){if(c.url.startsWith(self.registration.scope)){return c.navigate(abs).then(w=>(w||c).focus()).catch(()=>c.focus())}}
    return self.clients.openWindow(abs);
  }));
});
