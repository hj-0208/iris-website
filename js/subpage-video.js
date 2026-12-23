/* 서브페이지 영상(ERP 배경·추모리 영상) 재생 보강
   - 문서 안에 박힌 data: 영상은 사파리·일부 브라우저/기기에서 열리지 않음 → 메모리 주소(blob:)로 바꿔 연결
   - 숨겨진 페이지에 있던 영상은 자동 재생이 안 될 수 있음 → 화면에 보일 때 재생, 안 보이면 멈춤 */
(() => {
  const vids = [...document.querySelectorAll('video')].filter((v) => v.id !== 'heroVideo');
  const toBlobUrl = (dataUrl) => {
    const comma = dataUrl.indexOf(','); const mime = (dataUrl.slice(5, comma).split(';')[0]) || 'video/mp4';
    const bin = atob(dataUrl.slice(comma + 1)); const buf = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
    return URL.createObjectURL(new Blob([buf], { type: mime }));
  };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tryPlay = (v) => { if (!reduced && v.paused && v.offsetParent !== null) { const p = v.play(); if (p) p.catch(() => {}); } };
  vids.forEach((v) => {
    v.muted = true; v.defaultMuted = true; v.setAttribute('muted', ''); v.playsInline = true;
    const src = v.querySelector('source[src^="data:"]') || (v.getAttribute('src') || '').startsWith('data:') && v;
    if (src) {
      try { const url = toBlobUrl(src.getAttribute('src')); if (src !== v) src.remove(); v.src = url; v.load(); } catch (e) {}
    }
    v.addEventListener('canplay', () => tryPlay(v));
  });
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) tryPlay(e.target); else e.target.pause(); }), { threshold: 0.05 });
  vids.forEach((v) => io.observe(v));
  const again = () => vids.forEach((v) => { const r = v.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) tryPlay(v); });
  addEventListener('iris:view', () => setTimeout(again, 60));
  addEventListener('hashchange', () => setTimeout(again, 120));
  ['pointerdown', 'touchstart', 'keydown', 'wheel'].forEach((ev) => addEventListener(ev, again, { passive: true }));
})();
