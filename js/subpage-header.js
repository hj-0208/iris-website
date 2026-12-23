/* 서비스 페이지: 메인(첫 화면)에서는 헤더가 화면에 붙어 따라오지 않고 페이지와 함께 올라감 → 기능 소개 영역부터 고정 헤더로 내려옴 */
(() => {
  const header = document.getElementById('header'); if (!header) return;
  const ids = ['erp', 'bugodream', 'mosida', 'chumory'];
  let mode = '';
  const set = (tf, tr) => { header.style.setProperty('transform', tf, 'important'); header.style.setProperty('transition', tr, 'important'); };
  const clear = () => { header.style.removeProperty('transform'); header.style.removeProperty('transition'); };
  const f = () => {
    const v = ids.map((id) => document.getElementById(id)).find((e) => e && !e.hidden);
    const inq = document.getElementById('inquiry');
    const hero = v && v.querySelector(':scope > section');
    if (!hero || header.classList.contains('is-open') || (inq && !inq.hidden)) { if (mode) { clear(); mode = ''; } return; }
    const y = scrollY, H = header.offsetHeight || 80, end = hero.offsetTop + hero.offsetHeight - H;
    if (y < end) {
      header.classList.remove('is-scrolled', 'is-hidden'); /* 메인 위: 투명 헤더 그대로 페이지와 함께 이동 */
      const off = Math.min(y, H);
      if (mode === 'fixed' && off >= H) set('translateY(-100%)', 'transform .3s ease');
      else if (mode !== 'fixed' || off < H) set(`translateY(${-off}px)`, 'none');
      mode = 'ride';
    } else if (mode !== 'fixed') {
      const wasHidden = mode === 'ride' && y > H;
      mode = 'fixed';
      if (wasHidden) { set('translateY(-100%)', 'none'); header.getBoundingClientRect(); requestAnimationFrame(() => set('translateY(0)', 'transform .45s cubic-bezier(.22,1,.36,1)')); }
      else clear();
    }
  };
  addEventListener('scroll', f, { passive: true }); addEventListener('resize', f);
  addEventListener('iris:view', () => { mode = ''; clear(); requestAnimationFrame(() => requestAnimationFrame(f)); });
  requestAnimationFrame(f);
})();
