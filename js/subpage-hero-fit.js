/* 서브페이지 메인(풀페이지): 1920×1080 시안을 화면에 맞춰 축소(--s), 모바일은 높이도 계산 */
(() => { const secs = [...document.querySelectorAll('.fph')];
  /* 모바일 메인(피그마 375): [시안 기준 요소 x, y, 폭, 모바일 x, y, 폭] — 모시다·부고드림은 휴대폰 틀, 추모리는 편집 화면 틀 */
  const FM = { 'ms-intro': [800, 481, 320, 49.19, 287, 275.63], 'bd-intro': [800, 481, 320, 49.19, 287, 275.63], 'cm-intro': [480, 472, 960, 28, 313, 320] };
  const fit = () => { const w = document.documentElement.clientWidth, h = Math.max(640, innerHeight);
    secs.forEach((sec) => { const wc = +sec.dataset.wc || 1000, ct = +sec.dataset.ct || 400;
      if (w >= 768) { sec.style.removeProperty('height'); sec.style.setProperty('--s', Math.min(1, h / 1080, (w - 40) / wc).toFixed(4)); }
      else if (FM[sec.id]) { const [ax, ay, aw, mx, my, mw] = FM[sec.id], k = w / 375, s = mw / aw * k, fx = mx * k - ax * s, fy = my * k - ay * s;
        sec.style.setProperty('--s', s.toFixed(4)); sec.style.setProperty('--k', k.toFixed(4)); sec.style.setProperty('--fx', fx.toFixed(1) + 'px'); sec.style.setProperty('--fy', fy.toFixed(1) + 'px');
        sec.style.setProperty('--fl', (-fx / s).toFixed(1) + 'px'); sec.style.setProperty('--bt', (-fy / s).toFixed(1) + 'px'); sec.style.setProperty('--bh', (812 * k / s).toFixed(1) + 'px'); sec.style.removeProperty('height'); }
      else if (sec.classList.contains('fph--erp')) { const k = w / 375, s = 0.6564 * k; sec.style.setProperty('--s', s.toFixed(4)); sec.style.setProperty('--k', k.toFixed(4)); sec.style.setProperty('--fx', (40 * k - 480 * s).toFixed(1) + 'px'); sec.style.setProperty('--fy', (299 * k - 472 * s).toFixed(1) + 'px'); sec.style.setProperty('--fl', ((480 * s - 40 * k) / s).toFixed(1) + 'px'); sec.style.removeProperty('height'); }
      else { const s = (w - 16) / wc, mt = sec.querySelector('.fph__mtext'); sec.style.setProperty('--s', s.toFixed(4));
        sec.style.height = Math.round((mt ? mt.offsetHeight : 200) + 24 + (1080 - ct) * s) + 'px'; } }); };
  fit(); addEventListener('resize', fit, { passive: true }); addEventListener('iris:view', () => requestAnimationFrame(fit)); })();
