// Filterable gallery from data/gallery.json, with a keyboard-friendly lightbox.
const grid = document.querySelector('[data-gallery]');
const lb = document.querySelector('.lb');
const chips = document.querySelector('[data-filters]');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
let shown = [];
let at = 0;
let opener = null;

function open(i) {
  at = (i + shown.length) % shown.length;
  const p = shown[at];
  const img = lb.querySelector('img');
  img.src = p.full;
  img.alt = p.alt;
  lb.querySelector('[data-cap]').textContent = p.alt;
  lb.querySelector('[data-num]').textContent = `Photo ${at + 1} of ${shown.length}`;
  if (!lb.open) lb.showModal();
}
function draw(all, f) {
  shown = f === 'All' ? all : all.filter((p) => p.categories.includes(f));
  grid.innerHTML = shown.map((p, i) => `<li><button type="button" data-i="${i}" aria-label="Open photo: ${esc(p.alt)}"><img src="${esc(p.thumb)}" alt="" width="480" height="360" loading="${i < 4 ? 'eager' : 'lazy'}" decoding="async"></button></li>`).join('')
    || '<li class="empty">No photos here yet. <span class="confirm">[TO CONFIRM: photos from the school]</span></li>';
  document.querySelector('[data-count-shown]').textContent = `${shown.length} ${shown.length === 1 ? 'photo' : 'photos'}`;
}
if (grid) {
  try {
    const r = await fetch('/data/gallery.json', { cache: 'no-cache' });
    if (!r.ok) throw new Error(r.status);
    const all = await r.json();
    draw(all, 'All');
    chips.hidden = false;
    chips.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      chips.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b));
      draw(all, b.dataset.f);
    });
  } catch {
    grid.innerHTML = '<li class="empty">The photos could not be loaded. Check your connection, then reload the page.</li>';
  }
  grid.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) { opener = b; open(+b.dataset.i); } });
  lb.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    if (b.dataset.act === 'close') lb.close(); else open(at + (b.dataset.act === 'next' ? 1 : -1));
  });
  lb.addEventListener('close', () => opener?.focus());
  lb.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') open(at + 1);
    if (e.key === 'ArrowLeft') open(at - 1);
  });
}
