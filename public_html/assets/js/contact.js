// Fills every data- contact placeholder from site-config.js.
import { SITE } from './site-config.js';

export function fillContacts(root = document) {
  const each = (sel, fn) => root.querySelectorAll(sel).forEach(fn);
  const text = (el, t) => { if (!el.textContent.trim()) el.textContent = t; };
  each('[data-phone]', (el) => {
    const n = SITE.phones[+el.dataset.phone || 0];
    if (!n) { (el.closest('li') || el).hidden = true; return; }
    el.href = `tel:${n.replace(/[^\d+]/g, '')}`;
    text(el, n);
  });
  each('[data-whatsapp]', (el) => { el.href = `https://wa.me/${SITE.whatsapp}`; text(el, 'WhatsApp'); });
  each('[data-email]', (el) => { el.href = `mailto:${SITE.email}`; text(el, SITE.email); });
  each('[data-site]', (el) => {
    const v = String(SITE[el.dataset.site] ?? '');
    el.textContent = v;
    el.classList.toggle('confirm', v.startsWith('[TO CONFIRM'));
  });
  each('[data-social]', (el) => {
    const url = SITE.social[el.dataset.social] || '';
    if (url.startsWith('https://')) el.href = url; else (el.closest('li') || el).hidden = true;
  });
}
fillContacts();
