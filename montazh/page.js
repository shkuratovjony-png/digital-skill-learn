'use strict';
const screenClip = document.querySelector('.watch video');
const buttons = document.querySelector('.tools');
const control = document.querySelector('#start-stop');
const audioControl = document.querySelector('#sound');
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
let visitorPaused = false;
let visible = false;
function showState(){
  control.setAttribute('aria-label',screenClip.paused?'Воспроизвести':'Пауза');
  control.querySelector('use').setAttribute('href',screenClip.paused?'#play':'#pause');
  audioControl.querySelector('use').setAttribute('href',screenClip.muted?'#mute':'#speaker');
  const label = screenClip.muted?'Включить звук':'Выключить звук';
  audioControl.setAttribute('aria-label',label);
  audioControl.querySelector('span').textContent=label;
}
function play(){
  screenClip.play().catch(e=>{
    if(e.name === 'NotAllowedError') showState();
    else if(e.name !== 'AbortError'){ buttons.hidden = true; screenClip.controls=true; }
  });
}
function toggle(){
  visitorPaused = !screenClip.paused;
  if(visitorPaused) screenClip.pause();
  else play();
}
function update(){
  if(!visible || document.hidden){
    screenClip.pause();
    screenClip.muted=true;
  } else if(!visitorPaused && !reduced.matches && screenClip.muted) play();
}
control.addEventListener('click',toggle);
screenClip.addEventListener('click',()=>{ if(!screenClip.controls) toggle(); });
audioControl.addEventListener('click',()=>{
  screenClip.muted=!screenClip.muted;
  if(!screenClip.muted){
    visitorPaused=false;
    screenClip.currentTime=0;
    play();
  }
  showState();
});
for(const event of ['play','pause','volumechange'])screenClip.addEventListener(event,showState);
screenClip.addEventListener('timeupdate',()=> {
  if(screenClip.duration) document.querySelector('.watch').style.setProperty('--pos',screenClip.currentTime/screenClip.duration*100+'%');
});
screenClip.controls = false;
buttons.hidden = false;
showState();
if('IntersectionObserver' in window){
  const observer = new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting && entry.intersectionRatio>=0.3;
    update();
  },{threshold:[0,0.3]});
  observer.observe(screenClip);
  document.addEventListener('visibilitychange',update);
}

const divider = document.querySelector('#mix');
const comparison = divider.closest('.split');
function positionComparison() {
  const pos=divider.valueAsNumber;
  comparison.style.setProperty('--divide',pos+'%');
  comparison.querySelector('.before').style.opacity=pos<23?0:1;
  comparison.querySelector('.after').style.opacity=pos>73?0:1;
  divider.setAttribute('aria-valuetext','Исходный кадр '+pos+'%, с монтажом '+(100-pos)+'%');
}
divider.addEventListener('input',positionComparison);
divider.addEventListener('change',positionComparison);
positionComparison();

const films = {
  edit: ['Переход через экран','04 с','film/take.webp','Смена ракурса, субтитры в такт речи и переход через экран ноутбука к двери'],
  room: ['Свет, дым и декор по щелчку','09 с','film/studio.webp','На стене появляется полка, щелчки меняют освещение и добавляют дым']
};
const filmOptions = document.querySelectorAll('[data-take]');
filmOptions.forEach(btn=>btn.addEventListener('click',()=>{
  if(btn.getAttribute('aria-pressed')==='true')return;
  const type=btn.dataset.take;
  filmOptions.forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
  document.querySelector('#room-info').hidden=type!=='room';
  document.querySelector('#montage-info').hidden=type==='room';
  const [name,duration,poster,alt] = films[type];
  document.querySelector('#clip-name').textContent=name;
  document.querySelector('#length').textContent=duration;
  screenClip.pause();
  screenClip.poster=poster;
  screenClip.src='film/'+type+'.mp4';
  screenClip.setAttribute('aria-label',alt);
  document.querySelector('.watch').style.setProperty('--pos','0%');
  visitorPaused=false;
  play();
}));

const dots = Array.from(document.querySelectorAll('.chart button'));
const descriptions = document.querySelectorAll('.stage');
let focusedStage = 0;
function selectStage(value,focus=false) {
  focusedStage=(value+dots.length)%dots.length;
  dots.forEach((b,i)=>{
    const active = i===focusedStage;
    b.setAttribute('aria-pressed',String(active));
    descriptions[i].hidden=!active;
  });
  document.getElementById('number').textContent=String(focusedStage+1).padStart(2,'0')+' / 08';
  if(focus)dots[focusedStage].focus({preventScroll:true});
}
dots.forEach((b,i)=>{
  b.addEventListener('click',()=>selectStage(i));
  b.addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
    e.preventDefault();
    selectStage(({ArrowLeft:i-1,ArrowRight:i+1,Home:0,End:dots.length-1})[e.key],true);
  });
});
document.querySelector('#prev').onclick=()=>selectStage(focusedStage-1);
document.querySelector('#next').onclick=()=>selectStage(focusedStage+1);
