'use strict';
const one = selector => document.querySelector(selector);
const all = selector => document.querySelectorAll(selector);
const hero = one('#movie'), demo = one('.demo'), range = one('.tracks input');
const viewer = one('#viewer'), full = one('#full'), versions = one('#versions');
const statusBox = one('#status');
let toastTimer;
function notify(text) {
  clearTimeout(toastTimer);
  statusBox.textContent = text;
  toastTimer = setTimeout(() => { statusBox.textContent = ''; }, 2500);
}
function played() {
  const running = !hero.paused && !hero.ended;
  demo.classList.toggle('on',running);
  for (const selector of ['.big-play','.small-play']) {
    const button = one(selector);
    button.querySelector('use').setAttribute('href',running ? '#pause' : '#play');
    button.setAttribute('aria-label',running ? 'Пауза' : 'Смотреть переход со звуком');
  }
}
function drawTime(t) {
  const done = Math.min(t / Number(range.max),1);
  one('.tracks').style.setProperty('--progress', 100 * done + '%');
  one('.time b').textContent = '00:0' + (done >= .999 ? 9 : Math.floor(t));
  range.value = t;
}
function toggle() {
  if (!hero.paused) { hero.pause(); return; }
  if (hero.ended || hero.currentTime >= Number(range.max)-0.02) hero.currentTime = 0;
  hero.play().catch(e => {
    if (e.name !== 'AbortError') notify('Не удалось запустить видео. Попробуй ещё раз.');
  });
}
one('.big-play').onclick = one('.small-play').onclick = toggle;
for (const event of ['play','pause','ended']) hero.addEventListener(event,played);
hero.addEventListener('timeupdate',()=>drawTime(hero.currentTime));
range.addEventListener('input',()=>{
  const t = range.valueAsNumber;
  drawTime(t);
  if (!hero.readyState) {
    hero.preload = 'auto';
    hero.onloadedmetadata = () => { hero.currentTime = range.valueAsNumber; hero.onloadedmetadata = null; };
  } else hero.currentTime = t;
});
const titles = {intro:'Акценты в речи', note:'Из кадра в кадр', portal:'Переход через экран', before:'Паузы и крупность', after:'Паузы и крупность'};
function showClip(clip) {
  const start = clip === 'portal' && !hero.ended ? hero.currentTime : 0;
  hero.pause();
  full.pause();
  full.onloadedmetadata = null;
  versions.hidden = !['before','after'].includes(clip);
  for (const button of all('[data-version]')) button.setAttribute('aria-pressed',String(button.dataset.version === clip));
  one('#viewer-title').textContent = titles[clip];
  full.poster = 'media/' + clip + '.webp';
  full.src = 'media/' + clip + '.mp4';
  if (start) full.onloadedmetadata = () => { full.currentTime = start; };
  if (!viewer.open) viewer.showModal();
  full.play().catch(()=>{ /* The standard controls remain available. */ });
}
one('.expand').onclick = ()=>showClip('portal');
for (const button of all('[data-clip], [data-version]')) {
  button.onclick = ()=>showClip(button.dataset.clip || button.dataset.version);
}
one('#dismiss').onclick = ()=>viewer.close();
viewer.addEventListener('click',e=>{
  if (e.target !== viewer) return;
  const r = viewer.getBoundingClientRect();
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) viewer.close();
});
viewer.addEventListener('close',()=>{
  full.pause();
  if (full.getAttribute('src') === 'media/portal.mp4' && full.currentTime > 0) {
    if (!hero.readyState) {
      const t = full.currentTime;
      hero.preload = 'auto';
      hero.onloadedmetadata = () => { hero.currentTime = t; hero.onloadedmetadata = null; };
    } else hero.currentTime = full.currentTime;
  }
  full.removeAttribute('src');
  full.load();
});
document.addEventListener('visibilitychange',()=>{
  if (document.hidden) {hero.pause();full.pause();}
});
const platforms = {
  win: {name:'Windows',location:'%USERPROFILE%\\.agents\\skills',unpack:'В Проводнике нажми правой кнопкой на ZIP → «Извлечь всё». Открой распакованную папку в Codex и отправь ему команду.'},
  mac: {name:'MacBook',location:'~/.agents/skills',unpack:'В Finder дважды нажми на ZIP. Открой распакованную папку в Codex и отправь ему команду.'}
};
function choose(os) {
  const data = platforms[os];
  for (const button of all('[data-os]')) button.setAttribute('aria-pressed',String(button.dataset.os === os));
  one('#platform').textContent = data.name;
  one('#unpack').textContent = data.unpack;
  one('#installer').textContent = 'Установи для меня навык «ИИ-монтажёр» из этой папки в ' + data.location + '. Создай нужные папки, если их нет. Проверь, что Codex видит навык.';
  try {sessionStorage.setItem('montazh-os',os);} catch {}
}
for (const button of all('[data-pick], [data-os]')) {
  button.addEventListener('click',()=>choose(button.dataset.pick || button.dataset.os));
}
let preferred = '';
try {preferred = sessionStorage.getItem('montazh-os');} catch {}
choose(preferred === 'mac' || (!preferred && /Macintosh|Mac OS X/.test(navigator.userAgent) && !/iPhone|iPad/.test(navigator.userAgent)) ? 'mac' : 'win');
for (const button of all('[data-copy]')) {
  button.addEventListener('click',async()=>{
    const el = document.getElementById(button.dataset.copy);
    const message = 'Команда скопирована';
    try {
      await navigator.clipboard.writeText(el.textContent);
      notify(message);
    } catch {
      const selection = window.getSelection(), range = document.createRange();
      range.selectNodeContents(el);
      selection.removeAllRanges();
      selection.addRange(range);
      if (document.execCommand('copy')) { selection.removeAllRanges(); notify(message); }
      else notify('Выделил текст. Скопируй его через меню.');
    }
  });
}
