// Raise the number after changing any file in SHELL.
const SHELL='shell-v2',AUDIO='audio-v1';
const FILES=['./','manifest.webmanifest','gaegu.ttf','hand.ttf','icon-180.png','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(SHELL).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('shell-')&&n!==SHELL).map(n=>caches.delete(n)))).then(()=>clients.claim())));
// Safari asks for audio in byte ranges, so answer those from the saved file.
const range=async(req,res)=>{
  const m=/^bytes=(\d*)-(\d*)$/.exec(req.headers.get('range')||'');if(!m||(!m[1]&&!m[2]))return res;
  const b=await res.arrayBuffer(),n=b.byteLength;
  const a=m[1]?+m[1]:Math.max(0,n-m[2]),z=m[1]&&m[2]?Math.min(+m[2],n-1):n-1;
  if(a>z)return new Response(null,{status:416,headers:{'Content-Range':`bytes */${n}`}});
  return new Response(b.slice(a,z+1),{status:206,headers:{'Content-Type':'audio/mpeg','Accept-Ranges':'bytes','Content-Length':z-a+1,'Content-Range':`bytes ${a}-${z}/${n}`}});
};
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin)return;
  if(r.mode==='navigate')e.respondWith(fetch(r).then(x=>{if(x.ok){const y=x.clone();e.waitUntil(caches.open(SHELL).then(c=>c.put('./',y)))}return x}).catch(()=>caches.match('./')));
  else if(u.pathname.endsWith('.mp3'))e.respondWith(caches.open(AUDIO).then(c=>c.match(u.href)).then(x=>x?range(r,x):fetch(r)));
  else e.respondWith(caches.match(r).then(x=>x||fetch(r)));
});
