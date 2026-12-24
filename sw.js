/* Azii Zoha offline cache: page network-first, offline-na cached page.
   API/AI calls cache illa. Update block aagadhu. */
var CACHE="zoha33-offline";
self.addEventListener("install",function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){
    return c.addAll(["/?v=zoha33","/manifest.webmanifest","/icon-192.png","/icon-512.png"]).catch(function(){});
  }).then(function(){ return self.skipWaiting(); }));
});
self.addEventListener("activate",function(e){
  e.waitUntil(caches.keys().then(function(keys){
    return Promise.all(keys.filter(function(k){return k!==CACHE;}).map(function(k){return caches.delete(k);}));
  }).then(function(){ return self.clients.claim(); }));
});
self.addEventListener("fetch",function(e){
  var url=new URL(e.request.url);
  if(e.request.method!=="GET" || url.pathname.indexOf("/api/")===0) return;
  if(e.request.mode==="navigate"){
    e.respondWith(fetch(e.request).then(function(r){
      var copy=r.clone();
      caches.open(CACHE).then(function(c){ c.put("/?v=zoha33",copy); });
      return r;
    }).catch(function(){ return caches.match("/?v=zoha33"); }));
    return;
  }
  if(url.origin===location.origin){
    e.respondWith(caches.match(e.request).then(function(hit){
      return hit || fetch(e.request).then(function(r){
        var copy=r.clone();
        caches.open(CACHE).then(function(c){ c.put(e.request,copy); });
        return r;
      });
    }));
  }
});
