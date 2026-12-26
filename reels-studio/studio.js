(() => {
  const groups = [...document.querySelectorAll('button[data-group]')];
  function choose(button) {
    for (const it of groups) {
      if (it.dataset.group !== button.dataset.group) continue;
      const selected = it === button;
      it.setAttribute('aria-pressed', String(selected));
      document.getElementById(it.getAttribute('aria-controls')).hidden = !selected;
    }
  }
  for (const btn of groups) {
    btn.addEventListener('click', () => choose(btn));
    if (btn.getAttribute('aria-pressed') === 'true') choose(btn);
  }
  if (/Mac/i.test(navigator.platform) && navigator.maxTouchPoints < 2) {
    choose(groups.find(item => item.getAttribute('aria-controls') === 'mac'));
  }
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
          tell('Текст выделен. Выбери «Копировать» в меню или нажми Ctrl + C / ⌘ + C.');
          return;
        }
      }
      clearTimeout(reset);
      button.classList.add('done');
      button.querySelector('span').textContent = 'Скопировано';
      button.querySelector('use').setAttribute('href','#tick');
      tell('Промпт скопирован. Вставь его в чат Codex.');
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
  const before = document.querySelector('.side0');
  const adapt = () => before.parentElement.style.setProperty('--split', before.offsetHeight+'px');
  if (typeof ResizeObserver === 'function') new ResizeObserver(adapt).observe(before);
  function reveal() {
    const id = location.hash.slice(1);
    const btn = groups.find(it => it.getAttribute('aria-controls') === id);
    if (btn) {
      choose(btn);
      document.getElementById(id).scrollIntoView();
    }
  }
  document.documentElement.classList.add('js');
  addEventListener('hashchange', reveal);
  addEventListener('scroll', sync, {passive:true});
  addEventListener('resize', () => {sync();adapt();});
  adapt();
  reveal();
  sync();
})();
