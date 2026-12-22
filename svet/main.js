'use strict';
const one = selector => document.querySelector(selector);
const split = one('#split');
function updateSplit() {
  one('.reveal').style.setProperty('--split', split.value + '%');
  split.setAttribute('aria-valuetext', 'Исходный кадр ' + split.value + '%, результат ' + (100 - split.value) + '%');
}
split.addEventListener('input', updateSplit);
updateSplit();

const nav = one('#nav');
const burger = one('.burger');
function setMenu(open) {
  nav.classList.toggle('open', open);
  burger.setAttribute('aria-expanded', String(open));
}
burger.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
document.addEventListener('click', e => { if (!burger.contains(e.target)) setMenu(false); });
document.addEventListener('keydown', e => {
  if(e.key === 'Escape' && nav.classList.contains('open')) {setMenu(false); burger.focus();}
});

const film = one('#film');
const player = one('#video');
const errorText = one('#video-error');
function openDialog(dialog) {
  dialog.showModal();
  document.body.classList.add('locked');
}
for (const dialog of document.querySelectorAll('dialog')) {
  dialog.querySelector('.close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => {
    if (e.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if(e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => document.body.classList.remove('locked'));
}
for (const btn of document.querySelectorAll('[data-film]')) {
  btn.addEventListener('click', () => {
    one('#film-title').textContent = btn.dataset.title;
    errorText.hidden = true;
    player.hidden = false;
    player.src = 'media/' + btn.dataset.film + '.mp4';
    openDialog(film);
    player.play().catch(() => { /* On mobile, native controls remain available. */ });
  });
}
player.addEventListener('error', () => {
  if(film.open && player.hasAttribute('src')) {errorText.hidden=false; player.hidden=true;}
});
film.addEventListener('close', () => {
  player.pause();
  player.removeAttribute('src');
  player.load();
});
one('#want').addEventListener('click', () => openDialog(one('#order')));

const promptText = one('#prompt');
const copyStatus = one('#copy-status');
function composePrompt(side, tool) {
  const local = tool === 'local';
  const position = side === 'left' ? 'слева от меня, со стороны зрителя. Отрази только слой с лампой по горизонтали' : 'справа от меня, со стороны зрителя';
  const intro = local
    ? 'В открытой папке лежат Lamp.png и копия моего видео. Проверь, есть ли FFmpeg. Если его нет, остановись и объясни, что нужно. Ничего не устанавливай и не загружай видео на другие сервисы.'
    : 'Спроси, на каком устройстве и в каком видеоредакторе я работаю. Потом дай пошаговую инструкцию для этого редактора. У меня есть пятисекундный ролик и прозрачный слой Lamp.png.';
  const placement = 'Поставь торшер у стены ' + position + '. Сохрани прозрачность и пропорции. Добавь тёплый отблеск на стену. Оставь лицо, цвет кожи и кадрирование без изменений.';
  const finish = local
    ? 'Сначала покажи один кадр. Если рука или стол перекрывают стойку, проверь маску. После моего одобрения собери пять секунд со звуком в отдельный файл. Исходник не меняй.'
    : 'Объясни, как проверить пересечение с рукой или столом, скрыть лишнюю часть стойки маской и экспортировать копию со звуком.';
  return [intro, placement, finish].join('\n\n');
}
function updatePrompt() {
  const tool = one('input[name=tool]:checked').value;
  const side = one('input[name=side]:checked').value;
  one('#for-tool').textContent = tool === 'local' ? 'Для Codex' : 'Для ChatGPT';
  promptText.textContent = composePrompt(side, tool);
  copyStatus.textContent = '';
}
for(const option of document.querySelectorAll('fieldset input')) option.addEventListener('change', updatePrompt);
updatePrompt();
one('#copy').addEventListener('click', async () => {
  const content = promptText.innerText;
  try {
    await navigator.clipboard.writeText(content);
    copyStatus.textContent = 'Скопировано';
  } catch {
    const range = document.createRange();
    range.selectNodeContents(promptText);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    copyStatus.textContent = 'Текст выделен. Выбери «Скопировать».';
  }
});
