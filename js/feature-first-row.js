/* 첫 행: 처음부터 작은 상태로 시작 → 화면 가운데쯤 오면 커짐(커진 채로 보였다가 줄어드는 일 없음) */
(() => {
  const rows = [document.querySelector('#erp .er-rows .er-row'), document.querySelector('#chumory .cm-features .cm-row'), document.querySelector('#mosida .ms-features .ms-row'), document.querySelector('#bugodream .bd2__list .bd-row')].filter(Boolean);
  rows.forEach((r) => r.classList.add('f1'));
  const f = () => rows.forEach((r) => {
    if (!r.offsetParent && r.getBoundingClientRect().height === 0) return;
    const top = r.getBoundingClientRect().top;
    if (top < innerHeight * 0.55) r.classList.add('is-go');
    else if (top > innerHeight * 0.75) r.classList.remove('is-go');
  });
  addEventListener('scroll', f, { passive: true }); addEventListener('resize', f);
  addEventListener('iris:view', () => { rows.forEach((r) => r.classList.remove('is-go')); requestAnimationFrame(f); });
  f();
})();
