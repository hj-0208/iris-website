document.addEventListener('DOMContentLoaded', () => {
  const els = [...document.querySelectorAll('.kfa .nr-up, .sec .nr-up')];
  document.querySelectorAll('.kfa__in, .sec__list').forEach((g) => [...g.querySelectorAll('.nr-up')].forEach((e, i) => e.style.setProperty('--nd', i)));
  if (!('IntersectionObserver' in window)) { els.forEach((e) => e.classList.add('is-in')); return; }
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { threshold: 0.2 });
  els.forEach((e) => io.observe(e));
});
