// Separate from the parent site's service worker. Only cache this release's public app shell.
const root=self.registration.scope
const prefix='zero-world:'+new URL(root).pathname+':shell:'
const version=prefix+'1.0.0-r3'
const resources=['./','index.html','mark.svg','manifest.webmanifest','style.css','worlds.css','architecture.css',
 'cards.css','evolution.js','examples.js','transfer.js','voice.js','exchange.js','return.js',
 'app.js','core.js','icons.js','landscape.js','settings.js','practice.js','journal.js','guide.js','worlds.js','architecture.js']
const urls=resources.map(path=>new URL(path,root).href)
self.addEventListener('install',event=>{
 event.waitUntil(caches.open(version).then(cache=>cache.addAll(urls.map(url=>new Request(url,{cache:'reload'})))))
})
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==version)await caches.delete(key)
  await self.clients.claim()
 })())
})
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET')return
 const url=new URL(event.request.url)
 url.search='';url.hash=''
 if(!urls.includes(url.href))return
 event.respondWith((async()=>{
  const hit=await (await caches.open(version)).match(url.href)
  return hit||fetch(event.request)
 })())
})
