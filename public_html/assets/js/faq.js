// <details> works on its own. This opens a question when the address points to it, e.g. /admissions/#faq-transport
const open = () => {
  const el = location.hash && document.getElementById(location.hash.slice(1));
  if (el?.tagName === 'DETAILS') { el.open = true; el.scrollIntoView(); }
};
addEventListener('hashchange', open);
open();
