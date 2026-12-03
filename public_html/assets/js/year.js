// Current year in the footer, and the school's age worked out from its founding year.
import { SITE } from './site-config.js';
const now = new Date().getFullYear();
document.querySelectorAll('[data-year]').forEach((el) => { el.textContent = now; });
document.querySelectorAll('[data-age]').forEach((el) => { el.textContent = now - SITE.founded; });
