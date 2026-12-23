document.addEventListener('DOMContentLoaded', () => {
  const secs = ['#erp .er-cta--v12', '#mosida .dl-cta--ms', '#bugodream .dl-cta--bd', '#chumory .cm-cta--v2'].map((q) => document.querySelector(q)).filter(Boolean);
  if (!secs.length) return;
  secs.forEach((s) => s.classList.add('sub-cta-rise'));
  if (!('IntersectionObserver' in window)) { secs.forEach((s) => s.classList.add('is-up')); return; }
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting && e.intersectionRatio >= 0.3) e.target.classList.add('is-up');
    else if (!e.isIntersecting) e.target.classList.remove('is-up'); /* 화면을 벗어났다 다시 들어오면 또 올라옴 */
  }), { threshold: [0, 0.3] });
  secs.forEach((s) => io.observe(s));
});
