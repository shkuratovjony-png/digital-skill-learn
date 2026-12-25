'use strict';
const promptBox = document.getElementById('prompt');
const copyButton = document.getElementById('copy');
const statusLine = document.getElementById('status');

// Keep the complete URL beside each site even when copying as plain text.
const promptWithLinks = promptBox.cloneNode(true);
for (const link of promptWithLinks.querySelectorAll('a')) {
  link.replaceWith(link.textContent + ' (' + link.href + ')');
}
const message = Array.from(promptWithLinks.querySelectorAll('p, li'),
  item => item.textContent.trim() + (item.matches('p') ? '\n' : '')
).join('\n').trim();

function manualCopy() {
  const view = promptWithLinks.cloneNode(true);
  view.removeAttribute('id');
  promptBox.replaceChildren(...view.childNodes);
  const range = document.createRange();
  range.selectNodeContents(promptBox);
  const selection = window.getSelection();
  selection.removeAllRanges();
  selection.addRange(range);
  statusLine.textContent = 'Текст выделен. Выбери «Копировать».';
}

copyButton.hidden = false;
copyButton.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(message);
    statusLine.textContent = 'Скопировано. Вставь в чат проекта.';
  } catch {
    manualCopy();
  }
});
