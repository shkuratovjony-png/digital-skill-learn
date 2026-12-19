'use strict';

const $ = selector => document.querySelector(selector);
const $$ = selector => Array.from(document.querySelectorAll(selector));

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
  const text = $('#' + id).textContent.trim();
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
  label.textContent = "Скопировано";
  $('#status').textContent = id === "prompt1" ? "Скопировано. Вставь в чат Codex." : "Скопировано. Вставь в тот же чат Codex.";
  clearTimeout(button.timer);
  button.timer = setTimeout(() => {
    label.textContent = original;
    icon(button,'copy');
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

const demo = $('#demo');
const toggle = $('.demo-toggle');
function syncPlayer() {
  const state = demo.ended ? 'ended' : demo.paused ? 'paused' : 'playing';
  toggle.dataset.state = state;
  toggle.setAttribute('aria-label', {
    paused: demo.currentTime > 0 ? 'Продолжить видео' : 'Смотреть видео до и после',
    playing: 'Поставить видео на паузу',
    ended: 'Повторить видео'
  }[state]);
}
function openDirectly() {
  demo.hidden = toggle.hidden = true;
  $('.demo-link').hidden = false;
}
for (const event of ['play', 'pause', 'ended']) demo.addEventListener(event, syncPlayer);
demo.addEventListener('error', openDirectly);
toggle.addEventListener('click', async () => {
  if (!demo.paused && !demo.ended) {
    demo.pause();
    return;
  }
  try {
    if (demo.ended) demo.currentTime = 0;
    await demo.play();
  } catch (error) {
    if (error.name !== 'AbortError') openDirectly();
  }
});
if (demo.error) openDirectly();
else toggle.hidden = false;
