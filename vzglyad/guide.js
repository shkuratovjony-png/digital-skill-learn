'use strict';

const $ = selector => document.querySelector(selector);
const $$ = selector => Array.from(document.querySelectorAll(selector));

// The only data entered by the reader stays in this tab.
function message(text) {
  const box = $('#status');
  box.textContent = text;
  box.hidden = false;
  clearTimeout(message.timer);
  message.timer = setTimeout(() => { box.hidden = true; }, 3200);
}
function icon(button, name) {
  button.querySelector('use').setAttribute('href', '#' + name);
}
function showManual(text) {
  const field = $('#manualText');
  const dialog = $('#manual');
  field.value = text;
  if (typeof dialog.showModal === 'function') dialog.showModal();
  else {
    dialog.setAttribute('open', '');
    dialog.scrollIntoView({block:'center'});
  }
  field.focus();
  field.select();
}
function legacyCopy(text) {
  const area = document.createElement('textarea');
  area.readOnly = true;
  area.value = text;
  area.setAttribute('aria-label', 'Текст для копирования');
  area.style.cssText = 'position:fixed;inset:0 auto auto 0;width:1px;height:1px;opacity:0;font-size:16px';
  const previous = document.activeElement;
  document.body.append(area);
  try {
    area.focus({preventScroll:true});
    area.select();
    area.setSelectionRange(0, area.value.length);
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    area.remove();
    previous?.focus({preventScroll:true});
  }
}
async function copyText(button) {
  const id = button.dataset.copy;
  const text = id === 'url' ? $('link[rel=canonical]').href : $('#' + id).textContent.trim();
  if (!text || button.disabled) return;
  let copied = false;
  try {
    await navigator.clipboard.writeText(text);
    copied = true;
  } catch {
    copied = legacyCopy(text);
  }
  if (!copied) return showManual(text);
  icon(button,'check');
  const label = button.querySelector('span');
  const original = button.dataset.original;
  const done = id === 'url' ? 'Ссылка скопирована' : 'Скопировано';
  label.textContent = done;
  message(id === 'url' ? done : 'Скопировано. Теперь вставь в чат Codex.');
  clearTimeout(button.timer);
  button.timer = setTimeout(() => {
    label.textContent = original;
    icon(button,id === 'url' ? 'link' : 'copy');
  },2400);
}
$$('[data-copy]').forEach(button => {
  button.dataset.original = button.querySelector('span').textContent;
  button.addEventListener('click', () => copyText(button));
});
$('#selectAll').addEventListener('click', () => {
  $('#manualText').focus();
  $('#manualText').select();
});
$('#closeDialog').addEventListener('click', () => {
  const dialog = $('#manual');
  if (dialog.close) dialog.close();
  else dialog.removeAttribute('open');
});

const defaultSample = $('#sampleText').textContent;
function toSeconds(s) {
  const str = s.trim();
  if (/^\d{1,5}$/.test(str)) return Number(str);
  const match = /^(\d{1,3}):([0-5]\d)$/.exec(str);
  return match ? 60 * Number(match[1]) + Number(match[2]) : NaN;
}
function adjustSample() {
  const selected = $('input[name=cal]:checked').value;
  const hint = $('#calhint');
  const prompt = $('#sampleText');
  const custom = selected === 'custom';
  $('#clockrow').hidden = !custom;
  let error = false;
  if (selected === 'start') {
    hint.textContent = 'В образец войдут первые 3 секунды.';
    prompt.textContent = defaultSample;
  } else if (selected === 'none') {
    hint.textContent = 'Начни с автоматического режима. Точность может быть ниже.';
    prompt.textContent = 'В этом видео нет надёжного образца взгляда в объектив. Начни с автоматической коррекции без персонального профиля, на умеренной силе. Не выдавай автоматически выбранный кадр за мою калибровку. Если для хорошего результата нужен новый дубль, объясни, как его снять.';
  } else {
    const start = toSeconds($('#start').value);
    const end = toSeconds($('#end').value);
    error = !Number.isFinite(start) || !Number.isFinite(end) || end - start < 2;
    if (error) {
      hint.textContent = 'Укажи отрезок от 2 секунд. Например, с 00:04 до 00:07. Можно ввести 4 и 7.';
      prompt.textContent = 'Выбери начало и конец образца выше.';
    } else {
      hint.textContent = 'Выбрано ' + (end - start) + ' с. Проверь, что на всём отрезке взгляд направлен в объектив.';
      prompt.textContent = 'На отрезке от ' + start + ' до ' + end + ' с я смотрю в объектив. Проверь, что образец пригоден, и создай профиль этого дубля через scripts/calibrate-gaze.py с интервалом ' + start + ':' + end + '. При рендере передай этот профиль и тот же ключ контекста. Сам отрезок калибровки не исправляй.';
    }
  }
  hint.classList.toggle('error',error);
  $('#start').setAttribute('aria-invalid',String(error));
  $('#end').setAttribute('aria-invalid',String(error));
  $('[data-copy=prompt1]').disabled = error;
}
$('#calibration').addEventListener('change',adjustSample);
$('#clockrow').addEventListener('input',adjustSample);
adjustSample();

const corrections = {
  drift: 'Взгляд плавает при движении головы. Проверь отслеживание глаз относительно лица и согласованность обоих зрачков. Устрани скачки при наклоне головы и в момент включения коррекции.',
  miss: 'Взгляд проходит мимо камеры. Если есть мой образец прямого взгляда, сравни с ним положение обоих зрачков с учётом наклона головы. Если образца нет, проверь цель коррекции и скажи, поможет ли новый дубль.',
  fixed: 'Глаза выглядят стеклянными. Сохрани естественные мелкие движения, мимику и живые блики. Проверь, не застывает ли один кадр поверх глаз.',
  lids: 'При моргании зрачок виден сквозь веко или глаз открывается рывком. Сравни моргания с оригиналом, пропускай закрытые глаза и восстанови естественное движение век.',
  color: 'После обработки меняется цвет глаз. Сохрани исходные оттенок и яркость радужки, тени и отражения света. Проверь результат на свету и в тени.'
};
function makeFix() {
  const where = $('#when').value.trim();
  const problems = $$('.issues input:checked').map(el => corrections[el.value]);
  if (!problems.length) problems.push('Посмотри, в какой момент теряется естественный контакт с камерой, и найди причину.');
  const parts = [
    'Доработай текущую коррекцию взгляда в этом проекте. Сохрани рабочую версию и используй уже настроенный движок.',
    where ? 'Проблемное место — ' + where.replace(/[.。]+$/,'') + '.' : '',
    ...problems,
    'Исправь причину в настройках или коде. Сначала покажи 3–5 секунд до и после в обычной скорости. Не меняй монтаж, звук и остальную часть лица. Оригинал сохрани. Дождись моей оценки перед обработкой всего видео.'
  ];
  $('#fixText').textContent = parts.filter(Boolean).join('\n\n');
}
$('.issues').addEventListener('change',makeFix);
$('#when').addEventListener('input',makeFix);
makeFix();

// Both views live in one silent video track so seeking stays frame-accurate.
const player = $('.player video');
const motion = $('.motion');
const play = $('#playDemo');
const scrub = $('#scrub');
const duration = 3;
let seeking = false;
let resume = false;
let touched = false;
let failed = false;
player.controls = false;
player.muted = true;
motion.classList.add('interactive');
$('.controls').hidden = false;

function progress(time) {
  if (!seeking) scrub.value = String(time);
  scrub.style.setProperty('--fraction', (100 * time / duration) + '%');
  $('#current').textContent = '0:0' + Math.min(duration, Math.floor(time));
}
function changeButton(symbol, title, description) {
  icon(play, symbol);
  play.querySelector('span').textContent = title;
  play.setAttribute('aria-label', description);
}
function fail() {
  if (failed || !touched) return;
  failed = true;
  player.classList.remove('ready');
  motion.classList.remove('interactive');
  $('.controls').hidden = true;
  $('.player figcaption').textContent = 'Видео недоступно. На фото тот же дубль до и после.';
}
function startPlayback() {
  if (failed) return;
  touched = true;
  if (player.ended || player.currentTime >= duration - .015) player.currentTime = 0;
  player.play().catch(err => {
    if (err.name === 'AbortError') return;
    if (err.name === 'NotAllowedError') {
      message('Нажми «Смотреть» ещё раз, чтобы запустить видео.');
    } else fail();
  });
}
function toggle() {
  if (player.paused) startPlayback();
  else player.pause();
}
play.addEventListener('click',toggle);
motion.addEventListener('click',toggle);
player.addEventListener('playing', () => {
  player.classList.add('ready');
  changeButton('pause','Пауза','Остановить видео');
});
player.addEventListener('pause', () => {
  if (!player.ended) changeButton('play','Смотреть','Продолжить видео');
});
player.addEventListener('ended', () => {
  progress(duration);
  changeButton('back','Ещё раз','Повторить видео');
});
player.addEventListener('error',fail);
player.addEventListener('timeupdate', () => {
  if (!seeking) progress(player.currentTime);
});
player.addEventListener('seeked', () => {
  player.classList.add('ready');
  if (!player.ended && player.paused) changeButton('play','Смотреть','Продолжить видео');
});
scrub.addEventListener('pointerdown', () => {
  seeking = true;
  resume = !player.paused;
  player.pause();
});
function endSeek() {
  seeking = false;
  if (resume) startPlayback();
  resume = false;
}
scrub.addEventListener('input', () => {
  if (failed) return;
  touched = true;
  const t = Number(scrub.value);
  progress(t);
  if (!player.readyState) {
    player.addEventListener('loadedmetadata', () => {
      player.currentTime = Math.min(Number(scrub.value), duration - .01);
    }, {once:true});
    if (player.networkState !== 2) player.load();
  } else player.currentTime = Math.min(t, duration - .01);
});
scrub.addEventListener('change',endSeek);
window.addEventListener('pointerup',endSeek);
window.addEventListener('pointercancel',endSeek);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) player.pause();
});
const line = $('.progress');
function readProgress() {
  const d = document.documentElement.scrollHeight - window.innerHeight;
  const fraction = d > 0 ? Math.max(0,Math.min(1,window.scrollY/d)) : 0;
  line.style.transform = 'scaleX(' + fraction + ')';
}
window.addEventListener('scroll',readProgress,{passive:true});
window.addEventListener('resize',readProgress);
document.addEventListener('toggle',readProgress,true);
window.addEventListener('pageshow',() => {
  adjustSample();
  makeFix();
  readProgress();
});
readProgress();
