(() => {
  const osButtons = document.querySelectorAll('button[data-os]');
  const setSystem = id => osButtons.forEach(button => {
    const chosen = button.dataset.os === id;
    button.setAttribute('aria-pressed', String(chosen));
    document.getElementById(button.dataset.os).hidden = !chosen;
  });
  osButtons.forEach(button => button.addEventListener('click', () => setSystem(button.dataset.os)));
  setSystem(/Mac/i.test(navigator.platform) && navigator.maxTouchPoints < 2 ? 'mac' : 'win');
  const examples = document.querySelectorAll('button[data-demo]');
  function showDemo(id) {
    examples.forEach(button => {
      const selected = button.dataset.demo === id;
      button.setAttribute('aria-pressed',String(selected));
      document.getElementById(button.getAttribute('aria-controls')).hidden = !selected;
    });
  }
  examples.forEach(button => button.addEventListener('click',()=>showDemo(button.dataset.demo)));
  showDemo('0');
  const toast = document.querySelector('.toast');
  let timeout;
  function tell(message) {
    clearTimeout(timeout);
    toast.textContent = message;
    timeout = setTimeout(() => { toast.textContent = ''; }, 3100);
  }
  function selectText(el) {
    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(el);
    selection.removeAllRanges();
    selection.addRange(range);
    return selection;
  }
  document.querySelectorAll('button.copy').forEach(button => {
    let reset;
    button.addEventListener('click', async () => {
      const el = document.getElementById(button.dataset.target);
      try {
        await navigator.clipboard.writeText(el.textContent);
      } catch {
        try {
          const selection = selectText(el);
          if (!document.execCommand('copy')) throw new Error();
          selection.removeAllRanges();
        } catch {
          selectText(el);
          tell('Текст выделен. Выберите «Копировать» в меню или нажмите Ctrl + C / ⌘ + C.');
          return;
        }
      }
      clearTimeout(reset);
      button.classList.add('done');
      button.querySelector('span').textContent = 'Скопировано';
      button.querySelector('use').setAttribute('href','#tick');
      tell('Промпт скопирован. Вставьте его в чат Codex.');
      reset = setTimeout(() => {
        button.classList.remove('done');
        button.querySelector('span').textContent = 'Копировать';
        button.querySelector('use').setAttribute('href','#copy');
      }, 2400);
    });
  });
  const sections = [...document.querySelectorAll('.step')];
  const links = [...document.querySelectorAll('aside nav a')];
  function sync() {
    const now = sections.filter(el => el.getBoundingClientRect().top <= innerHeight * .33).pop() || sections[0];
    for (const link of links) {
      if (link.hash === '#' + now.id) link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    }
  }
  function reveal() {
    const item = document.getElementById(location.hash.slice(1));
    if (item && item.tagName === 'DETAILS') {
      item.open = true;
      item.scrollIntoView();
    }
  }
  document.documentElement.classList.add('js');
  addEventListener('hashchange', reveal);
  addEventListener('scroll', sync, {passive:true});
  addEventListener('resize', sync);
  reveal();
  sync();
})();
