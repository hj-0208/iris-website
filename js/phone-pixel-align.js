/* 폰 화면 선명도: 기능 소개 섹션 위쪽 높이에 소수점이 있으면 폰 이미지가 화면 픽셀 사이에 걸려 흐려짐 → 섹션을 기기 픽셀 격자에 딱 맞춤 */
(() => {
  const secs = () => [...document.querySelectorAll('#bugodream .bd-features.bd2, #mosida .ms-features')];
  const snap = () => {
    const d = devicePixelRatio || 1;
    secs().forEach((s) => {
      if (s.closest('[hidden]')) return;
      s.style.marginTop = '';
      const base = parseFloat(getComputedStyle(s).marginTop) || 0;
      const y = (s.getBoundingClientRect().top + scrollY) * d;
      const f = Math.ceil(y - 0.001) - y;
      if (f > 0.01) s.style.setProperty('margin-top', (base + f / d).toFixed(4) + 'px', 'important');
    });
  };
  const go = () => requestAnimationFrame(snap);
  addEventListener('load', go); addEventListener('resize', go); addEventListener('hashchange', go); addEventListener('iris:view', go);
  setTimeout(go, 600); setTimeout(go, 1800);
})();
