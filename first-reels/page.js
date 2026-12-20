'use strict';
// Set this to the HTTPS checkout link when sales open. Until then no payment data is collected.
const paymentUrl = '';
const el=id=>document.getElementById(id);
const player=el('player'), clip=el('clip'), soon=el('soon');
document.querySelectorAll('dialog').forEach(box=>{
  box.querySelector('.dismiss').addEventListener('click',()=>box.close());
  box.addEventListener('click',e=>{
    if(e.target!==box)return;
    const r=box.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)box.close();
  });
});
document.querySelectorAll('.watch').forEach(b=>b.onclick=()=>{
  player.showModal();
  if(clip.readyState>0)clip.currentTime=0;
  clip.play().catch(()=>{clip.controls=true});
});
player.addEventListener('close',()=>clip.pause());
document.addEventListener('visibilitychange',()=>{if(document.hidden)clip.pause()});
const wave=document.querySelector('.wave');
function drawWave(offset){
  wave.replaceChildren();
  for(let i=0;i<37;i++){
    const bar=document.createElement('i');
    bar.style.setProperty('--h',Math.round(13+76*Math.abs(Math.sin(.56*i+offset)*Math.cos(.27*i-offset)))+'%');
    wave.append(bar);
  }
}
drawWave(0);
if(paymentUrl.startsWith('https://')){
  el('checkout').removeAttribute('aria-haspopup');
  el('status').textContent='Кнопка откроет страницу оплаты.';
  el('checkout').textContent='Перейти к оплате';
}
el('checkout').onclick=()=>paymentUrl.startsWith('https://')?location.assign(paymentUrl):soon.showModal();
