// Google's map loads only after the visitor asks for it.
import { SITE } from './site-config.js';
document.querySelectorAll('[data-map]').forEach((b) => b.addEventListener('click', () => {
  const box = b.closest('.map');
  const f = document.createElement('iframe');
  f.title = `Map showing ${SITE.name}, Naguru`;
  f.src = `https://www.google.com/maps?output=embed&q=${encodeURIComponent(`${SITE.name}, ${SITE.address}`)}`;
  f.referrerPolicy = 'strict-origin-when-cross-origin';
  f.tabIndex = 0;
  box.classList.add('on');
  box.replaceChildren(f);
  f.focus();
}));
