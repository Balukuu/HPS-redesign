// Active menu item, sticky header, mobile menu and the "Easy read" setting.
const root = document.documentElement;
const path = location.pathname.replace(/index\.html$/, '');
document.querySelectorAll('[data-menu] a').forEach((a) => {
  const here = a.pathname === '/' ? path === '/' : path.startsWith(a.pathname) || (a.pathname === '/news/' && path.startsWith('/events/'));
  if (here) a.setAttribute('aria-current', path === a.pathname ? 'page' : 'true');
});

const head = document.querySelector('.head');
const stick = () => head.classList.toggle('glass', scrollY > 24);
addEventListener('scroll', stick, { passive: true });
stick();

// <dialog> keeps keyboard focus inside, closes with Escape and returns focus to the button.
const menu = document.getElementById('menu');
const burger = document.querySelector('.burger');
burger?.addEventListener('click', () => { menu.showModal(); burger.setAttribute('aria-expanded', 'true'); });
menu?.addEventListener('close', () => { burger.setAttribute('aria-expanded', 'false'); burger.focus(); });
menu?.addEventListener('click', (e) => { if (e.target.closest('.close, a')) menu.close(); });
matchMedia('(min-width: 78.01rem)').addEventListener('change', (e) => { if (e.matches && menu?.open) menu.close(); });

const KEY = 'hps-easy-read';
const buttons = document.querySelectorAll('.easy');
const apply = (on) => {
  root.classList.toggle('easyread', on);
  buttons.forEach((b) => b.setAttribute('aria-pressed', on));
};
let saved = false;
try { saved = localStorage.getItem(KEY) === '1'; } catch { /* private mode: the setting lasts for this page */ }
apply(saved);
buttons.forEach((b) => b.addEventListener('click', () => {
  const on = !root.classList.contains('easyread');
  apply(on);
  try { localStorage.setItem(KEY, on ? '1' : '0'); } catch { /* as above */ }
}));
