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
