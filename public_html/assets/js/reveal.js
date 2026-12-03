// Content rises in once, counters count once, and the marquee can be paused.
// Without JavaScript, or with reduced motion or Easy read on, everything is simply visible.
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('easyread');

if (!calm && 'IntersectionObserver' in window) {
  const items = [...document.querySelectorAll('[data-reveal]')].filter((el) => el.getBoundingClientRect().top > innerHeight);
  const io = new IntersectionObserver((list) => list.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add('seen');
    e.target.classList.remove('wait');
    io.unobserve(e.target);
  }), { rootMargin: '0px 0px -8% 0px' });
  items.forEach((el) => { el.classList.add('wait'); io.observe(el); });

  // The final number is in the HTML. Only the digits inside <b data-count> move.
  const count = new IntersectionObserver((list) => list.forEach((e) => {
    if (!e.isIntersecting) return;
    count.unobserve(e.target);
    const el = e.target;
    const end = +el.dataset.count;
    const from = +(el.dataset.from || 0);
    const t0 = performance.now();
    const tick = (t) => {
      const k = Math.min(1, Math.max(0, (t - t0) / 900));
      el.textContent = Math.round(from + (end - from) * (1 - (1 - k) ** 3));
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }), { threshold: 0.6 });
  document.querySelectorAll('[data-count]').forEach((el) => count.observe(el));
}

document.querySelectorAll('.pause').forEach((b) => b.addEventListener('click', () => {
  const on = document.querySelector('.marquee').classList.toggle('paused');
  b.textContent = on ? 'Play the moving list' : 'Pause the moving list';
}));
