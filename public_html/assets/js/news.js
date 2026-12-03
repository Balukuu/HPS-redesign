// News list, latest news, single article and events, all from the JSON files in /data/.
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const $ = (s) => document.querySelector(s);
const load = async (f) => {
  const r = await fetch(`/data/${f}.json`, { cache: 'no-cache' });
  if (!r.ok) throw new Error(`${f}: ${r.status}`);
  return r.json();
};
const day = (d, o = { day: 'numeric', month: 'long', year: 'numeric' }) => new Date(`${d}T12:00`).toLocaleDateString('en-GB', o);
const when = (d) => (d ? `<time datetime="${esc(d)}">${day(d)}</time>` : '<span class="confirm">[TO CONFIRM: date]</span>');
const art = (n) => (n.image
  ? `<div class="ring"><img src="${esc(n.image)}" alt="${esc(n.imageAlt)}" width="240" height="240" loading="lazy" decoding="async"></div>`
  : '<div class="ring blank" aria-hidden="true"><svg class="i"><use href="/assets/icons/icons.svg#book"/></svg></div>');
const card = (n) => `<li><article class="card ncard lift"><div class="art">${art(n)}</div><div class="txt"><p class="meta">${esc(n.category)} · ${when(n.date)}</p><h3><a href="/news/${encodeURIComponent(n.slug)}/">${esc(n.title)}</a></h3><p>${esc(n.summary)}</p></div></article></li>`;
const sorted = (list) => [...list].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
const oops = (el, what) => { el.innerHTML = `<li class="empty">${what} could not be loaded. Check your connection, then reload the page.</li>`; };

/* ---------- News ---------- */
const latest = $('[data-latest]');
const list = $('[data-news]');
const article = $('[data-article]');
if (latest || list || article) {
  try {
    const all = sorted(await load('news'));
    if (latest) latest.innerHTML = all.slice(0, 3).map(card).join('');
    if (list) {
      const PAGE = 6;
      let filter = 'All';
      let n = PAGE;
      const more = $('[data-more]');
      const draw = () => {
        const hit = filter === 'All' ? all : all.filter((x) => x.category === filter);
        list.innerHTML = hit.slice(0, n).map(card).join('') || '<li class="empty">No stories here yet. Choose another topic.</li>';
        more.hidden = hit.length <= n;
        $('[data-news-count]').textContent = `Showing ${Math.min(n, hit.length)} of ${hit.length} stories`;
      };
      draw();
      $('[data-filters]').hidden = false;
      $('[data-filters]').addEventListener('click', (e) => {
        const b = e.target.closest('button');
        if (!b) return;
        $('[data-filters]').querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b));
        filter = b.dataset.f;
        n = PAGE;
        draw();
      });
      more.addEventListener('click', () => {
        const first = n;
        n += PAGE;
        draw();
        list.children[first]?.querySelector('a')?.focus();
      });
    }
    if (article) {
      const item = all.find((x) => x.slug === new URLSearchParams(location.search).get('slug'));
      if (item) {
        document.title = `${item.title} | Hill Preparatory School`;
        $('h1').textContent = item.title;
        article.innerHTML = `<p class="meta">${esc(item.category)} · ${when(item.date)}</p>${item.image ? `<div class="photo"><img src="${esc(item.image)}" alt="${esc(item.imageAlt)}"></div>` : ''}${item.body.map((p) => `<p>${esc(p)}</p>`).join('')}<p><a href="/news/">All news</a></p>`;
      } else {
        $('h1').textContent = 'Story not found';
        article.innerHTML = '<p>This story is not on the list any more.</p><p><a href="/news/">See all news</a></p>';
      }
    }
  } catch {
    [latest, list, article].forEach((el) => { if (el) oops(el, 'The news'); });
  }
}

/* ---------- Events ---------- */
const boxes = document.querySelectorAll('[data-events]');
if (boxes.length) {
  try {
    const d = new Date();
    const now = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const all = (await load('events')).filter((e) => (e.endDate || e.date) >= now).sort((a, b) => a.date.localeCompare(b.date));
    boxes.forEach((box) => {
      const only = box.dataset.types?.split('|');
      const hit = all.filter((e) => !only || only.includes(e.type)).slice(0, +box.dataset.max || 50);
      box.innerHTML = hit.map((e) => `<li><div class="tile" aria-hidden="true"><b>${+e.date.slice(8)}</b>${day(e.date, { month: 'short' })}</div><div><h3>${esc(e.title)}</h3><p class="meta">${esc(e.type)} · ${when(e.date)}${e.endDate ? ` to ${when(e.endDate)}` : ''}${e.start ? `, ${esc(e.start)}${e.end ? `–${esc(e.end)}` : ''}` : ''}${e.place ? ` · ${esc(e.place)}` : ''}</p><button type="button" class="link" data-ics="${all.indexOf(e)}">Add to calendar<span class="vh">: ${esc(e.title)}</span></button></div></li>`).join('')
        || '<li class="empty">No dates are published yet. <span class="confirm">[TO CONFIRM: term dates and events]</span> Call the school or sign up for parent updates to hear first.</li>';
      box.addEventListener('click', (ev) => { const b = ev.target.closest('[data-ics]'); if (b) ics(all[+b.dataset.ics]); });
    });
    if (all.length && document.body.dataset.schema === 'events') {
      const s = document.createElement('script');
      s.type = 'application/ld+json';
      s.textContent = JSON.stringify(all.map((e) => ({
        '@context': 'https://schema.org', '@type': 'Event', name: e.title,
        startDate: e.start ? `${e.date}T${e.start}:00+03:00` : e.date,
        ...(e.end || e.endDate ? { endDate: e.end ? `${e.endDate || e.date}T${e.end}:00+03:00` : e.endDate } : {}),
        eventStatus: 'https://schema.org/EventScheduled',
        location: { '@type': 'Place', name: e.place || 'Hill Preparatory School', address: 'Naguru, Kampala, Uganda' },
        organizer: { '@type': 'ElementarySchool', name: 'Hill Preparatory School', url: 'https://hillprepschool.ac.ug/' },
      })));
      document.head.append(s);
    }
  } catch {
    boxes.forEach((b) => oops(b, 'The events'));
  }
}

// Builds a calendar file. Uganda is UTC+3 all year, so times are converted to UTC.
function ics(e) {
  const pad = (n) => String(n).padStart(2, '0');
  const plain = (d) => d.replaceAll('-', '');
  const utc = (d, t) => `${new Date(`${d}T${t}:00+03:00`).toISOString().replace(/[-:]|\.\d{3}/g, '')}`;
  const after = (d) => { const x = new Date(`${d}T12:00`); x.setDate(x.getDate() + 1); return `${x.getFullYear()}${pad(x.getMonth() + 1)}${pad(x.getDate())}`; };
  const t = (s) => String(s || '').replace(/([\\;,])/g, '\\$1').replace(/\n/g, '\\n');
  const times = e.start
    ? [`DTSTART:${utc(e.date, e.start)}`, ...(e.end ? [`DTEND:${utc(e.endDate || e.date, e.end)}`] : [])]
    : [`DTSTART;VALUE=DATE:${plain(e.date)}`, `DTEND;VALUE=DATE:${after(e.endDate || e.date)}`];
  const file = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Hill Preparatory School//Events//EN', 'BEGIN:VEVENT',
    `UID:${plain(e.date)}-${e.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}@hillprepschool.ac.ug`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d{3}/g, '')}`, ...times,
    `SUMMARY:${t(e.title)}`, `LOCATION:${t(e.place || 'Hill Preparatory School, Naguru')}`, 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([file], { type: 'text/calendar' }));
  a.download = 'hill-prep-event.ics';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
