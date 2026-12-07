const sidebar = document.querySelector('.sidebar');
const toggle = document.querySelector('.toc-toggle');
const closer = document.querySelector('.close-menu');
const scrim = document.querySelector('.scrim');
const area = document.querySelector('.reading-area');
const mobile = matchMedia('(max-width: 960px)');
let menuOpen = false;

function setMenu(open, restoreFocus = true) {
  menuOpen = open && mobile.matches;
  sidebar.classList.toggle('is-open', menuOpen);
  document.body.classList.toggle('menu-open', menuOpen);
  toggle.setAttribute('aria-expanded', String(menuOpen));
  scrim.hidden = !menuOpen;
  area.inert = menuOpen;
  sidebar.inert = mobile.matches && !menuOpen;
  if (menuOpen) closer.focus();
  else if (restoreFocus && mobile.matches) toggle.focus();
}
toggle.addEventListener('click', () => setMenu(!menuOpen));
closer.addEventListener('click', () => setMenu(false));
scrim.addEventListener('click', () => setMenu(false));
mobile.addEventListener('change', () => setMenu(false, false));
setMenu(false, false);
sidebar.querySelectorAll('a[href^="#"]').forEach((link) => link.addEventListener('click', () => {
  if (mobile.matches) setMenu(false, false);
}));
document.addEventListener('keydown', (event) => {
  if (!menuOpen) return;
  if (event.key === 'Escape') setMenu(false);
  if (event.key === 'Tab') {
    const focusable = [...sidebar.querySelectorAll('button, a[href]')].filter((node) => node.getClientRects().length);
    const first = focusable[0];
    const last = focusable.at(-1);
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  }
});
document.querySelector('.print-button').addEventListener('click', () => window.print());

const headings = [...document.querySelectorAll('article h2')];
const currentLabel = document.querySelector('.current-chapter');
const progress = document.querySelector('.progress-fill');
const toc = document.querySelector('.toc');
let currentID = '';
let requested = false;
function updateReadingState() {
  requested = false;
  const scrollable = document.documentElement.scrollHeight - innerHeight;
  progress.style.transform = `scaleX(${scrollable > 0 ? Math.min(1, Math.max(0, scrollY / scrollable)) : 1})`;
  const current = headings.findLast((heading) => heading.getBoundingClientRect().top <= 120) || headings[0];
  if (current.id === currentID) return;
  currentID = current.id;
  currentLabel.textContent = current.textContent;
  sidebar.querySelectorAll('.toc-chapter').forEach((item) => {
    const active = item.dataset.chapter === currentID;
    item.classList.toggle('is-current', active);
    const link = item.querySelector('.chapter-link');
    if (active) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
  const activeLink = sidebar.querySelector(`[data-chapter="${currentID}"] > a`);
  if (!menuOpen && activeLink) {
    const linkBounds = activeLink.getBoundingClientRect();
    const tocBounds = toc.getBoundingClientRect();
    if (linkBounds.top < tocBounds.top || linkBounds.bottom > tocBounds.bottom) {
      toc.scrollTop += linkBounds.top - tocBounds.top - 16;
    }
  }
}
function requestReadingUpdate() {
  if (!requested) { requested = true; requestAnimationFrame(updateReadingState); }
}
addEventListener('scroll', requestReadingUpdate, { passive: true });
addEventListener('resize', requestReadingUpdate, { passive: true });
addEventListener('load', requestReadingUpdate);
updateReadingState();
