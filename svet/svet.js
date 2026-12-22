(() => {
  'use strict';
  const all = (selector, root = document) => [...root.querySelectorAll(selector)];
  const by = id => document.getElementById(id);
  const icon = (button, name) => button.querySelector('use').setAttribute('href', '#' + name);
  function choose(buttons, items, key, getId, selected) {
    const apply = id => {
      buttons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset[key] === id)));
      items.forEach(el => {el.hidden = getId(el) !== id;});
    };
    buttons.forEach(b => b.addEventListener('click', () => apply(b.dataset[key])));
    apply(selected);
  }
  choose(all('[data-os]'), all('[data-tips]'), 'os', el => el.dataset.tips, /Macintosh|Mac OS X/.test(navigator.userAgent) ? 'mac' : 'win');
  const current = all('.panel').find(panel => '#' + panel.id === location.hash);
  choose(all('[data-for]'), all('.panel'), 'for', el => el.id, current ? current.id : 'light');
  for (const button of all('.before')) {
    button.addEventListener('click', () => {
      const shown = button.closest('.sample').classList.toggle('show');
      button.setAttribute('aria-pressed', String(shown));
      button.textContent = shown ? 'Показать эффект' : 'Показать исходник';
    });
  }
  const status = document.querySelector('.feedback');
  let toastTimer;
  function notify(message) {
    clearTimeout(toastTimer);
    status.textContent = message;
    toastTimer = setTimeout(() => {status.textContent = '';}, 2900);
  }
  for (const b of all('[data-copy]')) {
    let timer;
    const label=b.querySelector('span').textContent;
    b.addEventListener('click', async () => {
      const text = by(b.dataset.copy);
      let copied = false;
      try {
        await navigator.clipboard.writeText(text.textContent.trim());
        copied = true;
      } catch {
        if (text.id === 'address') text.hidden = false;
        const sel = getSelection(), range = document.createRange();
        range.selectNodeContents(text);
        sel.removeAllRanges();
        sel.addRange(range);
        try {copied = document.execCommand('copy');} catch {}
        if (copied) {sel.removeAllRanges(); if(text.id==='address') text.hidden=true;}
      }
      if (!copied) {notify('Текст выделен. Выбери «Скопировать» в меню.'); return;}
      clearTimeout(timer);
      icon(b, 'tick');
      b.querySelector('span').textContent = 'Скопировано';
      notify(text.id === 'address' ? 'Ссылка скопирована. Отправь её себе в мессенджере.' : 'Команда скопирована. Вставь её в Codex.');
      timer = setTimeout(() => {
        icon(b, 'copy');
        b.querySelector('span').textContent = label;
      }, 2600);
    });
  }
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  for (const box of all('.player')) {
    const video = box.querySelector('video');
    const play = box.querySelector('.play');
    const sound = box.querySelector('.mute');
    const track = box.querySelector('input');
    const replay = box.querySelector('.again');
    let held = reduce, visible = false, dragging = false;
    const run = () => {video.play().catch(() => {update();});};
    function update() {
      icon(play, video.paused ? 'play' : 'pause');
      play.setAttribute('aria-label', video.paused ? 'Воспроизвести' : 'Пауза');
      icon(sound, video.muted ? 'mute' : 'sound');
      sound.setAttribute('aria-label', video.muted ? 'Включить звук' : 'Выключить звук');
      if (!dragging && video.duration) track.value = 1000 * video.currentTime / video.duration;
      track.style.setProperty('--v', (Number(track.value)/10) + '%');
      track.setAttribute('aria-valuetext', video.currentTime.toFixed(1) + ' сек.');
    }
    function toggle() {
      if (video.paused) {held = false; run();}
      else {held = true; video.pause();}
    }
    play.addEventListener('click', toggle);
    video.addEventListener('click', toggle);
    sound.addEventListener('click', () => {
      video.muted = !video.muted;
      if (!video.muted) {held = false;video.currentTime = 0;run();}
      update();
    });
    replay.addEventListener('click', () => {held = false;video.currentTime = 0;run();});
    function seek() {
      held = true;
      video.pause();
      if (video.duration) video.currentTime = Math.max(0,video.duration-.035) * Number(track.value)/1000;
      else {
        video.addEventListener('loadedmetadata', seek, {once:true});
        video.preload = 'metadata';
      }
      update();
    }
    track.addEventListener('pointerdown', () => {dragging=true;held=true;video.pause();});
    for (const type of ['pointerup','pointercancel','lostpointercapture','blur']) track.addEventListener(type, () => {dragging=false;});
    track.addEventListener('input', seek);
    for (const type of ['play','pause','volumechange','loadedmetadata','timeupdate','seeked']) video.addEventListener(type,update);
    const refresh = () => {
      if (!visible || document.hidden) {video.pause();}
      else if (!held && !dragging) run();
    };
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => {
        visible = entry.intersectionRatio >= .25;
        if (visible && video.preload === 'none') video.preload = 'metadata';
        refresh();
      }, {threshold:[0,.25]}).observe(box);
      document.addEventListener('visibilitychange',refresh);
    } else {video.preload = 'metadata';}
    video.controls = false;
    update();
  }
  document.documentElement.classList.add('enhanced');
  if ('IntersectionObserver' in window) {
    const ticks = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {entry.target.classList.add('in');ticks.disconnect();}
    });
    ticks.observe(document.querySelector('.benefits'));
  }
})();
