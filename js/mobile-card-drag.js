/* 모바일 화면에서 마우스로 끌어 카드 넘기기(터치는 원래대로) */
(() => {
  const mq = matchMedia('(max-width: 767px)');
  document.querySelectorAll('#top .fcs, #top .sec__list').forEach((el) => {
    let down = false, moved = false, sx = 0, sl = 0, lastX = 0, lastT = 0, vx = 0, tm = 0;
    const snapTo = (dir) => {
      const kids = [...el.children].filter((k) => k.offsetWidth > 0); if (!kids.length) return;
      const base = el.getBoundingClientRect().left, pl = parseFloat(getComputedStyle(el).scrollPaddingLeft) || parseFloat(getComputedStyle(el).paddingLeft) || 0;
      const pos = kids.map((k) => Math.min(el.scrollWidth - el.clientWidth, Math.max(0, el.scrollLeft + k.getBoundingClientRect().left - base - pl)));
      let i = 0, best = Infinity; pos.forEach((p, j) => { const d = Math.abs(p - el.scrollLeft); if (d < best) { best = d; i = j; } });
      if (dir && Math.abs(pos[i] - el.scrollLeft) < 1e9) { const cur = el.scrollLeft; if (dir > 0 && pos[i] <= cur - 1 && i < pos.length - 1) i++; if (dir < 0 && pos[i] >= cur + 1 && i > 0) i--; }
      el.scrollTo({ left: pos[i], behavior: 'smooth' });
      clearTimeout(tm); tm = setTimeout(() => el.classList.remove('is-drag'), 450);
    };
    el.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0 || !mq.matches) return;
      down = true; moved = false; sx = lastX = e.clientX; sl = el.scrollLeft; lastT = performance.now(); vx = 0; clearTimeout(tm);
    });
    addEventListener('pointermove', (e) => {
      if (!down) return; const dx = e.clientX - sx;
      if (!moved && Math.abs(dx) > 4) { moved = true; el.classList.add('is-drag'); }
      if (moved) { e.preventDefault(); el.scrollLeft = sl - dx; const t = performance.now(); vx = (e.clientX - lastX) / Math.max(1, t - lastT); lastX = e.clientX; lastT = t; }
    }, { passive: false });
    addEventListener('pointerup', () => {
      if (!down) return; down = false; if (!moved) return;
      const dx = lastX - sx; snapTo(Math.abs(vx) > 0.3 || Math.abs(dx) > 40 ? (dx < 0 ? 1 : -1) : 0);
    });
    el.addEventListener('click', (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
    el.addEventListener('dragstart', (e) => e.preventDefault());
  });
})();
