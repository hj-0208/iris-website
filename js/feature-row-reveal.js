(() => {
  const init = () => {
    const rows = [...document.querySelectorAll('#bugodream .bd2__list .bd-row, #mosida .ms-features .ms-row, #erp .er-rows .er-row')];
    if (!rows.length && !document.querySelector('#top .moments')) return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    /* 1) 글 줄마다 떠오르기: 태그 · 제목 첫 줄 · 둘째 줄 · 본문에 순서 번호 */
    rows.forEach((r) => {
      const t = r.querySelector('.bd-row__text, .ms-row__text'); return; /* 모시다·부고드림 글자 떠오르는 효과 끔(요청) */ if (!t) return; /* ERP 행은 기존 등장 효과 유지 */
      const items = [t.querySelector('.ln--tag'), ...t.querySelectorAll('.bd-row__title > span, .bd-row__title > b, .ms-row__title > span, .ms-row__title > b'), ...t.querySelectorAll('.bd-row__desc, .ms-row__desc')].filter(Boolean);
      items.forEach((el, i) => { el.classList.add('rise-item'); el.style.setProperty('--ri', i); });
    });
    if (reduced || !('IntersectionObserver' in window)) { rows.forEach((r) => r.classList.add('is-rise')); }
    else {
      const io = new IntersectionObserver((es) => es.forEach((e) => {
        if (e.isIntersecting && e.intersectionRatio >= 0.2) e.target.classList.add('is-rise');
        else if (!e.isIntersecting) e.target.classList.remove('is-rise'); /* 다시 들어오면 또 떠오름 */
      }), { threshold: [0, 0.2], rootMargin: '0px 0px -12% 0px' });
      rows.forEach((r) => io.observe(r));
    }
    /* 2) 가운데 맞춤(자연스럽게): 휠·트랙패드 입력이 끝나는 순간, 관성 스크롤이 멈출 예정 위치를 계산해
          그 근처(화면 높이 30% 이내)에 목업 행이 있으면 남은 감속 구간의 목적지를 그 행의 정가운데로 바꿈
          → 멈춘 뒤 다시 움직이지 않고, 미끄러지다가 그 자리에서 자연스럽게 멈춤 */
    if (reduced) return;
    const hh = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 64;
    const snapTarget = (y, from, dir) => {   // y: 멈출 예정 위치, from: 지금 위치, dir: 진행 방향(1 아래, -1 위, 0 정지)
      if (innerWidth < 1024) return null;
      const vis = rows.filter((r) => !r.closest('[hidden]') && r.offsetParent !== null);
      const c = hh() + (innerHeight - hh()) / 2;
      let best = null, bd = Infinity;
      const subs = window.__irisSubStops && window.__irisSubStops(); // 서브페이지는 휠과 같은 자리로 맞춤(스크롤바·키보드로 움직였을 때)
      if (subs) subs.forEach((g) => { if (dir && (g - from) * dir < -1) return; const d = g - y; if (Math.abs(d) < Math.abs(bd)) { bd = d; best = g; } });
      else vis.forEach((r) => {
        const b = r.getBoundingClientRect(); const g = b.top + scrollY + b.height / 2 - c;
        if (dir && (g - from) * dir < -1) return;   // 이미 지나친 행으로는 되돌아가지 않음
        const d = g - y; if (Math.abs(d) < Math.abs(bd)) { bd = d; best = g; }
      });
      /* 메인 '현장의 문제를 기술로…' 문장 섹션: 문장 자리에서 멈추게 */
      const mom = document.querySelector('#top .moments');
      if (mom && !mom.closest('[hidden]') && mom.offsetParent !== null) {
        const mt = mom.getBoundingClientRect().top + scrollY, run = mom.offsetHeight - innerHeight;
        if (run > 0) [mt + run * 0.4].forEach((g) => {
          if (dir && (g - from) * dir < -1) return;
          const d = g - y; if (Math.abs(d) < Math.abs(bd)) { bd = d; best = g; }
        });
      }
      if (best === null || Math.abs(bd) > innerHeight * 0.55) return null;
      return best;
    };
    const ease = (x) => 1 - Math.pow(1 - x, 3);
    let lastWheel = 0;
    const hook = () => {
      const l = window.__irisLenis; if (!l) return false;
      let tid = 0;
      l.on('virtual-scroll', () => {
        lastWheel = performance.now(); clearTimeout(tid);
        tid = setTimeout(() => {   // 입력이 끝남(트랙패드 관성 입력 포함) → 남은 감속의 목적지를 바꿈
          const dir = Math.sign(l.targetScroll - l.animatedScroll);
          const goal = snapTarget(l.targetScroll, l.animatedScroll, dir); if (goal === null) return;
          const left = Math.abs(goal - l.animatedScroll); if (Math.abs(goal - l.targetScroll) < 2) return;
          l.scrollTo(goal, { duration: Math.min(1.1, Math.max(0.55, left / 900)), easing: ease });
        }, 50);
      });
      return true;
    };
    if (!hook()) { let n = 0; const w = setInterval(() => { if (hook() || ++n > 40) clearInterval(w); }, 250); }
    /* 스크롤바 끌기·키보드처럼 휠이 아닌 이동: 멈춘 뒤 아주 천천히 맞춤 */
    let sid = 0;
    addEventListener('scroll', () => { clearTimeout(sid); sid = setTimeout(() => {
      if (performance.now() - lastWheel < 1500) return;
      const goal = snapTarget(scrollY, scrollY, 0); if (goal === null || Math.abs(goal - scrollY) < 3) return;
      const l = window.__irisLenis; if (l) l.scrollTo(goal, { duration: 1.1, easing: (x) => (x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2) });
    }, 260); }, { passive: true });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
