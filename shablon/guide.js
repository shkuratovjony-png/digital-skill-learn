'use strict';
const byId=id=>document.getElementById(id);
const one=s=>document.querySelector(s);
const all=s=>Array.from(document.querySelectorAll(s));
const form=byId('builder'), fields=form.elements;
const clean=v=>String(v||'').trim().replace(/\s+/g,' ');
const tones={
  cuts:{soft:'Клеить по движению рук или по смене мысли.',push:'Один короткий наезд на главный смысловой акцент. Остальные стыки спокойные.',plain:'Прямые склейки на границе фраз без декоративных переходов.'},
  sound:{voice:'Только голос. Никакой музыки и дополнительных эффектов.',click:'Голос впереди. Тихий щелчок на действии и короткий нарастающий звук перед важным переходом.',music:'Мой разрешённый трек тихо под речью. Если трека нет, оставь голос без музыки.'},
  pos:{top:'Текст над головой в свободной части кадра.',low:'Текст ниже лица, выше кнопок и описания видео.',mid:'Текст ближе к центру, но без перекрытия лица и важных деталей.'},
  font:{house:'Manrope ExtraBold для заголовков, Lora Italic для подписи.',classic:'Arial Bold для заголовков, Georgia Italic для подписи.',simple:'Одна гарнитура Manrope. Жирный заголовок и обычная подпись.'}
};
const catalog=[
 ['24fps','https://24fps.dev/video-editor','пресеты'],
 ['Raivcoo','https://raivcoo.com/','склейки'],
 ['Motion Index','https://www.motionindex.io/','камера'],
 ['Cosmos','https://www.cosmos.so/','композиция'],
 ['Design Spells','https://designspells.com/','микроанимация'],
 ['Aceternity UI','https://ui.aceternity.com/','интерфейсы']
];
function buildRequest(v){
 const rules=[];
 if(clean(v.theme))rules.push('Мои ролики и аудитория — '+clean(v.theme));
 if(v.font==='custom'){
  if(clean(v.fontTitle))rules.push('Шрифт заголовка — '+clean(v.fontTitle));
  if(clean(v.fontAccent))rules.push('Шрифт подписи — '+clean(v.fontAccent));
 }else if(tones.font[v.font])rules.push(tones.font[v.font]);
 if(v.colors)rules.push('Заголовок '+v.mainColor.toUpperCase()+', подпись '+v.subColor.toUpperCase()+'.');
 if(v.pos)rules.push(tones.pos[v.pos]);
 if(v.speed)rules.push('Скорость видео и голоса '+v.speed.replace('.',',')+'×. Сохрани естественную высоту голоса.');
 if(v.cuts)rules.push(tones.cuts[v.cuts]);
 if(v.sound)rules.push(tones.sound[v.sound]);
 if(v.catalog)rules.push('При подборе приёма открой подходящий сайт, если доступен веб. Сохрани этот список в моих правилах. '+catalog.map(([_,url,tag])=>tag+' — '+url).join(', ')+'. Используй чужие ролики только для вдохновения. Не передавай туда мои материалы.');
 if(clean(v.notes))rules.push('Мои ориентиры и ограничения — '+clean(v.notes));
 const setup=rules.length?'Вот мои решения.\n'+rules.map(x=>'• '+x).join('\n'):'Я начинаю с нуля. Помоги мне выбрать стиль.';
 return {count:rules.length,text:[
 'Помоги мне создать личный шаблон монтажа Reels. Используй мои ответы и примеры из этого чата, если они есть.',
 setup,
 'Уточни только недостающее. Спроси про аудиторию, темп, паузы, крупность плана, титры, цвета, переходы, звук и то, чего я хочу избегать. Задавай по одному вопросу, максимум пять. К каждому предложи два понятных варианта на примере одной реплики. Если данных достаточно, переходи к результату.',
 'Покажи, как эти решения сработают на одной моей фразе. Если её нет, придумай нейтральную фразу только для проверки. Спроси, что оставить.',
 'После моего ответа выдай один блок «Мои правила монтажа» до 1200 знаков, готовый для инструкций проекта. Укажи конкретные параметры и правила «когда → действие». Для пробелов предложи решение на согласование. Не включай разовые заголовки, реплики или обещания. В конце добавь проверку титров, речи и склеек. Не утверждай, что уже сохранил правила.'
 ].join('\n\n')};
}
function paint(){
 const v=Object.fromEntries(new FormData(form)),req=buildRequest(v);
 byId('interview').textContent=req.text;
 byId('decisionCount').textContent=req.count?'Выбрано настроек · '+req.count:'Можно начать с нуля';
 byId('customBox').hidden=v.font!=='custom';
 const title=byId('headline'),sub=byId('accent');
 const face=x=>'"'+clean(x).replace(/[^\p{L}\p{N} _-]/gu,'')+'"';
 title.textContent=clean(v.headline)||'Твой заголовок';
 sub.textContent=clean(v.accent)||'Пример подписи';
 title.style.fontFamily=v.font==='custom'?face(v.fontTitle)+',Manrope,sans-serif':v.font==='classic'?'Arial,sans-serif':'Manrope,sans-serif';
 sub.style.fontFamily=v.font==='custom'?face(v.fontAccent)+',Lora,serif':v.font==='classic'?'Georgia,serif':v.font==='simple'?'Manrope,sans-serif':'Lora,serif';
 sub.style.fontStyle=v.font==='simple'?'normal':'italic';
 title.style.fontSize=title.textContent.length>20?'6.5cqw':'8cqw';
 sub.style.fontSize=sub.textContent.length>22?'6.7cqw':'8.5cqw';
 byId('fontNote').textContent=v.font==='custom'?'Если нужного шрифта нет на устройстве, здесь будет замена. GPT получит названия, которые ты ввёл.':'Пробный кадр показывает пример оформления. В правила попадёт только то, что ты выберешь.';
 title.style.color=v.mainColor;sub.style.color=v.subColor;
 byId('mainHex').textContent=v.mainColor.toUpperCase();
 byId('subHex').textContent=v.subColor.toUpperCase();
 one('.caption').style.top=(({mid:49,top:25,low:68})[v.pos]||68)+'%';
 const luminance=color=>{
   const [r,g,b]=color.match(/[0-9a-f]{2}/gi).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);
   return .2126*r+.7152*g+.0722*b;
 };
 byId('contrast').hidden=![v.subColor,v.mainColor].some(x=>luminance(x)<.23);
}
form.addEventListener('submit',e=>e.preventDefault());
form.addEventListener('input',e=>{if(e.target.type==='color')fields.namedItem('colors').checked=true;paint()});
form.addEventListener('change',paint);
form.addEventListener('reset',()=>requestAnimationFrame(paint));
paint();
for(const bt of all('[data-way]'))bt.addEventListener('click',()=>{
 for(const button of all('[data-way]')){
   const isActive=button===bt;
   button.setAttribute('aria-pressed',String(isActive));
   byId(button.dataset.way).hidden=!isActive;
 }
});
document.querySelectorAll('a[href="#example"]').forEach(a=>a.addEventListener('click',()=>byId('author').open=true));
if(location.hash==='#example')byId('author').open=true;
const checkboxes=all('.checklist input'),statusText=byId('verified').textContent;
checkboxes.forEach(x=>x.addEventListener('change',()=>{
 const n=checkboxes.filter(el=>el.checked).length;
 byId('verified').textContent=n===3?'Все три пункта совпали. Можно переходить к своему видео.':n?'Совпало '+n+' из 3. '+statusText:statusText;
}));
let toastTimer;
function notify(s){
 const toast=byId('toast');toast.textContent=s;toast.classList.add('on');
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.classList.remove('on'),2800);
}
const manual=byId('manual'),copyText=byId('copyText');
function selectText(){copyText.focus();copyText.select();copyText.setSelectionRange(0,copyText.value.length)}
byId('selectAll').onclick=selectText;
byId('close').onclick=()=>manual.close();
const cooldown=new WeakMap();
for(const bt of all('[data-copy]')){
 const initial=bt.innerHTML;
 bt.addEventListener('click',async()=>{
   const value=byId(bt.dataset.copy).textContent.trim();
   try{
    await navigator.clipboard.writeText(value);
    bt.innerHTML='<svg><use href="#tick"/></svg>Скопировано';
    clearTimeout(cooldown.get(bt));cooldown.set(bt,setTimeout(()=>bt.innerHTML=initial,2600));
    notify(bt.dataset.copy==='sample'?'Пример скопирован. Замени настройки на свои.':'Готово. Вставь сообщение в ChatGPT.');
   }catch{
    copyText.value=value;manual.showModal();selectText();
   }
 });
}
const clip=byId('clip'),video=byId('video'),playVideo=byId('playVideo'),clipStatus=byId('clipStatus'),defaultStatus=clipStatus.textContent;
let mediaUrl='';
function icon(button,state,name){
 button.querySelector('use').setAttribute('href',state?'#pause':'#play');
 button.setAttribute('aria-label',name);
}
function clearClip(msg){
 video.pause();video.removeAttribute('src');video.load();
 if(mediaUrl)URL.revokeObjectURL(mediaUrl);
 mediaUrl='';clip.value='';video.hidden=byId('remove').hidden=playVideo.hidden=true;one('.poster').hidden=false;
 byId('pick').textContent='Примерить титры на видео';clipStatus.textContent=msg||defaultStatus;
}
clip.addEventListener('change',()=>{
 const file=clip.files[0];if(!file)return;
 if(mediaUrl)URL.revokeObjectURL(mediaUrl);
 mediaUrl=URL.createObjectURL(file);
 video.src=mediaUrl;video.muted=true;video.load();clipStatus.textContent='Открываю видео на этом устройстве…';
});
video.addEventListener('loadedmetadata',()=>{
 if(!mediaUrl)return;
 if(!video.videoWidth){clearClip('Не вижу видеодорожку. Попробуй MP4 с видео H.264.');return}
 video.hidden=byId('remove').hidden=playVideo.hidden=false;one('.poster').hidden=true;
 byId('pick').textContent='Выбрать другой ролик';
 if(Number.isFinite(video.duration))video.currentTime=Math.min(.35,video.duration*.2);
 clipStatus.textContent='Примерка без звука. Кадр обрезан до 9:16. Исходник не меняется.';
});
video.addEventListener('error',()=>{if(mediaUrl&&video.getAttribute('src')===mediaUrl)clearClip('Этот файл не открылся. Попробуй MP4 с видео H.264 или оставь пример.')});
byId('remove').onclick=()=>clearClip();
playVideo.onclick=()=>video.paused?video.play().catch(()=>{clipStatus.textContent='Не удалось начать просмотр. Выбери другой файл.'}):video.pause();
video.onplay=()=>icon(playVideo,true,'Поставить видео на паузу');
video.onpause=()=>icon(playVideo,false,'Воспроизвести без звука');
const wave=one('.wave'),mascot=byId('mascot'),run=byId('run');
for(let i=0;i<165;i++){
 let x=document.createElement('i');
 x.style.height=(9+88*Math.abs(Math.sin(i*.27)*Math.cos(.084*i)*Math.cos(.53*i)))+'%';wave.appendChild(x);
}
let current=0,then=0,raf=0,playing=false,pose='hero';
function stamp(t){
 const phase=t/6000;
 const name=t<1520?'hero':t<2750?'look':t<4170?'hand':'hero';
 if(name!==pose){pose=name;mascot.src=pose+'.webp'}
 const frames=Math.floor(t*.03);
 byId('time').textContent='00:'+String(Math.floor(frames/30)).padStart(2,'0')+':'+String(frames%30).padStart(2,'0');
 one('.needle').style.left=(11+phase*78)+'%';
 mascot.style.transform='translateY('+(-1.6*Math.sin(Math.PI*phase*4))+'%) rotate('+(1.6*Math.sin(phase*Math.PI*4))+'deg)';
}
function pause(){
 playing=false;cancelAnimationFrame(raf);icon(run,false,'Проиграть пример');
}
function animate(t){
 if(!playing)return;
 current=Math.min(6000,current+t-then);then=t;stamp(current);
 if(current>=6000){pause();current=0;return}
 raf=requestAnimationFrame(animate);
}
run.onclick=()=>{if(playing){pause();return}playing=true;then=performance.now();icon(run,true,'Поставить пример на паузу');raf=requestAnimationFrame(animate)};
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();video.pause()}});
function updateProgress(){
 const fraction=scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight);
 one('.progress').style.transform='scaleX('+Math.min(1,Math.max(0,fraction))+')';
}
document.addEventListener('scroll',updateProgress,{passive:true});window.addEventListener('resize',updateProgress);
stamp(0);updateProgress();
