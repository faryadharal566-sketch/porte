(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Admin se add kiye hue projects
  const first = document.querySelector('#projects h3');
  const sample = first && first.closest('.card, .reveal');
  if (sample) fetch('/api/projects').then((r) => (r.ok ? r.json() : [])).then((list) => list.forEach((p) => {
    const card = document.createElement(sample.tagName); card.className = sample.className.replace(/\bin\b/, '') + ' in';
    const h = document.createElement('h3'), d = document.createElement('p'); h.textContent = p.title; d.textContent = p.description; card.append(h, d);
    if (p.link) { const a = document.createElement('a'); a.href = p.link; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'View project'; card.append(a); }
    sample.parentElement.append(card);
  })).catch(() => {});
  if (still) return;
  // Day / night: gol phailta hua animation
  const btn = document.querySelector('#theme'), swap = btn.onclick;
  btn.onclick = (e) => {
    if (!document.startViewTransition) return swap();
    const x = e.clientX, y = e.clientY, r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    document.startViewTransition(swap).ready.then(() => document.documentElement.animate(
      { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] }, { duration: 700, easing: 'ease-in-out', pseudoElement: '::view-transition-new(root)' }));
  };
  // Headings slide, magnetic buttons, click ripple
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.animate([{ opacity: 0, letterSpacing: '.3em', filter: 'blur(8px)' }, { opacity: 1, letterSpacing: 'normal', filter: 'blur(0)' }], 900); io.unobserve(e.target); } }));
  document.querySelectorAll('h2').forEach((h) => io.observe(h));
  document.querySelectorAll('.btn').forEach((b) => {
    b.addEventListener('mousemove', (e) => { const r = b.getBoundingClientRect(); b.style.translate = `${(e.clientX - r.left - r.width / 2) * .2}px ${(e.clientY - r.top - r.height / 2) * .3}px`; });
    b.addEventListener('mouseleave', () => (b.style.translate = ''));
  });
  addEventListener('click', (e) => {
    const s = document.createElement('i'); s.style.cssText = `position:fixed;left:${e.clientX - 15}px;top:${e.clientY - 15}px;width:30px;height:30px;border:2px solid #3ee6d0;border-radius:50%;pointer-events:none;z-index:9999`;
    document.body.append(s); s.animate({ transform: ['scale(0)', 'scale(2.5)'], opacity: [1, 0] }, 500).onfinish = () => s.remove();
  });
})();
