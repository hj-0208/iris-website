/* '소개서' 드롭다운(푸터·모바일 푸터·도입 문의): 버튼으로 열고 닫음, 바깥 클릭·Esc·항목 선택 시 닫힘 */
document.querySelectorAll('.ftdd').forEach((box) => {
  const btn = box.querySelector('button');
  const set = (on) => { box.classList.toggle('is-open', on); btn.setAttribute('aria-expanded', String(on)); };
  btn.addEventListener('click', () => set(!box.classList.contains('is-open')));
  // 화면 배율(110·125·150% 등)에서 꺽쇄 중심이 픽셀 사이에 걸리면 좌우가 달라 보여, 중심을 가장 가까운 픽셀 경계로 맞춤
  const chev = box.querySelector('.ftdd__chev');
  const crisp = () => {
    chev.style.translate = 'none'; const r = chev.getBoundingClientRect(), k = devicePixelRatio; if (!r.width) return;
    const c = (r.left + r.width / 2) * k; chev.style.translate = `${((Math.round(c) - c) / k).toFixed(4)}px 0.001px`; // left는 브라우저가 반올림해 효과가 없어 translate로 옮김
  };
  crisp(); addEventListener('load', crisp); addEventListener('resize', crisp); addEventListener('hashchange', () => requestAnimationFrame(crisp));
  if (window.ResizeObserver) new ResizeObserver(crisp).observe(btn);
  box.querySelectorAll('.ftdd__list a').forEach((a) => a.addEventListener('click', () => set(false)));
  document.addEventListener('click', (e) => { if (!box.contains(e.target)) set(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && box.classList.contains('is-open')) { set(false); btn.focus(); } });
  box.addEventListener('focusout', (e) => { if (e.relatedTarget && !box.contains(e.relatedTarget)) set(false); });
});
