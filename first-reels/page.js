'use strict';
// Set this to the HTTPS checkout link when sales open. Until then no payment data is collected.
const paymentUrl = '';
const el=id=>document.getElementById(id);
const player=el('player'), clip=el('clip'), soon=el('soon'), promptBox=el('prompt');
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
const samples={
  tired:['«Сегодня у меня сил только на одно голосовое. Давай покажу, как я из него сделаю целый ролик».','Я бы снял, как закрываю ноутбук, откидываюсь на спинку стула и тянусь за телефоном.'],
  mad:['«Меня бесит совет “просто начни снимать”. Я уже начал. У меня в галерее двенадцать дублей слова “привет”».','Я бы склеил три неудачных начала и показал, как вместо очередного дубля включаю диктофон.'],
  glad:['«У меня получилось! То, что я полчаса пытался сказать в камеру, я только что объяснил другу за двадцать секунд».','Я бы начал со своей улыбки, затем показал длину голосового и первый кадр готового ролика.']
};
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
const buttons=document.querySelectorAll('[data-tone]');
buttons.forEach((b,i)=>b.onclick=()=>{
  buttons.forEach(other=>other.setAttribute('aria-pressed',String(other===b)));
  const [sentence,scene]=samples[b.dataset.tone];
  el('line').textContent=sentence;el('shot').textContent=scene;drawWave(i);
});
el('promptOpen').onclick=()=>promptBox.showModal();
el('sampleLink').onclick=()=>{soon.close();promptBox.showModal()};
if(paymentUrl.startsWith('https://')){
  el('checkout').removeAttribute('aria-haspopup');
  el('status').textContent='Кнопка откроет страницу оплаты.';
  el('checkout').textContent='Перейти к оплате';
}
el('checkout').onclick=()=>paymentUrl.startsWith('https://')?location.assign(paymentUrl):soon.showModal();
const copy=el('copy'), feedback=copy.querySelector('span');
copy.onclick=async()=>{
  let copied=false;
  try {await navigator.clipboard.writeText(el('promptText').innerText);copied=true}
  catch {
    const range=document.createRange(),selection=getSelection();
    range.selectNodeContents(el('promptText'));selection.removeAllRanges();selection.addRange(range);
    try {copied=document.execCommand('copy')} catch {}
    if(copied)selection.removeAllRanges();
  }
  feedback.textContent=copied?'Промпт скопирован':'Текст выделен. Выбери «Копировать»';
  setTimeout(()=>feedback.textContent='Скопировать промпт',3000);
};
