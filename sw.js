self.addEventListener('install',()=>self.skipWaiting())
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()))
self.addEventListener('fetch',event=>{
  const req=event.request
  const url=new URL(req.url)
  if(req.method!=='GET'||url.origin!==self.location.origin||/^\/(api|cdn-cgi)\//.test(url.pathname))return
  event.respondWith((async()=>{
    try{return await fetch(req)}
    catch{
      url.pathname=url.pathname.replace(/\/index\.html$/,'/')
      const hit=await caches.match(url.href,{cacheName:'yos-private-v1'})
      if(hit)return hit
      if(req.mode==='navigate')return new Response('<meta charset="utf-8"><meta name="viewport" content="width=device-width"><p>Bu konu cihazda kayıtlı değil. Bağlantıyı kontrol edin.</p><a href="'+self.registration.scope+'">Derslere dön</a>',{headers:{'Content-Type':'text/html;charset=utf-8'},status:503})
      return Response.error()
    }
  })())
})

