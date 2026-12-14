// Ordinary page behaviour. Works even if 3D does not.
const bar = document.querySelector('.filter');
if (bar) { bar.hidden = false; const items = [...document.querySelectorAll('.pubs li')], count = document.querySelector('.count');
  const show = f => { let n = 0; for (const li of items) { const on = f === 'all' || li.dataset.f.split(' ').includes(f); li.hidden = !on; n += on; } for (const b of bar.children) b.setAttribute('aria-pressed', b.dataset.f === f); count.textContent = n === 1 ? '1 paper' : n + ' papers'; };
  bar.addEventListener('click', e => { const b = e.target.closest('button'); if (b) show(b.dataset.f); }); show('all'); }
const menu = document.querySelector('.menu'); menu.addEventListener('click', e => { if (e.target.closest('a')) menu.open = false; });
addEventListener('keydown', e => { if (e.key === 'Escape' && menu.open) { menu.open = false; menu.querySelector('summary').focus(); } });
const page = document.getElementById('page'), root = document.documentElement; let q = 0;
const solid = () => { q = 0; root.classList.toggle('solid', page.getBoundingClientRect().top < 70); }; addEventListener('scroll', () => q ||= requestAnimationFrame(solid), { passive: true }); solid();

// REVEALS: each section opens the way the first page did, from its red line. Text stays readable if this file never runs.
window.__page = true;
if (matchMedia('(prefers-reduced-motion:reduce)').matches || !window.IntersectionObserver) root.classList.remove('anim');
else { const parts = document.querySelectorAll('.sec,.sec>h2,.pic,.who,.team li,.pubs li,.empty,.three>div,footer .call,.fnav,.legal');
  const back = root.classList.contains('wait'), t0 = performance.now();   // after a reload, what was already on screen does not enter again
  const eye = new IntersectionObserver(list => { let n = 0; const now = back && performance.now() - t0 < 1200; for (const e of list) if (e.isIntersecting || e.boundingClientRect.top < 0) { e.target.style.setProperty('--i', e.isIntersecting ? n++ : 0); e.target.classList.toggle('now', now); e.target.classList.add('in'); eye.unobserve(e.target); } }, { rootMargin: '0px 0px -9% 0px' });
  parts.forEach(p => { p.classList.add('rv'); eye.observe(p); }); document.addEventListener('focusin', e => e.target.closest('.rv')?.classList.add('in')); addEventListener('beforeprint', () => parts.forEach(p => p.classList.add('in'))); }
