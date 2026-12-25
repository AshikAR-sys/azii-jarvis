/* zoha101 kill-switch: remove old cached Zoha, then unregister */
self.addEventListener("install",function(e){self.skipWaiting()});
self.addEventListener("activate",function(e){e.waitUntil((async function(){
 try{var ks=await caches.keys();await Promise.all(ks.map(function(k){return caches.delete(k)}))}catch(_){}
 try{await self.registration.unregister()}catch(_){}
 try{var cs=await self.clients.matchAll({type:"window"});cs.forEach(function(c){var u=new URL(c.url);if(u.searchParams.get("v")!=="zoha101"){u.searchParams.set("v","zoha101");u.searchParams.set("fresh",Date.now());c.navigate(u.toString())}})}catch(_){}
})())});
self.addEventListener("fetch",function(e){e.respondWith(fetch(e.request,{cache:"no-store"}))});
