/* 폰 모션 선명도: 행이 포커스되면 폰이 0.82 → 1로 커지는 동안(0.7초) 모션을 시작하면 브라우저가 작은 크기로 그린 그림을 계속 늘려 써서 흐려짐
   → 커지기가 끝난 뒤 .is-live를 붙여 모션을 처음부터 재생 */
(() => {
  const init = () => {
  const rows = [...document.querySelectorAll('#bugodream .bd2__list .bd-row, #mosida .ms-features .ms-row')];
  const timers = new Map();
  const upd = (r) => {
    if (r.classList.contains('is-active')) {
      if (!r.classList.contains('is-live') && !timers.get(r)) timers.set(r, setTimeout(() => { timers.delete(r); if (r.classList.contains('is-active')) r.classList.add('is-live'); }, 750));
    } else { clearTimeout(timers.get(r)); timers.delete(r); if (r.classList.contains('is-live')) r.classList.remove('is-live'); }
  };
  const mo = new MutationObserver((ms) => ms.forEach((m) => upd(m.target)));
  rows.forEach((r) => { mo.observe(r, { attributes: true, attributeFilter: ['class'] }); upd(r); });
};
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
