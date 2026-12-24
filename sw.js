/* Pluie de touches : garde une copie du jeu pour l'ouvrir sans internet.
   Page : internet d'abord (les mises à jour arrivent), la copie si pas de réseau ou trop lent (4 s).
   Icône, polices, bibliothèques : la copie d'abord, rafraîchie en fond. */
const CACHE='pluie-v1',PAGE='./';
const LIBS=['https://cdn.jsdelivr.net/npm/mqtt@5.10.1/dist/mqtt.min.js','https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js'];
const HOTES=['cdn.jsdelivr.net','fonts.googleapis.com','fonts.gstatic.com'];
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const c=await caches.open(CACHE);await c.addAll([PAGE,'./icon.png']);
  await Promise.all(LIBS.map(u=>fetch(u).then(r=>r.ok&&c.put(u,r)).catch(()=>{})));
  await self.skipWaiting();
})()));
// Les autres jeux partagent la même adresse : on ne touche qu'aux copies de Pluie de touches.
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k.startsWith('pluie-')&&k!==CACHE)await caches.delete(k);
  await self.clients.claim();
})()));
async function page(req){
  const c=await caches.open(CACHE);
  const net=fetch(req).then(r=>{if(r.ok)c.put(PAGE,r.clone());return r});
  try{const r=await Promise.race([net,new Promise(f=>setTimeout(f,4000,null))]);if(r)return r}catch(e){}
  return await c.match(PAGE)||net;
}
async function copie(req){
  const c=await caches.open(CACHE),s=await c.match(req);
  const net=fetch(req).then(r=>{if(r.ok||r.type==='opaque')c.put(req,r.clone());return r}).catch(()=>s);
  return s||net;
}
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.searchParams.has('check'))return;
  if(e.request.mode==='navigate')e.respondWith(page(e.request));
  else if(u.origin===location.origin||HOTES.includes(u.hostname))e.respondWith(copie(e.request));
});
