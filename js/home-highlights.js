(() => {
  const root = document.querySelector('[data-home-highlights]');
  if (!root) return;
  const slides = [...root.querySelectorAll('[data-home-slide]')];
  const dots = [...root.querySelectorAll('[data-home-dot]')];
  const controls = root.querySelector('[data-home-controls]');
  const pause = root.querySelector('[data-home-pause]');
  if (!controls || !pause || slides.length < 2 || slides.length !== dots.length) return;

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  let index = 0;
  let paused = reduce.matches;
  let hovering = false;
  let timer;

  const show = (next) => {
    index = (next + slides.length) % slides.length;
    slides.forEach((slide, i) => { slide.hidden = i !== index; });
    dots.forEach((dot, i) => {
      if (i === index) dot.setAttribute('aria-current', 'true');
      else dot.removeAttribute('aria-current');
    });
  };

  const schedule = () => {
    window.clearTimeout(timer);
    if (paused || hovering || document.hidden) return;
    timer = window.setTimeout(() => { show(index + 1); schedule(); }, 8500);
  };

  const setPaused = (next) => {
    paused = next;
    pause.textContent = paused ? pause.dataset.playLabel : pause.dataset.pauseLabel;
    schedule();
  };

  dots.forEach((dot, i) => {
    dot.addEventListener('click', () => { setPaused(true); show(i); });
    dot.addEventListener('keydown', (event) => {
      if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
      event.preventDefault();
      setPaused(true);
      show(i + (event.key === 'ArrowRight' ? 1 : -1));
      dots[index].focus();
    });
  });
  root.addEventListener('focusin', (event) => {
    if (event.target !== pause) setPaused(true);
  });
  root.addEventListener('pointerenter', (event) => {
    if (event.pointerType === 'mouse') { hovering = true; schedule(); }
  });
  root.addEventListener('pointerleave', (event) => {
    if (event.pointerType === 'mouse') { hovering = false; schedule(); }
  });
  pause.addEventListener('click', () => setPaused(!paused));
  document.addEventListener('visibilitychange', schedule);
  reduce.addEventListener?.('change', (event) => { if (event.matches) setPaused(true); });
  controls.hidden = false;
  setPaused(paused);
})();
