// All form behaviour: checks, steps, uploads, sending and messages.
import { SITE } from './site-config.js';
import { fillContacts } from './contact.js';

const MAX = 5 * 1024 * 1024;
const TYPES = { pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png' };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const today = () => iso(new Date());

const SUCCESS = {
  apply: ['Application received', 'We will call you within 3 working days to arrange an assessment visit. <span class="confirm">[TO CONFIRM: timing]</span>'],
  visit: ['Request received', 'This is a request, not a booking yet. The school will call or WhatsApp you to agree the date and time.'],
  pledge: ['Thank you', 'Our team will contact you within 2 working days to agree the details.'],
  volunteer: ['Application received', 'Thank you for offering your time. The school will contact you about the next step.'],
  contact: ['Message sent', 'Thank you for writing to us. The school will reply to you.'],
  updates: ['You are signed up', 'We will send you term dates, events and reminders.'],
};

/* ---------- Checking one field ---------- */
const wrap = (el) => el.closest('.f');
const visible = (el) => !el.closest('.f[hidden]');
const named = (form) => [...form.elements].filter((e) => e.name && e.type !== 'hidden' && e.name !== 'website' && e.type !== 'submit');
const labelOf = (el) => wrap(el)?.dataset.label || el.name;

function problem(el, form) {
  if (!visible(el)) return '';
  const v = el.value.trim();
  const label = labelOf(el);
  if (el.type === 'checkbox') return el.required && !el.checked ? (wrap(el).dataset.msg || 'Tick this box to continue.') : '';
  if (el.type === 'radio') return el.required && !form.querySelector(`[name="${el.name}"]:checked`) ? `Choose an option for “${label}”.` : '';
  if (el.type === 'file') {
    const files = [...el.files];
    if (files.length > 3) return 'Choose 3 files at most.';
    const wrong = files.find((f) => !(f.name.split('.').pop().toLowerCase() in TYPES));
    if (wrong) return `“${wrong.name}” is not a PDF, JPG or PNG.`;
    const large = files.find((f) => f.size > MAX);
    return large ? `“${large.name}” is larger than 5 MB.` : '';
  }
  if (form.dataset.form === 'updates' && el.name === 'whatsapp' && !v && !form.elements.email.value.trim()) return 'Enter a WhatsApp number or an email address.';
  if (!v) return el.required ? (el.tagName === 'SELECT' ? `Choose an option for “${label}”.` : `Fill in “${label}”.`) : '';
  if (el.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return 'Enter an email address like name@example.com.';
  if (el.type === 'tel' && (!/^\+?[\d\s()-]{9,20}$/.test(v) || v.replace(/\D/g, '').length < 9)) return 'Enter a phone number like 0772 000000.';
  if (el.name === 'child_dob' && v >= today()) return 'Enter a date of birth in the past.';
  if (el.name === 'date') {
    if (v <= today()) return 'Choose a date after today.';
    if ([0, 6].includes(new Date(`${v}T12:00`).getDay())) return 'Choose a weekday, Monday to Friday.';
  }
  return '';
}

function show(el, text) {
  const box = wrap(el)?.querySelector('.err');
  if (!box) return;
  box.textContent = text;
  wrap(el).querySelectorAll('input, select, textarea').forEach((x) => {
    if (x.name !== el.name) return;
    if (text) x.setAttribute('aria-invalid', 'true'); else x.removeAttribute('aria-invalid');
  });
}

/** Checks every field inside `scope`. Returns the first field of each failing group. */
function check(form, scope) {
  const bad = new Map();
  for (const el of named(form)) {
    if (!scope.contains(el) || bad.has(el.name)) continue;
    const text = problem(el, form);
    show(el, text);
    if (text) bad.set(el.name, [el, text]);
  }
  return [...bad.values()];
}

function summarise(form, bad) {
  form.querySelector('.summary')?.remove();
  if (!bad.length) return;
  const box = document.createElement('div');
  box.className = 'summary';
  box.tabIndex = -1;
  box.setAttribute('role', 'alert');
  box.innerHTML = `<p><strong>${bad.length === 1 ? 'One answer needs' : `${bad.length} answers need`} attention</strong></p><ul>${bad.map(([el, t]) => `<li><a href="#${el.id}">${esc(t)}</a></li>`).join('')}</ul>`;
  box.addEventListener('click', (e) => {
    const a = e.target.closest('a');
    if (!a) return;
    e.preventDefault();
    document.getElementById(a.hash.slice(1))?.focus();
  });
  form.querySelector('.status').before(box);
  box.focus();
}

/* ---------- Sending ---------- */
async function getToken() {
  const r = await fetch(`${SITE.forms.endpoint}?token`, { credentials: 'same-origin', cache: 'no-store' });
  const j = await r.json();
  if (!r.ok || !j.ok) throw new Error('token');
  return j.token;
}

function fail(form, text) {
  const box = form.querySelector('.status');
  box.innerHTML = `<div class="fail" tabindex="-1"><p><strong>Your message has not been sent.</strong></p><p>${esc(text)}</p><p>Your answers are still here, so you can try again. Or reach us now: <a data-phone="0"></a> or <a data-whatsapp>WhatsApp</a>.</p></div>`;
  fillContacts(box);
  box.firstElementChild.focus();
}

function succeed(form, kind, reply) {
  const [title, next] = SUCCESS[kind];
  const done = document.createElement('div');
  done.className = 'ok';
  done.tabIndex = -1;
  done.setAttribute('role', 'status');
  done.innerHTML = `<svg class="i" aria-hidden="true"><use href="/assets/icons/icons.svg#check"/></svg><h3>${title}</h3>${
    reply.reference ? `<p>Your reference number is</p><p class="ref">${esc(reply.reference)}</p>` : ''}<p>${next}</p>${
    reply.confirmation ? '<p>We have also sent a confirmation to your email.</p>' : ''}`;
  form.replaceWith(done);
  done.focus();
  done.scrollIntoView({ block: 'center' });
}

function setup(form) {
  const kind = form.dataset.form;
  const steps = [...form.querySelectorAll('[data-step]')];
  const send = form.querySelector('[type=submit]');
  const label = send.innerHTML;
  let step = 0;
  let token = null;
  let started = 0;

  form.noValidate = true;
  const begin = () => {
    if (token) return;
    started = Date.now();
    token = getToken().catch(() => { token = null; return null; });
  };
  form.addEventListener('focusin', begin);

  form.addEventListener('focusout', (e) => {
    const el = e.target;
    // Wait until the person has typed something, or has already been told about this field.
    if (el.name && el.name !== 'website' && el.type !== 'radio' && (el.value || el.getAttribute('aria-invalid'))) show(el, problem(el, form));
  });
  form.addEventListener('change', (e) => {
    const el = e.target;
    if (el.getAttribute('aria-invalid') || ['file', 'radio'].includes(el.type)) show(el, problem(el, form));
    sync();
  });

  // Fields that depend on another answer
  function sync() {
    const get = (n) => form.elements[n];
    if (get('same_whatsapp')) wrap(get('whatsapp')).hidden = get('same_whatsapp').checked;
    if (get('needs_details')) wrap(get('needs_details')).hidden = form.querySelector('[name=needs]:checked')?.value !== 'Yes';
    if (get('institution')) {
      const student = form.querySelector('[name=volunteer_type]:checked')?.value === 'Student teacher';
      wrap(get('institution')).hidden = !student;
      get('institution').required = student;
    }
  }
  sync();

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  if (form.elements.date) form.elements.date.min = iso(tomorrow);
  if (form.elements.child_dob) form.elements.child_dob.max = today();

  // Upload area
  const drop = form.querySelector('.drop');
  if (drop) {
    const input = drop.querySelector('input');
    const list = drop.querySelector('[data-files]');
    const names = () => { list.textContent = input.files.length ? `Chosen: ${[...input.files].map((f) => f.name).join(', ')}` : ''; };
    for (const n of ['dragenter', 'dragover']) drop.addEventListener(n, (e) => { e.preventDefault(); drop.classList.add('over'); });
    for (const n of ['dragleave', 'drop']) drop.addEventListener(n, (e) => { e.preventDefault(); drop.classList.remove('over'); });
    drop.addEventListener('drop', (e) => {
      input.files = e.dataTransfer.files;
      input.dispatchEvent(new Event('change', { bubbles: true }));
    });
    input.addEventListener('change', names);
  }

  /* ---------- Steps ---------- */
  function review() {
    const box = form.querySelector('.review');
    box.innerHTML = steps.slice(0, -1).map((s, i) => {
      const seen = new Set();
      const rows = named(form).filter((el) => s.contains(el) && visible(el) && !seen.has(el.name) && seen.add(el.name)).map((el) => {
        let v = el.value;
        if (el.type === 'radio') v = form.querySelector(`[name="${el.name}"]:checked`)?.value || '';
        if (el.type === 'checkbox') v = el.checked ? 'Yes' : '';
        if (el.type === 'file') v = [...el.files].map((f) => f.name).join(', ');
        return v ? `<dt>${esc(labelOf(el))}</dt><dd>${esc(v)}</dd>` : '';
      }).join('');
      return `<section><div class="r"><h4>${esc(s.dataset.step)}</h4><button type="button" class="link" data-go="${i}">Edit<span class="vh"> ${esc(s.dataset.step)}</span></button></div><dl>${rows || '<dt>No answers given</dt>'}</dl></section>`;
    }).join('');
  }
  function go(n, focus = true) {
    step = n;
    steps.forEach((s, i) => { s.hidden = i !== n; });
    form.querySelectorAll('.prog i').forEach((b, i) => b.classList.toggle('on', i <= n));
    form.querySelector('[data-now]').textContent = `Step ${n + 1} of ${steps.length}: ${steps[n].dataset.step}`;
    form.querySelector('[data-back]').hidden = n === 0;
    form.querySelector('[data-next]').hidden = n === steps.length - 1;
    send.hidden = n !== steps.length - 1;
    form.querySelector('.summary')?.remove();
    if (n === steps.length - 1) review();
    if (focus) {
      const h = steps[n].querySelector('h3');
      h.focus({ preventScroll: true });
      form.scrollIntoView({ block: 'start' });
    }
  }
  const next = () => {
    const bad = check(form, steps[step]);
    if (bad.length) summarise(form, bad); else go(step + 1);
  };
  if (steps.length) {
    go(0, false);
    form.querySelector('[data-next]').addEventListener('click', next);
    form.querySelector('[data-back]').addEventListener('click', () => go(step - 1));
    form.addEventListener('click', (e) => { const b = e.target.closest('[data-go]'); if (b) go(+b.dataset.go); });
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (send.disabled) return;
    if (steps.length && step < steps.length - 1) { next(); return; } // Enter key inside an early step
    const bad = check(form, form);
    summarise(form, bad);
    if (bad.length) {
      const where = steps.findIndex((s) => s.contains(bad[0][0]));
      if (where > -1 && where !== step) { go(where); summarise(form, bad); }
      return;
    }
    const status = form.querySelector('.status');
    status.textContent = '';
    send.disabled = true;
    send.innerHTML = '<span class="spin" aria-hidden="true"></span> Sending…';
    try {
      begin();
      const data = new FormData(form);
      data.delete('same_whatsapp');
      if (form.elements.same_whatsapp?.checked) data.set('whatsapp', data.get('phone'));
      named(form).forEach((el) => { if (!visible(el) && el.name !== 'whatsapp') data.delete(el.name); });
      data.set('form', kind);
      const post = async () => {
        data.set('token', (await token) || (await getToken()));
        await new Promise((r) => setTimeout(r, Math.max(0, 4200 - (Date.now() - started))));
        const ctl = new AbortController();
        const timer = setTimeout(() => ctl.abort(), 90000);
        const r = await fetch(SITE.forms.endpoint, { method: 'POST', body: data, credentials: 'same-origin', signal: ctl.signal });
        const j = await r.json().catch(() => ({}));
        clearTimeout(timer);
        return [r, j];
      };
      let [r, j] = await post();
      if (r.status === 403 && j.code === 'token') { // the page was open too long: get a new token and try once more
        started = Date.now();
        token = getToken();
        [r, j] = await post();
      }
      if (r.status === 200 && j.ok === true) { succeed(form, kind, j); return; }
      if (r.status === 422 && j.errors) {
        const list = Object.entries(j.errors).map(([n, t]) => [named(form).find((x) => x.name === n || x.name === `${n}[]`), t]).filter(([el]) => el);
        if (list.length) {
          const where = steps.findIndex((s) => s.contains(list[0][0]));
          if (where > -1 && where !== step) go(where);
          list.forEach(([el, t]) => show(el, t));
          summarise(form, list);
          return;
        }
      }
      fail(form, j.message || 'Our server did not respond as expected.');
    } catch {
      fail(form, 'The connection to our server failed. Check your internet connection.');
    } finally {
      send.disabled = false;
      send.innerHTML = label;
    }
  });
}

document.querySelectorAll('form[data-form]').forEach(setup);

/* ---------- Contact page: switch between message and visit request ---------- */
const tabs = document.querySelectorAll('[data-show]');
if (tabs.length) {
  const q = new URLSearchParams(location.search);
  const pick = (name) => {
    tabs.forEach((t) => t.setAttribute('aria-pressed', t.dataset.show === name));
    document.querySelectorAll('[data-pane]').forEach((p) => { p.hidden = p.dataset.pane !== name; });
  };
  tabs.forEach((t) => t.addEventListener('click', () => pick(t.dataset.show)));
  pick(q.get('form') === 'visit' ? 'visit' : 'contact');
  const set = (sel, v) => { const s = document.querySelector(sel); if (s && v && [...s.options].some((o) => o.value === v)) s.value = v; };
  set('[data-form=visit] [name=service]', q.get('service'));
  set('[data-form=contact] [name=topic]', q.get('topic'));
  if (q.get('type') === 'assessment' || q.get('service') === 'assessment') {
    const a = document.querySelector('[name=visit_type][value="Academic assessment"]');
    if (a) a.checked = true;
  }
  if (q.get('form')) document.getElementById('write')?.scrollIntoView();
}
