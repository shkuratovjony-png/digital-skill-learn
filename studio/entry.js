'use strict';
(()=>{
 const el=id=>document.getElementById(id);
 const A=new TextEncoder(), D=new TextDecoder();
 const prefix='ii-studio-1.1/';
 async function read(name,key) {
   const r=await fetch('./'+name+'.bin',{credentials:'omit',referrerPolicy:'no-referrer'});
   if (!r.ok) throw Error('network');
   const b=new Uint8Array(await r.arrayBuffer());
   return crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12),additionalData:A.encode(prefix+name)},key,b.slice(12));
 }
 function lock(reason='') {
   el('busy').hidden=true;el('lock').hidden=false;
   el('entryError').textContent=reason;
 }
 async function start(raw) {
   const code=raw.trim().split('#').pop().replace(/^key=/,'').trim();
   if(!code) return lock();
   if(!/^[a-zA-Z0-9_-]{43}$/.test(code))return lock('Не хватает части ссылки. Скопируй её целиком, до последнего символа.');
   if(!window.crypto?.subtle)return lock('Открой полную ссылку через HTTPS в Chrome или Safari.');
   el('busy').hidden=false;el('lock').hidden=true;
   try{
     const bytes=Uint8Array.from(atob(code.replace(/-/g,'+').replace(/_/g,'/')+'='),c=>c.charCodeAt(0));
     const key=await crypto.subtle.importKey('raw',bytes,'AES-GCM',false,['decrypt']);
     const decoded=JSON.parse(D.decode(await read('studio',key)));
     const script=URL.createObjectURL(new Blob([decoded.js],{type:'text/javascript'}));
     const run=(await import(script)).default;
     URL.revokeObjectURL(script);
     history.replaceState(null,'','#'+code);
     const items={kit:['II-Montazher-Studio.zip','application/zip'],hooks:['300-hooks.pdf','application/pdf'],formula:['Formula-Reels.pdf','application/pdf']};
     const cache={};
     function file(which){
       if(!items[which])throw Error('file');
       return cache[which] ||= read(which,key).then(buff=>({
         url:URL.createObjectURL(new Blob([buff],{type:items[which][1]})),name:items[which][0]
       })).catch(err=>{delete cache[which];throw err});
     }
     el('app').innerHTML=decoded.html;
     run(file);
     el('gate').remove();
   }catch(error) {
     el('app').replaceChildren();
     lock(error.name==='OperationError'?'Ключ не подошёл. Скопируй исходную ссылку и попробуй ещё раз.':'Студия не загрузилась. Проверь интернет и открой ссылку ещё раз в обычном браузере.');
   }
 }
 el('unlock').onsubmit=e=>{e.preventDefault();start(el('pass').value)};
 window.addEventListener('hashchange',()=>location.reload());
 start(location.hash);
})();
