(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Header: 스크롤 그림자 + 모바일 메뉴 */
  const header = $('#header');
  const menuBtn = $('#menuBtn');
  const onScroll = () => {
    const y = scrollY;
    // 히어로 구간에서는 헤더를 숨기고, 히어로를 지나면 스크롤 방향과 상관없이 상단에 고정
    const heroEl = document.getElementById('hero');
    const inHero = !!heroEl && heroEl.offsetHeight > 0 && y < heroEl.offsetTop + heroEl.offsetHeight - header.offsetHeight; // 첫 화면(로고·영상·문구)에서는 헤더 숨김
    const menuOpen = header.classList.contains('is-open');
    header.classList.toggle('is-intro', inHero && !menuOpen); // 히어로에서는 헤더 숨김
    header.classList.remove('is-over');
    header.classList.toggle('is-scrolled', y > 8);
    // 어두운 첫 화면(아이리스 ERP 히어로) 위에서는 투명 헤더(흰 글자), 그 아래로 내려가면 흰 헤더
    const curV = ['erp', 'mosida', 'bugodream', 'chumory'].map((id) => document.getElementById(id)).find((v) => v && !v.hidden);
    const erH = curV && curV.querySelector(':scope > section');
    const overHero = !!erH && !header.classList.contains('is-open') && erH.getBoundingClientRect().bottom > header.offsetHeight;
    const lightHero = !!erH && erH.classList.contains('hx--cm');
    header.classList.toggle('is-dark', overHero && !lightHero); // 서비스 메인(파란·영상) 위: 투명 헤더 + 흰 로고·글자
    header.classList.toggle('is-clear', overHero && lightHero); // 밝은 메인(추모리) 위: 투명 헤더 + 원래 색 글자
  };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('iris:view', () => requestAnimationFrame(onScroll)); // 페이지 전환 직후 헤더 상태(투명/흰색) 바로 맞춤
  onScroll();
  requestAnimationFrame(() => requestAnimationFrame(() => header.classList.remove('is-boot')));
  const setMenu = (open) => {
    header.classList.toggle('is-open', open);
    menuBtn.setAttribute('aria-expanded', open);
    menuBtn.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
  };
  menuBtn.addEventListener('click', () => setMenu(!header.classList.contains('is-open')));
  $$('#nav a:not(.nav-company)').forEach((a) => a.addEventListener('click', () => setMenu(false))); // 회사소개: 아직 페이지 없음(눌러도 반응 없음)

  /* Hero: 박스 확장 → 문구 등장 */
  const hero = $('#hero');
  if (hero) {
    const sticky = $('#heroSticky'), box = $('#heroBox'), media = $('#heroMedia');
    const head = $('#heroHead');
    const clamp = (v) => Math.min(1, Math.max(0, v));
    const ease = (t) => (t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
    // 로고가 다 채워지면(1.75초) 로고 자리에서 영상이 화면 전체로 퍼지고 → 문구 등장 (스크롤과 무관하게 자동 재생)
    const DELAY = 1900, DUR = 1300; // 로고 채움(0.25+1.5초)이 끝나고 잠깐 머문 뒤 펼침
    let t0 = null, done = false;
    const logoRect = () => {
      const sr = sticky.getBoundingClientRect(), hr = head.getBoundingClientRect();
      return { top: hr.top - sr.top, left: hr.left - sr.left, right: sr.right - hr.right, bottom: sr.bottom - hr.bottom };
    };
    const ease3 = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const paint = (p) => {
      const r = logoRect(), k = 1 - ease3(p);
      media.style.clipPath = k > 0.001 ? `inset(${r.top * k}px ${r.right * k}px ${r.bottom * k}px ${r.left * k}px round ${44 * k}px)` : 'none';
      media.style.opacity = Math.min(1, p / 0.18);
      media.style.setProperty('--hero-zoom', 1.15 - 0.15 * ease3(p));
      head.style.opacity = Math.max(0, 1 - p / 0.35);
    };
    const step = (now) => {
      if (t0 === null) t0 = now;
      const p = clamp((now - t0 - DELAY) / DUR);
      paint(p);
      if (p < 1) requestAnimationFrame(step);
      else { done = true; media.classList.add('is-captioned'); }
    };
    if (reduced) { paint(1); done = true; media.classList.add('is-captioned'); }
    else { paint(0); requestAnimationFrame(step); }
    const render = () => {};
    addEventListener('resize', () => { if (!done) paint(0); });
    // 움직임 줄이기 설정이면 영상은 첫 장면에서 멈춤
    const heroVideo = $('#heroVideo');
    heroVideo.muted = true; heroVideo.volume = 0; // 배경 영상은 항상 소리 없이 재생
    if (reduced) heroVideo.pause();
    else {
      // 자동 재생이 막히는 브라우저 대비: 준비되면·탭이 다시 보이면·첫 스크롤/터치/클릭 때 다시 재생 시도
      const tryPlay = () => { if (heroVideo.paused) heroVideo.play().catch(() => {}); };
      heroVideo.addEventListener('canplay', tryPlay);
      document.addEventListener('visibilitychange', () => { if (!document.hidden) tryPlay(); });
      ['pointerdown', 'touchstart', 'keydown', 'wheel', 'scroll'].forEach((ev) => addEventListener(ev, tryPlay, { once: true, passive: true }));
      // 사파리 등은 문서 안에 박힌(data:) 영상을 재생하지 못하는 경우가 있어, 브라우저 메모리 주소(blob:)로 바꿔 다시 연결
      const srcEl = heroVideo.querySelector('source');
      if (srcEl && srcEl.src.startsWith('data:')) {
        fetch(srcEl.src).then((r) => r.blob()).then((blob) => {
          const url = URL.createObjectURL(blob);
          const t = heroVideo.currentTime;
          heroVideo.src = url; srcEl.remove(); heroVideo.load();
          heroVideo.addEventListener('loadedmetadata', () => { try { heroVideo.currentTime = t; } catch (e) {} tryPlay(); }, { once: true });
        }).catch(() => {});
      }
      tryPlay();
    }
    render();
  }

  /* 타이틀 페이드 업: <br> 기준으로 줄을 나누고 화면에 들어오면 한 줄씩 떠오름 */
  $$('.fade-lines').forEach((el) => {
    el.innerHTML = el.innerHTML.split(/<br\s*\/?>/i)
      .map((t, i) => `<span class="fl" style="--i:${i}">${t.trim()}</span>`).join('');
  });
  const wio = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting && e.boundingClientRect.bottom > 0) return;
    e.target.classList.add('is-in');
    wio.unobserve(e.target);
  }), { threshold: 0.3 });
  $$('.services__title, .voices__title, .numbers__title').forEach((el) => wio.observe(el));
  addEventListener('iris:view', (ev) => { if (!ev.detail) return; $$('.services__title, .voices__title, .numbers__title', ev.detail).forEach((el) => { el.classList.remove('is-in'); wio.unobserve(el); wio.observe(el); }); });
  /* 고객 리뷰 (Jeton 방식): 처음엔 카드 한 장 뒤에 나머지가 조금씩 작게 겹쳐 아랫부분만 살짝 보이다가,
     스크롤하면 한 장씩 아래로 쭈르륵 빠져나와 제자리로 펼쳐짐. 앞 카드가 위, 뒤 카드가 아래에 깔림 */
  const voicesSec = $('.voices');
  if (voicesSec && !$('.vcards--row', voicesSec)) { // 피그마 개편: 카드 4개 가로 배치로 바뀌어 겹침 펼침 효과는 사용하지 않음
    const vcards = $$('.vcard', voicesSec), vbg = $('.voices__bg', voicesSec);
    vcards.forEach((c, i) => { c.style.zIndex = vcards.length - i; c.style.transformOrigin = '50% 100%'; });
    const clamp01 = (v) => Math.min(1, Math.max(0, v));
    const PEEK = 10, SHRINK = 0.07, GAP = 16;
    const onScroll = () => {
      if (!voicesSec.offsetParent) return; // 서비스 화면을 보고 있어 메인이 숨겨진 동안은 건너뜀
      const vh = innerHeight, sr = voicesSec.getBoundingClientRect();
      if (sr.bottom < -100 || sr.top > vh + 100) return;
      if (vbg && !reduced) vbg.style.transform = `translateY(${-sr.top * 0.12}px)`;
      // 각 카드의 원래(펼쳐진) 위치 기준으로 계산
      let prevBottom = null, prevDepth = 0;
      vcards.forEach((c, i) => {
        const top = c.offsetTop + c.offsetParent.getBoundingClientRect().top, h = c.offsetHeight, bottom = top + h;
        // 모바일은 카드가 겹쳐 보이지 않도록 펼침 효과 없이 그대로 쌓음
        if (i === 0 || reduced || innerWidth <= 767) { c.style.transform = ''; prevBottom = bottom; prevDepth = 0; return; }
        // 원래 위치의 윗변이 화면 85% 지점을 지나면서 카드 한 칸(높이+간격)만큼 스크롤하는 동안 빠져나옴
        // → 앞 카드가 다 나오는 순간 다음 카드가 이어서 나와 스크롤에 맞춰 끊김 없이 펼쳐짐
        const k = clamp01((vh * 0.85 - top) / (h + GAP));
        const depth = (1 - k) * (prevDepth + 1);
        const targetBottom = (prevBottom + PEEK) * (1 - k) + bottom * k;
        c.style.transform = `translateY(${targetBottom - bottom}px) scale(${1 - SHRINK * depth})`;
        prevBottom = targetBottom; prevDepth = depth;
      });
    };
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', onScroll);
    onScroll();
  }

  // 고객 후기 지도: 섹션이 보이면 점 지도 등장
  const tmSec = $('.voices.tm');
  if (tmSec) {
    const tmOn = () => new IntersectionObserver((es, o) => es.forEach((e) => { if (e.isIntersecting) { tmSec.classList.add('is-on'); o.disconnect(); } }), { rootMargin: '0px 0px -40% 0px' }).observe(tmSec);
    tmOn();
    addEventListener('iris:view', (ev) => { if (ev.detail && ev.detail.contains(tmSec)) { tmSec.classList.remove('is-on'); tmOn(); } });

  }
  /* 고객 후기 v11(neutomni.com 방식): 섹션(화면 5장 길이) 동안 화면 고정, 진행도 p(0~1)에 따라
     하늘색 빛 0→70vh(0.15)→300vh(0.30) · 아치 1→3배(0.20~0.31) · 바탕 흰색(0.20)→rgb(137,193,244)(0.30)→rgb(167,214,255)(0.60) ·
     제목 첫 줄 블러 0→5px(0.20~0.35), 둘째 줄(0.45~0.52) · 카드 860px→0(0.30~끝) · 180°→0°(0.35~끝), 끝은 0.45/0.52/0.59/0.66 */
  (() => {
    const rv = $('.rv'); if (!rv) return;
    const shape = $('.nshape', rv), inner = $('.nshape__in', rv), arches = $$('.nshape__light, .nshape__dark', rv), t1 = $('.nt1', rv), t2 = $('.nt2', rv), ins = $$('.fc__in', rv);
    const cl = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a))), eio = (t) => (t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
    const mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
    const ENDS = [0.45, 0.52, 0.59, 0.66];
    let on = false, cur = 0, goal = 0, raf = null;
    const draw = (p) => {
      const vh = innerHeight;
      // 섹션이 화면에 들어오는 동안(고정 전)에는 빛이 아래에서 차오르기만 하고 위쪽 경계에 닿지 않게(잘린 선 없음)
      const rtop = rv.getBoundingClientRect().top, pre = Math.min(1, Math.max(0, 1 - rtop / vh));
      // 섹션이 절반쯤 들어온 뒤에야 시작하고, 처음엔 좁고 뾰족한 빛으로 작게 → 점점 넓게
      const k = eio(cl(pre, 0.5, 1)); /* 261125 버전 그라데이션으로 되돌림 */
      const h = p > 0 ? 55 + 245 * eio(cl(p, 0.03, 0.24)) : 55;
      shape.style.height = `${h.toFixed(2)}vh`;
      shape.style.transform = 'none';
      // 빛 덩어리 전체를 아래 가운데 기준으로 작게 시작해 고르게 키움(가운데만 솟는 산 모양 없이)
      const gs = p > 0 ? 0.62 + 0.38 * eio(cl(p, 0, 0.14)) : 0.22 + 0.4 * k;
      inner.style.transform = `scale(${gs.toFixed(4)})`;
      shape.style.opacity = (0.8 * (p > 0 ? 1 : Math.min(1, k * 1.6)) * (1 - eio(cl(p, 0.55, 0.85)))).toFixed(3); /* 카드가 다 놓인 뒤 빛을 걷어 아래 CTA와 같은 단색 파랑으로 이어짐 */
      const sc = 1 + 2 * eio(cl(p, 0, 0.16)); // 옆으로 먼저 퍼지고 위로는 천천히 → 뾰족한 산 모양 없음
      arches.forEach((el) => { el.style.transform = `scaleX(${sc.toFixed(3)})`; });
      const c = p < 0.2 ? mix([255, 255, 255], [60, 150, 245], eio(cl(p, 0.02, 0.2))) : mix([60, 150, 245], [6, 88, 213], eio(cl(p, 0.2, 0.5)));
      rv.style.backgroundColor = `rgb(${c})`;
      // 두 줄이 살짝 겹치며 천천히 번지듯 흐려지고 아주 조금 옅어짐
      const b1 = eio(cl(p, 0.22, 0.36)), b2 = eio(cl(p, 0.27, 0.41)); /* 빛이 차오른 뒤 타이틀을 충분히 읽고 나서 흐려짐 */ /* 글자 읽을 시간 준 뒤 카드와 함께 흐려짐 */
      t1.style.filter = `blur(${(6.5 * b1).toFixed(2)}px)`; t1.style.opacity = (1 - 0.15 * b1).toFixed(3);
      t2.style.filter = `blur(${(6.5 * b2).toFixed(2)}px)`; t2.style.opacity = (1 - 0.15 * b2).toFixed(3);
      // 카드는 스크롤을 따라 올라옴(0.3~0.88 구간): 시간으로 혼자 재생되면 빠르게 스크롤할 때 화면이 넘어가며 카드가 확 튀어 올라가 보였음
      cardGoal = cl(p, 0.26, 0.78) * CARD_END; /* 타이틀 읽은 뒤 카드가 천천히 올라옴 */ /* 흐려지기 시작할 때 카드도 함께 올라옴 */
      if (!cardRaf && Math.abs(cardGoal - cardPos) > 0.0005) { cardLast = 0; cardRaf = requestAnimationFrame(cardTick); }
      drawCards();
    };
    const CARD_END = 3 * 0.3 + 2.7;
    let cardGoal = 0, cardPos = 0, cardRaf = 0, cardLast = 0;
    const cardTick = (now) => {
      const dt = cardLast ? Math.min(0.05, (now - cardLast) / 1000) : 0.016; cardLast = now;
      // 스크롤 위치를 부드럽게 뒤따라감(휠을 툭툭 굴려도 끊기지 않고 미끄러지듯)
      cardPos += (cardGoal - cardPos) * Math.min(1, dt * 2.4); /* 더 천천히 뒤따라가 휠을 끊어 굴려도 부드럽게 */
      if (Math.abs(cardGoal - cardPos) < 0.0003) cardPos = cardGoal;
      drawCards();
      cardRaf = cardPos !== cardGoal ? requestAnimationFrame(cardTick) : 0;
    };
    const drawCards = () => {
      ins.forEach((el, i) => {
        // 한 장씩 0.22초 간격으로 올라오고, 올라오기 시작 0.3초 뒤부터 뒤집혀 앞면(후기)이 보임
        // 올라오면서 뒤집힘: 1.6초 동안 올라오고, 시작 0.7초 뒤부터 1.6초 동안 천천히 회전(올라오는 동안 로고 면이 충분히 보이도록)
        const sm = (t) => t * t * t * (t * (6 * t - 15) + 10), ky = 1 - Math.pow(1 - cl(cardPos, 0.3 * i, 0.3 * i + 2.1), 3), kr = sm(cl(cardPos, 0.3 * i + 0.6, 0.3 * i + 2.7));
        const lift = 1 - ky;
        el.style.transform = `translate3d(0, ${(lift * 860).toFixed(1)}px, 0) rotateY(${(180 * (1 - kr)).toFixed(2)}deg)`;
        // 바닥 그림자: 카드가 자리에 오면 아래에 떨어져 깔려 공중에 떠 있는 느낌(뒤집히는 동안엔 폭이 줄었다 늘어남)
        const sh = el.parentElement.firstElementChild, w = Math.abs(Math.cos(Math.PI * (1 - kr)));
        sh.style.opacity = (ky * 0.9).toFixed(3);
        sh.style.transform = `translateY(${(lift * 860).toFixed(1)}px) scaleX(${(0.35 + 0.65 * w).toFixed(3)})`;
      });
    };
    const target = () => { const vh = innerHeight, r = rv.getBoundingClientRect(); return Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - vh) / 0.88)); };
    // 레퍼런스처럼 스크롤 위치를 바로 따르지 않고 남은 거리의 40%씩 따라감(부드럽게)
    const tick = () => { cur += (goal - cur) * 0.25; if (Math.abs(goal - cur) < 0.0005) cur = goal; draw(cur); raf = cur !== goal ? requestAnimationFrame(tick) : null; };
    const onScroll = () => { if (!on) return; const r = rv.getBoundingClientRect(); if (r.bottom < -100 || r.top > innerHeight + 100) return; goal = target(); if (goal === cur && r.top > 0) draw(cur); if (!raf) raf = requestAnimationFrame(tick); };
    const setup = () => {
      on = innerWidth >= 768 && !reduced;
      rv.classList.toggle('rv--neu', on);
      rv.style.height = on ? `${Math.round(innerHeight * 2.5)}px` : ''; /* 4.4 → 3.6 → 3.2 → 2.5화면(스크롤 줄임) */ // 카드가 스크롤을 따라 올라오므로 고정 구간을 넉넉히
      if (!on) { [shape, t1, t2, ...ins, ...arches].forEach((el) => { el.style.transform = ''; el.style.filter = ''; }); shape.style.height = ''; rv.style.backgroundColor = ''; return; }
      cur = goal = target(); draw(cur);
    };
    addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', setup); setup();
  })();


  /* 성과 숫자: 화면에 들어오면 0부터 목표값까지 부드럽게 올라감(끝으로 갈수록 천천히) */
  (() => {
    const pf = $('.pf'); if (!pf) return;
    const nums = $$('.pf__num', pf);
    const fix = () => nums.forEach((el) => { const cur = el.textContent; el.style.minWidth = ''; el.textContent = el.dataset.to + el.dataset.suf; el.style.minWidth = `${el.getBoundingClientRect().width}px`; el.textContent = cur; });
    const run = () => {
      pf.classList.add('is-in');
      nums.forEach((el, i) => {
        const mob = matchMedia('(max-width: 767px)').matches; /* 모바일: 0이 아니라 목표값의 60%에서 바로 올라감 */
        const to = +el.dataset.to, suf = el.dataset.suf, from = mob ? Math.round(to * .6) : 0, dur = mob ? 1300 : 1800, delay = mob ? 0 : 250 + i * 90;
        if (reduced) { el.textContent = to + suf; return; }
        el.textContent = from + suf;
        let t0 = null;
        const step = (t) => { if (t0 === null) t0 = t + delay; const k = Math.min(1, Math.max(0, (t - t0) / dur)); const e = 1 - Math.pow(1 - k, 4); el.textContent = Math.round(from + (to - from) * e) + suf; if (k < 1) requestAnimationFrame(step); };
        requestAnimationFrame(step);
      });
    };
    const reset = () => { pf.classList.remove('is-in'); const mob = matchMedia('(max-width: 767px)').matches; nums.forEach((el) => { el.textContent = (mob ? Math.round(+el.dataset.to * .6) : 0) + el.dataset.suf; }); };
    fix(); addEventListener('resize', fix);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fix);
    if (reduced || !('IntersectionObserver' in window)) { run(); $('.pf__title', pf).classList.add('is-up'); return; }
    reset();
    const title = $('.pf__title', pf), grid = $('.pf__grid', pf);
    // 제목 떠오름(.rl)과 같은 시점에 감지 → 제목이 먼저 보이고 0.45초 뒤 숫자 목록이 함께 올라오며 카운트
    let tmr = 0;
    const tio = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { title.classList.add('is-up'); tio.unobserve(title); tmr = setTimeout(run, 450); } }), { threshold: 0.5, rootMargin: '0px 0px -42% 0px' });
    tio.observe(title);
    addEventListener('iris:view', (ev) => { if (ev.detail && ev.detail.contains(pf)) { clearTimeout(tmr); reset(); title.classList.remove('is-up'); tio.observe(title); } });
  })();

  /* 모바일 고객 후기 카드: 넘길 때 아래 점이 따라 바뀜 */
  (() => {
    const fcs = $('.rv .fcs'); if (!fcs) return;
    const cards = $$('.fc', fcs);
    const dots = document.createElement('div'); dots.className = 'rvdots'; dots.setAttribute('aria-hidden', 'true');
    dots.innerHTML = cards.map(() => '<i></i>').join('');
    fcs.after(dots);
    const ds = $$('i', dots);
    const sync = () => { const c = fcs.scrollLeft + fcs.clientWidth / 2; let best = 0, bd = 1e9; cards.forEach((el, i) => { const d = Math.abs(el.offsetLeft + el.offsetWidth / 2 - c); if (d < bd) { bd = d; best = i; } }); ds.forEach((d, i) => d.classList.toggle('is-on', i === best)); };
    fcs.addEventListener('scroll', () => requestAnimationFrame(sync), { passive: true });
    addEventListener('resize', sync); sync();
  })();

  /* ERP 히어로(Linear 스타일): 화면을 기울여 두고 카메라가 입력칸을 따라 움직이며 입력 → 저장 → 연동 알림을 반복 */
  (() => {
    const hero = $('.er-lin'); if (!hero) return;
    /* 기본: 밝은 버전(?hero=dark 이면 어두운 버전) */ if (new URLSearchParams(location.search).get('hero') !== 'dark') { const im = $('.lin__shot', hero); im.src = im.dataset.light; im.height = 1400; hero.classList.add('er-lin--light'); }
    const plane = $('#linPlane', hero), F = {}; $$('.lin__f', hero).forEach((f) => (F[f.dataset.f] = f));
    const save = $('.lin__save', hero), toast = $('.lin__toast', hero);
    const T = { name: '김순자', bon: '김해', room: 'VIP 1호실', ip: '2027년 1월 3일' };
    // 카메라가 바라볼 화면 속 지점(피그마 좌표)
    const P = { name: [400, 330], bon: [680, 330], room: [1000, 420], ip: [1000, 720], save: [1450, 980] };
    const ease = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    let cam = { x: P.name[0], y: P.name[1] }, from = cam, to = cam, t0 = 0, dur = 1, raf = 0, running = false, timers = [];
    const layout = () => {
      const W = hero.clientWidth, H = hero.clientHeight, mob = W < 768;
      const cx = W * (mob ? 0.5 : 0.6), cy = H * (mob ? 0.3 : 0.36);
      hero.style.setProperty('--fx', `${(cx / W) * 100}%`); hero.style.setProperty('--fy', `${(cy / H) * 100}%`);
      const sc = mob ? 0.42 : Math.max(0.55, Math.min(0.78, W / 2500));
      plane.style.transform = `translate(${cx}px, ${cy}px) rotateX(38deg) rotateZ(-14deg) scale(${sc}) translate(${-cam.x}px, ${-cam.y}px)`;
    };
    const frame = (now) => {
      const k = Math.min(1, (now - t0) / dur), e = ease(k);
      cam = { x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e };
      layout();
      raf = k < 1 ? requestAnimationFrame(frame) : 0;
    };
    const look = (key, ms = 1100) => { from = { ...cam }; to = { x: P[key][0], y: P[key][1] }; t0 = performance.now(); dur = ms; if (!raf) raf = requestAnimationFrame(frame); };
    const later = (ms, fn) => timers.push(setTimeout(fn, ms));
    const type = (key, at) => {
      const f = F[key], b = f.querySelector('b'), txt = T[key];
      later(at, () => { $$('.lin__f', hero).forEach((x) => x.classList.remove('is-focus')); f.classList.add('is-on', 'is-focus'); b.textContent = ''; });
      [...txt].forEach((c, i) => later(at + 260 + i * 110, () => { b.textContent = txt.slice(0, i + 1); }));
      return at + 260 + txt.length * 110;
    };
    const dd = $('.lin__dd', hero), cal = $('.lin__cal', hero);
    const focusOnly = (f) => { $$('.lin__f', hero).forEach((x) => x.classList.remove('is-focus')); f.classList.add('is-on', 'is-focus'); };
    // 셀렉트 박스: 칸을 누르면 목록이 열리고 → 항목 위를 지나 → 고르면 닫히며 값이 들어감
    const pick = (key, at) => {
      const f = F[key], b = f.querySelector('b'), items = $$('i', dd);
      later(at, () => { focusOnly(f); f.classList.add('is-select'); b.textContent = ''; dd.classList.add('is-on'); });
      items.forEach((it, i) => later(at + 450 + i * 0, () => {}));
      later(at + 500, () => items[1].classList.add('is-hover'));
      later(at + 850, () => { items[1].classList.remove('is-hover'); items[0].classList.add('is-hover'); });
      later(at + 1250, () => items[0].classList.add('is-sel'));
      later(at + 1450, () => { dd.classList.remove('is-on'); items.forEach((x) => x.classList.remove('is-hover', 'is-sel')); b.textContent = T[key]; f.classList.remove('is-select'); });
      return at + 1500;
    };
    // 데이트 피커: 칸을 누르면 달력이 열리고 → 날짜를 고르면 닫히며 값이 들어감
    const pickDate = (key, at) => {
      const f = F[key], b = f.querySelector('b'), day = $('[data-d="3"]', cal), hov = $('[data-d="2"]', cal);
      later(at, () => { focusOnly(f); f.classList.add('is-select'); b.textContent = ''; cal.classList.add('is-on'); });
      later(at + 600, () => hov.classList.add('is-hover'));
      later(at + 900, () => { hov.classList.remove('is-hover'); day.classList.add('is-hover'); });
      later(at + 1250, () => day.classList.add('is-sel'));
      later(at + 1550, () => { cal.classList.remove('is-on'); day.classList.remove('is-hover', 'is-sel'); b.textContent = T[key]; f.classList.remove('is-select'); });
      return at + 1600;
    };
    const cycle = () => {
      timers.forEach(clearTimeout); timers = [];
      $$('.lin__f', hero).forEach((x) => { x.classList.remove('is-on', 'is-focus'); x.querySelector('b').textContent = ''; });
      toast.classList.remove('is-on');
      let t = 300;
      look('name', 900);
      t = type('name', t + 500) + 400;
      later(t - 300, () => look('bon', 800)); t = type('bon', t + 300) + 500;
      later(t - 300, () => look('room', 1000)); t = pick('room', t + 500) + 500;
      later(t - 300, () => look('ip', 1100)); t = pickDate('ip', t + 600) + 600;
      later(t, () => { $$('.lin__f', hero).forEach((x) => x.classList.remove('is-focus')); look('save', 1300); });
      t += 1500;
      later(t, () => save.classList.add('is-press')); later(t + 180, () => save.classList.remove('is-press'));
      later(t + 300, () => toast.classList.add('is-on'));
      later(t + 3000, () => { toast.classList.remove('is-on'); look('name', 1600); });
      later(t + 3300, cycle);
    };
    const start = () => { if (running || reduced) return; running = true; cycle(); };
    const stop = () => { running = false; timers.forEach(clearTimeout); timers = []; };
    addEventListener('resize', layout); layout();
    if (reduced) { Object.keys(T).forEach((k) => { F[k].classList.add('is-on'); F[k].querySelector('b').textContent = T[k]; }); return; }
    new IntersectionObserver(([e]) => (e.isIntersecting && !hero.closest('[hidden]') ? start() : stop()), { threshold: 0.15 }).observe(hero);
    addEventListener('iris:view', (ev) => { stop(); if (ev.detail && ev.detail.contains(hero)) requestAnimationFrame(() => { layout(); start(); }); });
  })();

  /* 메인 마지막 CTA 배경: 히어로 영상을 그대로 써서 화면을 채우고, 스크롤보다 느리게 움직이는 패럴랙스 */
  (() => {
    const sec = $('.cta--photo'); if (!sec) return;
    const bg = $('.cta__bg', sec), hv = $('#heroVideo');
    if (hv) {
      const v = document.createElement('video');
      v.muted = true; v.loop = true; v.autoplay = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true');
      if (hv.poster) v.poster = hv.poster;
      const src = hv.querySelector('source'); v.src = src ? src.src : hv.currentSrc || hv.src;
      bg.appendChild(v);
      if (reduced) v.pause();
      new IntersectionObserver(([e]) => { if (reduced) return; e.isIntersecting ? v.play().catch(() => {}) : v.pause(); }).observe(sec);
    }
    let raf = 0;
    const paint = () => {
      raf = 0;
      const r = sec.getBoundingClientRect(), vh = innerHeight;
      if (r.bottom < -50 || r.top > vh + 50) return;
      // 섹션이 아래에서 올라와 위로 지나가는 동안 배경은 그 속도의 40%만 움직임
      const ty = reduced ? 0 : (r.top + r.height / 2 - vh / 2) * -0.4;
      bg.style.transform = `translate3d(0, ${ty.toFixed(1)}px, 0)`;
    };
    const req = () => { if (!raf) raf = requestAnimationFrame(paint); };
    addEventListener('scroll', req, { passive: true }); addEventListener('resize', req); paint();
  })();

  /* 걷히는 푸터 표시 시점 */
  (() => {
    const ft = $('.footer.ft'), cta = $('.cta--rise'); if (!ft || !cta) return;
    document.documentElement.classList.add('ft-armed'); // 스크립트가 돌 때만 걷히는 효과를 켬(스크립트가 막힌 미리보기에서도 푸터가 보이도록)
    const chk = () => { const v = document.documentElement.dataset.view || 'main'; const last = v === 'main' ? cta : null; ft.classList.toggle('is-reveal', !last || last.getBoundingClientRect().bottom < innerHeight + 2); };
    addEventListener('scroll', chk, { passive: true }); addEventListener('resize', chk); addEventListener('iris:view', () => requestAnimationFrame(chk)); chk();
  })();

  /* 메인 히어로 → 다음 섹션: 스크롤하면 영상 화면이 양옆부터 좁아지고 살짝 작아지며 사라짐(spykercars.com 방식) */
  (() => {
    const hero = $('#hero'), media = $('#heroMedia'); if (!hero || !media || reduced) return;
    let raf = 0;
    const paint = () => {
      raf = 0;
      if (innerWidth < 768) { media.style.clipPath = 'none'; media.style.transform = ''; return; } if (!media.classList.contains('is-captioned')) return; // 첫 등장 연출이 끝난 뒤부터
      const vh = innerHeight, r = hero.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, -r.top / (vh * 0.9)));
      if (p <= 0) { media.style.clipPath = 'none'; media.style.transform = ''; return; }
      const e = 1 - Math.pow(1 - p, 2);
      const side = (innerWidth < 768 ? 4 : 8) * e; // 양옆 최대 8vw(모바일 4vw)
      media.style.clipPath = `inset(0 ${side.toFixed(2)}vw 0 ${side.toFixed(2)}vw round ${(32 * e).toFixed(1)}px)`;
      media.style.transformOrigin = '50% 100%';
      media.style.transform = `scale(${(1 - 0.06 * e).toFixed(4)})`;
    };
    const req = () => { if (!raf) raf = requestAnimationFrame(paint); };
    addEventListener('scroll', req, { passive: true }); addEventListener('resize', req);
    new MutationObserver(req).observe(media, { attributes: true, attributeFilter: ['class'] });
  })();
  /* 하단 CTA 제목: 섹션이 화면에 올라오면 줄마다 아래에서 위로 떠오름 */
  (() => {
    const c = $('.cta--rise'); if (!c) return;
    if (reduced || !('IntersectionObserver' in window)) { c.classList.add('is-in'); return; }
    // 섹션이 올라오는 도중에 모션이 끝나 안 보이지 않도록, 자리에 거의 도착했을 때(또는 중간에 스크롤이 멈췄을 때) 시작
    // 섹션이 화면 아래로 완전히 벗어나면 초기화 → 다시 내려오면 또 떠오름
    let idle = 0;
    const ft = $('.footer.ft'), setFt = () => { if (ft && ft.offsetHeight) document.documentElement.style.setProperty('--ft-h', `${ft.offsetHeight}px`); };
    setFt(); if (ft && 'ResizeObserver' in window) new ResizeObserver(setFt).observe(ft);
    const check = () => {
      clearTimeout(idle);
      if (!c.offsetParent) return;
      const top = c.getBoundingClientRect().top, vh = innerHeight;
      if (top >= vh) { c.classList.remove('is-in'); return; }
      if (c.classList.contains('is-in')) return;
      if (top <= vh * 0.08) c.classList.add('is-in');
      else if (top < vh * 0.6) idle = setTimeout(() => c.classList.add('is-in'), 160);
    };
    addEventListener('scroll', check, { passive: true }); addEventListener('resize', check); check();
    addEventListener('iris:view', (ev) => { if (ev.detail && ev.detail.contains(c)) { c.classList.remove('is-in'); requestAnimationFrame(check); } });
  })();

  // 추모리 패널: 고정이 풀리는 순간(패널 바닥이 화면 바닥에 닿을 때)부터 이미지를 고정 해제해 글자와 같이 올라가게
  const chumoP = $('#svc-chumo');
  if (chumoP) {
    const rel = () => chumoP.classList.toggle('is-release', !chumoP.parentElement.classList.contains('is-wrap') && chumoP.getBoundingClientRect().bottom <= innerHeight + 0.5);
    addEventListener('scroll', rel, { passive: true }); addEventListener('resize', rel); rel();
  }
  const numBg = $('.numbers');
  if (numBg) new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) numBg.classList.add('is-bg'); }), { threshold: 0.25 }).observe(numBg);
  if (numBg) addEventListener('iris:view', (ev) => { if (ev.detail && ev.detail.contains(numBg)) numBg.classList.remove('is-bg'); });

  /* 푸터 큰 로고: 푸터가 드러나는 만큼 아래에서 밀려 올라옴 */
  /* 글자 떠오름(줄 단위): 메인 CTA와 서비스 페이지(ERP·모시다·부고드림·추모리)의 제목들을 줄마다 나눠, 화면에 들어오면 아래에서 차례로 떠오르게 */
  (() => {
    const skip = '[role="img"], .er-box, .bd-phone, .bph, .mph, .ms-row__img, .bd-row__img, .ex-l, .cm-tpl, .submenu, .snav, .header, .iqp';
    const heads = [...$$('.svc-head__title'), ...$$('.cta--rise .cta__title'), ...$$('.pf__title'), ...$$('.ms-view h1, .ms-view h2, .ms-view h3, .ms-view .er-cta__title')].filter((h) => !h.closest(skip) && h.textContent.trim());
    const wrapLine = (el, i) => { el.classList.add('rl-line'); el.style.setProperty('--i', i); el.innerHTML = `<span class="rl-in">${el.innerHTML}</span>`; };
    heads.forEach((h) => {
      if (h.dataset.rl) return; h.dataset.rl = '1';
      const kids = [...h.children].filter((c) => c.tagName !== 'BR');
      const blockKids = kids.length > 1 && kids.every((c) => ['block', 'flex', 'grid'].includes(getComputedStyle(c).display)) && !h.querySelector(':scope > br');
      if (blockKids) kids.forEach(wrapLine);
      else {
        const parts = h.innerHTML.split(/<br\s*\/?>/i).map((x) => x.trim()).filter(Boolean);
        h.innerHTML = parts.map((x, i) => `<span class="rl-line" style="--i:${i}"><span class="rl-in">${x}</span></span>`).join('');
      }
      h.classList.remove('ms-reveal'); h.classList.add('rl');
      // 제목 바로 뒤의 본문(설명 문단)도 줄 단위로 나눠 제목과 함께 떠오르게
      const nLines = h.querySelectorAll('.rl-line').length;
      h._subs = [];
      for (let n = h.nextElementSibling; n && n.tagName === 'P' && !n.closest(skip) && n.textContent.trim(); n = n.nextElementSibling) {
        const parts = n.innerHTML.split(/<br\s*\/?>/i).map((x) => x.trim()).filter(Boolean);
        n.innerHTML = parts.map((x, i) => `<span class="rl-line" style="--i:${nLines + i}"><span class="rl-in">${x}</span></span>`).join('');
        n.classList.remove('ms-reveal'); n.classList.add('rl', 'rl-sub'); h._subs.push(n);
      }
    });
    const show = (h) => { h.classList.add('is-rl'); (h._subs || []).forEach((n) => n.classList.add('is-rl')); };
    if (reduced || !('IntersectionObserver' in window)) { heads.forEach(show); return; }
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { show(e.target); io.unobserve(e.target); } }), { threshold: 0.35, rootMargin: '0px 0px -6% 0px' });
    // 성과 제목은 화면 맨 아래에서 바로 올라오면 눈에 안 띄어서, 화면 30% 위(높이의 70% 지점)까지 올라왔을 때 시작
    const io2 = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { show(e.target); io2.unobserve(e.target); } }), { threshold: 0.5, rootMargin: '0px 0px -42% 0px' });
    const obs = (h) => (h.classList.contains('pf__title') || h.classList.contains('svc-head__title') ? io2 : io);
    heads.forEach((h) => obs(h).observe(h));
    addEventListener('iris:view', (ev) => heads.filter((h) => ev.detail && ev.detail.contains(h)).forEach((h) => {
      h.classList.remove('is-rl'); (h._subs || []).forEach((n) => n.classList.remove('is-rl')); obs(h).unobserve(h); obs(h).observe(h);
    }));
  })();

  /* 핵심 지표: 파란 화면 위로 흰 지붕이 스크롤에 맞춰 솟아올라 덮고, 다 덮인 뒤에야 줄이 떠오르며 숫자가 0부터 올라감 */
  const kn = $('.kn'), knTop = $('#knTop');
  if (kn && knTop) {
    const nums = $$('.kn__num', kn);
    const fmt = (raw, k) => { const m = raw.match(/^(\d+)(k?)$/i); return m ? Math.round(+m[1] * k) + m[2] : raw; };
    let played = false;
    const run = () => {
      played = true; kn.classList.add('is-in');
      if (reduced) return;
      const t0 = performance.now() + 250, D = 1600, ease = (t) => 1 - Math.pow(1 - t, 4);
      nums.forEach((n) => { n.textContent = fmt(n.dataset.to, 0); });
      const tick = (t) => { const k = ease(Math.min(1, Math.max(0, (t - t0) / D))); nums.forEach((n) => { n.textContent = fmt(n.dataset.to, k); }); if (k < 1) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    };
    const knPaint = () => {
      if (!kn.offsetParent) return;
      const vh = innerHeight, vw = innerWidth, r = kn.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) return;
      const flat = reduced || vw < 768;
      const run2 = Math.max(1, kn.offsetHeight - vh);
      const pr = flat ? 1 : Math.min(1, Math.max(0, (vh * 0.6 - r.top) / (run2 * 0.7 + vh * 0.6)));
      if (!flat) {
        const sl = Math.min(vw * 0.3, vh * 0.55), apex = vh - pr * (vh + sl), side = apex + sl;
        knTop.style.clipPath = `polygon(0 ${side}px, 50% ${apex}px, 100% ${side}px, 100% ${vh + 2}px, 0 ${vh + 2}px)`;
      }
      // 지붕이 화면을 다 덮고, 섹션이 화면에 고정된 상태에서 시작
      if (!played && pr >= 1 && r.top <= 0) run();
      if (flat && !played && r.top < vh * 0.55) run();
    };
    addEventListener('scroll', knPaint, { passive: true }); addEventListener('resize', knPaint); knPaint();
    addEventListener('iris:view', (ev) => { if (ev.detail && ev.detail.contains(kn)) { played = false; kn.classList.remove('is-in'); knPaint(); } });
  }

  /* 고객 후기 타이틀 줄 단위 등장 */
  const tmTitle = $('.tm__title');
  if (tmTitle) {
    if (reduced || !('IntersectionObserver' in window)) tmTitle.classList.add('is-in');
    else new IntersectionObserver((es, o) => es.forEach((e) => { if (e.isIntersecting) { tmTitle.classList.add('is-in'); o.disconnect(); } }), { threshold: 0.5 }).observe(tmTitle);
  }

  /* ERP 운영 데이터 카드: 화면에 들어오면 막대가 차오르고 'n건(n%)' 숫자가 0부터 올라감, 벗어나면 초기화 */
  const erData = $('.er-box--data');
  if (erData) {
    $$('.er-graph li', erData).forEach((li, k) => $('i', li).style.setProperty('--k', k));
    const ems = $$('.er-sat__bot li', erData).map((li, k) => {
      $('i', li).style.setProperty('--k', k); const em = $('em', li); em.style.setProperty('--k', k);
      const m = em.textContent.match(/(\d+)건\((\d+)%\)/); return { em, k, n: m ? +m[1] : 0, pc: m ? +m[2] : 0 };
    });
    let timers = [];
    const count = () => ems.forEach(({ em, k, n, pc }) => {
      const t0 = 600 + k * 100, dur = 700;
      timers.push(setTimeout(() => {
        const st = performance.now();
        const tick = (now) => { const q = Math.min(1, (now - st) / dur), e = 1 - Math.pow(1 - q, 3); const v = 0.25 + 0.75 * e; em.textContent = `${Math.round(n * v)}건(${Math.round(pc * v)}%)`; if (q < 1 && erData.classList.contains('is-play')) requestAnimationFrame(tick); };
        requestAnimationFrame(tick);
      }, t0));
    });
    const reset = () => { timers.forEach(clearTimeout); timers = []; ems.forEach(({ em, n, pc }) => (em.textContent = `${n}건(${pc}%)`)); };
    if (reduced || !('IntersectionObserver' in window)) erData.classList.add('is-play');
    else new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting && e.intersectionRatio >= 0.6 && !erData.classList.contains('is-play')) { reset(); ems.forEach(({ em, n, pc }) => (em.textContent = `${Math.round(n * .25)}건(${Math.round(pc * .25)}%)`)); erData.classList.add('is-play'); count(); }
      else if (!e.isIntersecting && e.intersectionRatio === 0) { erData.classList.remove('is-play'); reset(); }
    }), { threshold: [0, 0.65] }).observe(erData);
  }

  /* ERP 알림톡: 화면에 들어올 때 처음부터 떠오름 */
  const erPop = $('.er-pop');
  if (erPop && 'IntersectionObserver' in window) {
    new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) {
        if (!erPop.classList.contains('is-play')) erPop.getAnimations({ subtree: true }).forEach((a) => { a.currentTime = 0; });
        erPop.classList.add('is-play');
      } else erPop.classList.remove('is-play');
    }), { threshold: 0.5 }).observe(erPop);
  } else if (erPop) erPop.classList.add('is-play');

  /* ERP 이용신청서 자동화 흐름 모션: 화면에 들어올 때 처음부터 재생 */
  const erFlow = $('.er-flow');
  if (erFlow) { const fit = () => erFlow.style.setProperty('--efs', (erFlow.clientWidth || 1000) / 1000); addEventListener('resize', fit); fit(); } // 좁은 화면에서는 1000×560 장면을 통째로 축소
  if (erFlow && 'IntersectionObserver' in window) {
    new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) {
        if (!erFlow.classList.contains('is-play')) erFlow.getAnimations({ subtree: true }).forEach((a) => { a.currentTime = 0; });
        erFlow.classList.add('is-play');
      } else erFlow.classList.remove('is-play');
    }), { threshold: 0.35 }).observe(erFlow);
  } else if (erFlow) erFlow.classList.add('is-play');

  /* ERP AI 영정사진 모션: 화면에 들어올 때 처음부터 재생 */
  const erAi = $('.er-ai');
  if (erAi && 'IntersectionObserver' in window) {
    new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) {
        if (!erAi.classList.contains('is-play')) erAi.getAnimations({ subtree: true }).forEach((a) => { a.currentTime = 0; });
        erAi.classList.add('is-play');
      } else erAi.classList.remove('is-play');
    }), { threshold: 0.4 }).observe(erAi);
  } else if (erAi) erAi.classList.add('is-play');

  /* ERP 스마트 POS 모션: 화면에 들어올 때 처음부터 재생, 벗어나면 멈춤 */
  const erPos = $('.er-pos');
  if (erPos && 'IntersectionObserver' in window) {
    new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) {
        if (!erPos.classList.contains('is-play')) erPos.getAnimations({ subtree: true }).forEach((a) => { a.currentTime = 0; });
        erPos.classList.add('is-play');
      } else erPos.classList.remove('is-play');
    }), { threshold: 0.4 }).observe(erPos);
  } else if (erPos) erPos.classList.add('is-play');

  /* CTA(제톤 방식): 파란 화면 위로 흰 지붕(삼각형) 모양이 아래에서 솟아올라 화면을 덮음 → 덮인 부분만 글자색이 반전 */
  // 같은 모션을 ERP 페이지 하단 CTA에도 적용(흰 화면 위로 파란 지붕이 솟아오름)
  [[$('.er-cta--rise'), $('.er-cta--rise .er-cta__layer--top')]].forEach(([sec, top]) => {
    if (!sec || !top) return;
    const paint = () => {
      if (!sec.offsetParent) return;
      const vh = innerHeight, vw = innerWidth, r = sec.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) return;
      const run = Math.max(1, sec.offsetHeight - vh);
      const p = reduced ? 1 : Math.min(1, Math.max(0, (vh * 0.6 - r.top) / (run + vh * 0.6)));
      const sl = Math.min(vw * 0.3, vh * 0.55), apex = vh - p * (vh + sl), side = apex + sl;
      top.style.clipPath = `polygon(0 ${side}px, 50% ${apex}px, 100% ${side}px, 100% ${vh + 2}px, 0 ${vh + 2}px)`;
    };
    addEventListener('scroll', paint, { passive: true }); addEventListener('resize', paint); paint();
  });

  const ctaR = $('.cta--rise'), ctaTop = $('#ctaTop');
  if (ctaR && ctaTop) {
    const ctaPaint = () => {
      if (!ctaR.offsetParent) return;
      const vh = innerHeight, vw = innerWidth, r = ctaR.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) return;
      const run = Math.max(1, ctaR.offsetHeight - vh);
      const p = reduced ? 1 : Math.min(1, Math.max(0, (vh * 0.6 - r.top) / (run + vh * 0.6)));
      // 후기 섹션의 반대 순서: 화면을 채운 하늘색+파랑 빛이 아래로 가라앉고 바탕은 파랑→흰색, 글자는 흰색→진한 회색
      const e = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      const mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(',');
      const pin = ctaTop.parentElement, sh = pin.querySelector('.cshape');
      const bk = Math.min(1, Math.max(0, (e - 0.3) / 0.6));
      pin.style.background = `rgb(${mix([6, 88, 213], [255, 255, 255], bk)})`;
      if (sh) { sh.style.height = `calc(${(300 * (1 - e)).toFixed(1)}vh + 160px)`; sh.style.opacity = (0.85 * (1 - Math.max(0, (e - 0.75) / 0.25))).toFixed(3); }
      const tk = Math.min(1, Math.max(0, (e - 0.45) / 0.35));
      ctaR.style.setProperty('--cta-fg', `rgb(${mix([255, 255, 255], [33, 37, 41], tk)})`);
      ctaR.style.setProperty('--cta-btn', `rgb(${mix([255, 255, 255], [6, 88, 213], tk)})`);
      ctaR.style.setProperty('--cta-btn-fg', `rgb(${mix([6, 88, 213], [255, 255, 255], tk)})`);
    };
    // 그라데이션 전환 효과는 뺌(정적인 흰 화면)
  }
  const cta = $('.cta'), mark = $('.footer__mark');
  if (cta) {
    const clamp01 = (v) => Math.min(1, Math.max(0, v));
    const ease = (t) => 1 - Math.pow(1 - t, 3);
    const onScroll = () => {
      const vh = innerHeight;
      if (mark) {
        const f = mark.getBoundingClientRect();
        const m = reduced ? 1 : ease(clamp01((vh - f.top) / f.height));
        mark.style.transform = `translateY(${(1 - m) * 45}%)`;
      }
    };
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', onScroll);
    onScroll();
  }

  /* Jeton처럼 부드러운 관성 스크롤(Lenis). 섹션에 딱딱 멈추던 스크롤 스냅 대신 미끄러지듯 따라옴 */
  let lenis = null;
  if (window.Lenis && !reduced) {
    lenis = new Lenis({ duration: 1.15, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)) });
    window.__irisLenis = lenis;
    const raf = (time) => { lenis.raf(time); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
    // 로고 인트로 동안은 멈춰 있다가 끝나면 시작
    if (!document.body.classList.contains('intro-done')) {
      lenis.stop();
      const wait = setInterval(() => { if (document.body.classList.contains('intro-done')) { lenis.start(); clearInterval(wait); } }, 100);
    }
    // 페이지 안 링크(#…)도 같은 관성으로 이동
    $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
      const id = a.getAttribute('href');
      const target = id === '#top' ? 0 : (id.length > 1 && document.querySelector(id));
      if (target === null || target === false) return;
      e.preventDefault();
      lenis.scrollTo(target, { duration: 1.4 });
    }));
  }


  /* ERP 첫 섹션: 화면에 보이는 동안 6단계가 자동으로 이어서 재생되고 끝나면 처음부터 반복. 목록 항목을 누르면 해당 화면으로 */
  (() => {
    // Slide Text Button: data-btn-01="stagger" 글자를 한 자씩 나눠 0.01초씩 늦게 올라가게
    function button01(scope = document) {
      const staggerDelay = 0.01;
      scope.querySelectorAll('[data-btn-01="stagger"]').forEach((el) => {
        const text = el.textContent.trim();
        el.innerHTML = '';
        let charIndex = 0;
        text.split(/\s+/).forEach((word, i) => {
          if (i > 0) { const sp = document.createElement('span'); sp.className = 'word-space'; sp.textContent = ' '; sp.setAttribute('aria-hidden', 'true'); el.appendChild(sp); }
          const wordEl = document.createElement('span');
          wordEl.className = 'span-wrapper';
          [...word].forEach((ch) => { const c = document.createElement('span'); c.className = 'span-text'; c.textContent = ch; c.style.transitionDelay = `${charIndex * staggerDelay}s`; wordEl.appendChild(c); charIndex++; });
          el.appendChild(wordEl);
        });
      });
    }
    const s1 = $('.er-s1'); if (!s1) return;
    // 화면에 보이는 동안 자동 재생: 이용신청서 → 저장하기 → 현황판 → 모바일 부고장 → 위패·축문 → 서식·문서 → 처음으로 반복.
    // 목록 항목을 누르면 그 화면으로 바로 이동하고 거기서부터 이어서 재생(휠은 붙잡지 않음, 평소처럼 스크롤)
    const MAX = 5, HOLD = 2600, STEP_MS = 1900, FIRST_MS = 550, SAVE_MS = 1050; // SAVE_MS: 저장하기 버튼이 커지고 눌리는 모션 길이
    let step = 0, visible = false, autoT = 0, scrollMode = false;
    const holdOf = (n) => (n >= MAX ? HOLD : n === 0 ? FIRST_MS : n === 1 ? SAVE_MS : STEP_MS);
    const schedule = () => {
      clearTimeout(autoT);
      if (reduced || !visible || scrollMode) return;
      autoT = setTimeout(() => set(step >= MAX ? 0 : step + 1), holdOf(step));
    };
    const set = (n) => { step = Math.max(0, Math.min(MAX, n)); s1.dataset.step = step; schedule(); };
    set(0);
    button01(s1);
    // 데스크톱: 이 섹션을 화면에 고정해 두고, 스크롤할 때마다 이용신청서 → 저장하기 → 현황판 → 모바일 부고장 → 위패·축문 → 서식·문서 순으로 넘긴 뒤 다음 섹션으로
    const wrap = document.createElement('div'); wrap.className = 'er-s1wrap';
    s1.parentNode.insertBefore(wrap, s1); wrap.appendChild(s1);
    const PER = 0.36; // 한 단계당 스크롤 길이(화면 높이 비율) — 0.5 → 0.36으로 짧게
    const stTop = () => parseFloat(s1.style.top) || 0;
    // 스크롤로도 넘길 수 있지만, 각 단계 모션이 끝나면 다음 단계 위치로 저절로 스크롤해 넘어감
    // (이용신청서 → 저장하기 눌림 → 현황판 …, 마지막 서식·문서에서 멈춤 — 이후는 평소처럼 스크롤)
    let goT = 0;
    const stepY = (n) => wrap.getBoundingClientRect().top + scrollY - stTop() + innerHeight * PER * (n + 0.35);
    const autoGo = () => {
      clearTimeout(goT); goT = 0;
      return; /* 단계 모션이 끝나면 저절로 스크롤되던 것 끔(사용자 스크롤과 부딪혀 막히는 느낌) */
      if (!scrollMode || !s1.offsetParent || step >= MAX) return;
      const r = wrap.getBoundingClientRect();
      if (r.top > 1 || r.bottom < innerHeight * 0.9) return; // 섹션이 화면에 고정된 뒤에만(히어로를 보는 동안에는 저절로 넘어가지 않음)
      goT = setTimeout(() => {
        goT = 0;
        const y = stepY(step + 1);
        if (lenis) lenis.scrollTo(y, { duration: 0.9, easing: (x) => 1 - Math.pow(1 - x, 3) }); else scrollTo({ top: y, behavior: 'smooth' });
      }, holdOf(step));
    };
    // 위로 스크롤하면 자동 진행을 멈춰서(예약된 이동 취소) 히어로·이전 단계로 자유롭게 올라갈 수 있게 — 다시 아래로 내리면 재개
    let lastSY = scrollY, upHold = false;
    const onS = () => {
      if (!scrollMode || !s1.offsetParent) return;
      const sy = scrollY;
      if (sy < lastSY - 2) { upHold = true; clearTimeout(goT); goT = 0; }
      else if (sy > lastSY + 2) upHold = false;
      lastSY = sy;
      const r = wrap.getBoundingClientRect();
      if (r.top > 1) { clearTimeout(goT); goT = 0; }
      const y = stTop() - r.top;
      const n = Math.max(0, Math.min(MAX, Math.floor(y / (innerHeight * PER))));
      if (n !== step) { step = n; s1.dataset.step = n; if (!upHold) autoGo(); }
      else if (!goT && !upHold) autoGo();
    };
    const layout = () => {
      if (!s1.offsetParent) return;
      scrollMode = false; /* 스크롤 고정 끔: 화면에 보이면 단계가 자동으로 돌아가고, 스크롤하면 바로 다음 섹션으로 */
      wrap.classList.toggle('is-scroll', scrollMode);
      if (scrollMode) {
        clearTimeout(autoT);
        s1.style.top = `${Math.min(0, innerHeight - s1.offsetHeight)}px`;
        wrap.style.height = `${s1.offsetHeight + innerHeight * PER * (MAX + 0.7)}px`;
        onS();
      } else { wrap.style.height = ''; s1.style.top = ''; schedule(); }
    };
    addEventListener('scroll', onS, { passive: true });
    addEventListener('resize', layout);
    $$('.er-s1__pick', s1).forEach((b) => b.addEventListener('click', () => {
      const n = +b.dataset.go;
      if (!scrollMode) { set(n); return; }
      const y = wrap.getBoundingClientRect().top + scrollY - stTop() + innerHeight * PER * (n + 0.3);
      if (lenis) lenis.scrollTo(y, { duration: 0.8 }); else scrollTo({ top: y, behavior: 'smooth' });
    }));
    // 처음 들어올 때 글자 나타남: 제목은 줄마다 아래에서 올라오고, 목록·이미지가 이어서
    const ttl = $('.er-s1__title', s1);
    if (ttl && !ttl.querySelector('.ln')) ttl.innerHTML = ttl.innerHTML.split(/<br\s*\/?>/i).map((t, i) => `<span class="ln"><span style="--i:${i}">${t}</span></span>`).join('');
    $$('.er-s1__list li', s1).forEach((li, i) => li.style.setProperty('--i', i));
    const intro = () => { s1.classList.remove('is-in'); void s1.offsetWidth; requestAnimationFrame(() => s1.classList.add('is-in')); };
    new IntersectionObserver((es, o) => es.forEach((en) => { if (en.isIntersecting) { intro(); o.disconnect(); } }), { threshold: 0.2 }).observe(s1);
    requestAnimationFrame(layout);
    new IntersectionObserver((es) => es.forEach((en) => { const was = visible; visible = en.isIntersecting; if (reduced && visible) set(MAX); else if (visible && !was) set(0); else schedule(); }), { threshold: 0.3 }).observe(s1); /* 화면에 들어올 때마다 이용신청서부터 */
    const s1img = $('.er-s1__img', s1);
    // 이미지 무대(760×500)를 상자 폭에 맞춰 축소
    const s1stage = $('.s1v__stage', s1);
    if (s1stage && window.ResizeObserver) new ResizeObserver(() => { const w = s1img.clientWidth; if (w) s1stage.style.transform = Math.abs(w - 700) < 1 ? 'none' : `scale(${w / 700})`; }).observe(s1img);
    // ERP 화면으로 들어올 때마다 처음부터
    addEventListener('iris:view', (ev) => { if (ev.detail && ev.detail.contains(s1)) { set(0); requestAnimationFrame(() => { layout(); intro(); }); } });
  })();

  /* ERP 기능 행(스마트 POS·재고관리·운영 데이터·AI 영정사진): 한 번 스크롤하면 다음 행이 화면 정가운데로 맞춰지고,
     거기서 다시 스크롤하면 그다음 행으로 넘어감(마지막 행에서 더 내리면/첫 행에서 더 올리면 평소처럼 자유 스크롤) — 데스크톱 휠 기준 */
  (() => {
    const erView = $('#erp'); if (!erView) return;
    const absTop = (el) => { let t = 0; for (let e = el; e; e = e.offsetParent) t += e.offsetTop; return t; };
    let busy = false, lastWheel = 0, quietTimer = 0;
    const go = (y) => {
      busy = true;
      const end = () => { clearTimeout(quietTimer); quietTimer = setTimeout(() => (busy = false), 220); }; // 트랙패드 관성이 멎을 때까지 다음 이동 보류
      if (lenis) lenis.scrollTo(y, { duration: 0.9, easing: (x) => 1 - Math.pow(1 - x, 3), force: true, lock: true, onComplete: end });
      else { scrollTo({ top: y, behavior: 'smooth' }); setTimeout(end, 700); }
      setTimeout(() => { if (busy) end(); }, 1300);
    };
    addEventListener('wheel', (e) => {
      return; /* ERP 기능 행: 휠을 가로채 한 행씩 끊어 이동하던 방식 끔 → 모시다·부고드림과 같은 자연스러운 가운데 맞춤 사용 */
      const now = performance.now(), gap = now - lastWheel; lastWheel = now;
      if (busy) { e.preventDefault(); e.stopImmediatePropagation(); if (gap < 220) { clearTimeout(quietTimer); quietTimer = setTimeout(() => (busy = false), 220); } return; }
      if (Math.abs(e.deltaY) < 2) return;
      const vh = innerHeight, cur = (lenis ? lenis.scroll : scrollY) + vh / 2, down = e.deltaY > 0;
      const centers = $$('.er-rows .er-row', erView).map((r) => absTop(r) + r.offsetHeight / 2);
      const bn = $('.er-bn', erView), bnC = bn ? absTop(bn) + Math.min(bn.offsetHeight, vh) / 2 : null; /* 마지막 행 다음 멈춤: 신규 고객사 혜택 */
      if (bnC) centers.push(bnC);
      if (!down && bnC && cur > bnC + 6) return; // 혜택 아래(CTA·푸터)에서 올라올 때는 평소 스크롤
      const target = down ? centers.find((c) => c > cur + 6) : [...centers].reverse().find((c) => c < cur - 6);
      if (target === undefined || Math.abs(target - cur) > vh * (target === bnC ? 1.3 : 0.95)) return; // 행 구간 밖이면 평소 스크롤
      e.preventDefault(); e.stopImmediatePropagation();
      go(target - vh / 2);
    }, { capture: true, passive: false });
  })();

  /* Reveal: 글과 이미지가 화면에 들어올 때 아래에서 서서히 올라옴 */
  const revealGroups = [
    ['.voices__desc', '.pager'],
    ['.num-row'],
  ];
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      // 메뉴 이동 등으로 건너뛰어 이미 화면 위로 지나간 요소도 보이게 처리
      if (!e.isIntersecting && e.boundingClientRect.bottom > 0) return;
      const el = e.target;
      io.unobserve(el);
      el.classList.add('is-in');
      // 끝나면 클래스를 지워 카드 호버 등 원래 transition을 되살림
      setTimeout(() => { el.classList.remove('reveal', 'is-in'); el.style.transitionDelay = ''; }, 1100 + parseFloat(el.style.transitionDelay || 0) * 1000);
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });
  const initReveal = (root = document) => revealGroups.forEach((group) => {
    let i = 0;
    group.forEach((sel) => $$(sel, root).forEach((el) => {
      el.classList.remove('is-in');
      el.classList.add('reveal');
      el.style.transitionDelay = `${(i++ * 0.12).toFixed(2)}s`;
      io.unobserve(el); io.observe(el);
    }));
  });
  initReveal();
  addEventListener('iris:view', (ev) => { if (ev.detail && ev.detail.id === 'top') initReveal(ev.detail); });

  const splitChars = (el) => {
    $$('.ln', el).forEach((ln) => {
      const t = ln.textContent; ln.textContent = '';
      [...t].forEach((c) => { const sp = document.createElement('span'); sp.className = 'ch'; sp.textContent = c; ln.appendChild(sp); });
    });
    return $$('.ch', el);
  };
  const clampU = (v) => Math.min(1, Math.max(0, v));
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const easeIO = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const lerp = (a, b, t) => a + (b - a) * t;

  /* 2. 어두운 바탕에서 카랩처럼 문장이 한 줄씩 아래에서 흐릿하게 떠오르고, 사진들이 차례로 올라온 뒤 왼쪽으로 계속 흐름 */
  const mom = $('.moments');
  if (mom) {
    const pin = $('.moments__pin', mom), stageEl = $('.moments__stage', mom);
    const head = $('.moments__head', mom), row = $('.moments__row', mom), track = $('#momTrack');
    $$('.mphoto', track).forEach((m) => { const c = m.cloneNode(true); c.setAttribute('aria-hidden', 'true'); $$('img', c).forEach((im) => (im.alt = '')); track.appendChild(c); });
    const items = $$('.mphoto', track);
    { const n = items.length / 2; items.forEach((m, i) => m.style.setProperty('--pi', i % n)); }
    // 문장: 글자를 칠하며 읽히는 방식 대신, 섹션이 화면에 자리잡으면 줄마다 차례로 아래에서 떠오름
    const setLines = (on) => { head.classList.toggle('is-in', on); mom.classList.toggle('is-show', on); };
    const logos = $('.mlogos', mom), tiles = $$('.mlogo', logos);
    const ease = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    let base = null;
    const gather = (k) => {
      if (k <= 0) { if (base) { items.forEach((m) => { m.style.transform = ''; m.style.opacity = ''; }); base = null; } row.style.opacity = ''; return; }
      if (!base) {
        const lr = logos.getBoundingClientRect(), cx = lr.left + lr.width / 2, cy = lr.top + lr.height / 2;
        base = items.map((m) => {
          const r = m.querySelector('.mphoto__img').getBoundingClientRect();
          const vis = r.right > -200 && r.left < innerWidth + 200;
          return { vis, dx: (cx - (r.left + r.width / 2)) / L.cs, dy: (cy - (r.top + r.height / 2)) / L.cs, s: 150 / Math.max(r.width / L.cs, r.height / L.cs) };
        });
      }
      items.forEach((m, i) => {
        const b0 = base[i];
        if (!b0.vis) { m.style.opacity = '0'; return; }
        m.style.transform = `translate(${(b0.dx * k).toFixed(1)}px, ${(b0.dy * k).toFixed(1)}px) scale(${(1 + (b0.s - 1) * k).toFixed(3)})`;
        m.style.opacity = (1 - clampU((k - 0.35) / 0.6)).toFixed(3); // 모이면서 하얗게 사라짐
      });
    };
    let L = null;
    const measure = () => {
      const vh = innerHeight, mobile = innerWidth <= 1023;
      // 피그마 769:28986: 위 60 · 문장과 사진 줄 사이 140 · 사진 줄 100% 크기 · 둘을 묶어 화면 세로 가운데
      const hh = head.offsetHeight, ROW = 343;
      const cs = mobile ? 0.6 : Math.max(0.6, Math.min(1, (vh - 60 - hh - 127 - 60) / ROW));
      const gap = mobile ? 48 : 127 * Math.max(0.6, Math.min(1, cs));
      const total = hh + gap + ROW * cs;
      const slot = mobile ? vh * 0.18 : 60 + Math.max(0, (vh - 60 - total) / 2 - 15);
      head.style.top = `${slot}px`;
      const rowTop = slot + hh + gap;
      row.style.top = `${rowTop}px`;
      row.style.transform = `translateX(-50%) scale(${cs})`;
      logos.style.top = `${rowTop + (343 * cs) / 2}px`;
      logos.style.setProperty('--ls', Math.min(1, cs * 1.05).toFixed(3));
      L = { cs };
    };
    const tick = () => {
      if (!L) return;
      const vh = innerHeight, r = pin.getBoundingClientRect();
      if (r.bottom < -vh || r.top > vh * 1.5) { mom.classList.remove('is-flow'); return; }
      const p = reduced ? 1 : clampU(-r.top / (r.height - vh));
      // 사진 카드는 움직임 없이 제자리(문장만 스크롤에 따라 채워짐)
      if (reduced || r.top < vh * 0.45) setLines(true); else if (r.top > vh * 0.9) setLines(false); // 위로 다시 올리면 처음 상태로
      // 세 장면: ① 오래된 문제 → ② 기술로 해결 → ③ 흐르던 사진들이 가운데 하나의 네모로 모였다가, 네모가 4개로 펼쳐지며 서비스 로고가 나타남
      const stage = 2; // 첫 문장('수기로 하는 업무…')을 빼서 파란 문장 한 장면만
      if (head.dataset.stage !== String(stage)) head.dataset.stage = stage;
      const gA = 0; // 사진 모이기 없음
      const gB = 0;
      gather(gA);
      logos.classList.toggle('is-on', gB === 1);
      mom.classList.toggle('is-flow', (reduced || r.top < vh * 0.3) && gA === 0);
      mom.classList.toggle('is-gather', gA > 0);

    };
    const all = () => { measure(); tick(); };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(all);
    addEventListener('load', all);
    addEventListener('scroll', tick, { passive: true });
    addEventListener('resize', all);
    all();
  }

  /* Clients' Voices 캐러셀: 마지막 카드 다음에 첫 카드가 이어지는 무한 루프 */
  const vTrack = $('#voicesTrack');
  const viewport = $('#voicesViewport');
  if (vTrack) {
    const originals = $$('.review', vTrack);
    const total = originals.length;
    originals[0].classList.add('review--first');
    // 앞뒤로 한 벌씩 복제해 끊김 없이 이어 보이게 함
    const clone = (c) => {
      const n = c.cloneNode(true);
      n.setAttribute('aria-hidden', 'true');
      $$('img', n).forEach((i) => (i.alt = ''));
      return n;
    };
    originals.forEach((c) => vTrack.appendChild(clone(c)));
    [...originals].reverse().forEach((c) => vTrack.insertBefore(clone(c), vTrack.firstChild));
    const cards = $$('.review', vTrack);
    const cur = $('#pagerCurrent');
    const fill = $('#pagerFill');
    const prev = $('#prevBtn');
    const next = $('#nextBtn');
    $('#pagerTotal').textContent = String(total);
    let pos = total; // 원본 첫 카드 위치

    const step = () => cards[0].getBoundingClientRect().width + parseFloat(getComputedStyle(vTrack).gap || 0);
    const markOut = () => {
      const right = innerWidth;
      const left = viewport.getBoundingClientRect().left;
      cards.forEach((c) => {
        const r = c.getBoundingClientRect();
        // 왼쪽으로 빠져나간 카드만 그림자를 꺼서 첫 카드 옆으로 그림자가 비치지 않게
        c.classList.toggle('is-left', r.left < left - 1);
      });
    };
    const place = (animate) => {
      vTrack.style.transition = animate ? '' : 'none';
      vTrack.style.transform = `translateX(${-pos * step()}px)`;
      if (!animate) { vTrack.offsetWidth; vTrack.style.transition = ''; }
    };
    // 복제 구간으로 넘어갔으면 같은 카드의 원본 위치로 순간 이동
    const normalize = () => {
      if (pos >= total * 2) { pos -= total; place(false); }
      else if (pos < total) { pos += total; place(false); }
    };
    const go = (d) => {
      normalize();
      pos += d;
      place(true);
      const index = ((pos - total) % total + total) % total;
      cur.textContent = String(index + 1);
      fill.style.width = `${((index + 1) / total) * 100}%`;
    };
    prev.addEventListener('click', () => go(-1));
    next.addEventListener('click', () => go(1));
    vTrack.addEventListener('transitionend', (e) => {
      if (e.target !== vTrack) return;
      normalize();
      markOut();
    });
    addEventListener('resize', () => { place(false); markOut(); });

    // 드래그 / 스와이프
    let startX = null, dx = 0;
    viewport.addEventListener('pointerdown', (e) => {
      normalize();
      startX = e.clientX; dx = 0;
      viewport.classList.add('is-dragging');
      vTrack.style.transition = 'none';
    });
    addEventListener('pointermove', (e) => {
      if (startX === null) return;
      dx = e.clientX - startX;
      vTrack.style.transform = `translateX(${-pos * step() + dx}px)`;
    });
    addEventListener('pointerup', () => {
      if (startX === null) return;
      viewport.classList.remove('is-dragging');
      vTrack.style.transition = '';
      go(Math.abs(dx) > 60 ? (dx < 0 ? 1 : -1) : 0);
      startX = null;
    });
    // 키보드
    viewport.tabIndex = 0;
    viewport.setAttribute('aria-label', '고객 후기, 좌우 방향키로 이동');
    viewport.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') go(1);
      if (e.key === 'ArrowLeft') go(-1);
    });

    // 자동 재생: 화면에 보일 때만 3초마다 다음 카드로, 직접 넘기면 타이머 재시작
    // (이미 돌고 있으면 유지하고, 직접 넘겼을 때만 3초를 처음부터 다시 셈)
    let timer = null, inView = false, dragging = false;
    const stop = () => { clearInterval(timer); timer = null; };
    const start = (restart) => {
      if (timer && !restart) return;
      stop();
      if (!reduced && inView && !document.hidden && !dragging) timer = setInterval(() => go(1), 3000);
    };
    [prev, next].forEach((btn) => btn.addEventListener('click', () => start(true)));
    viewport.addEventListener('pointerdown', () => { dragging = true; stop(); });
    addEventListener('pointerup', () => { if (dragging) { dragging = false; start(true); } });
    viewport.addEventListener('keydown', () => start(true));
    document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
    // 카드가 대부분 보일 때부터 셈 시작
    new IntersectionObserver(([e]) => { inView = e.isIntersecting; inView ? start() : stop(); }, { threshold: 0.6 }).observe(viewport);

    place(false);
    go(0);
    requestAnimationFrame(markOut);
  }

  /* 숫자로 증명하는 아이리스: 자릿수마다 숫자 띠가 위에서 아래로 굴러 내려와 제자리에 멈춤 (슬롯/주행거리계 방식)
     모든 자릿수가 똑같이 한 바퀴(10칸) 돌고 멈추므로 큰 숫자·작은 숫자 모두 같은 리듬으로 자연스럽게 떨어짐.
     왼쪽 자릿수부터 살짝씩 늦게 출발해 오른쪽으로 물결치듯 내려앉음. 화면을 완전히 벗어나면 다시 처음 상태로 */
  const numSec = $('.numbers');
  if (numSec) {
    const cols = [];
    $$('.js-count', numSec).forEach((el, n) => {
      const str = el.dataset.to;
      el.textContent = '';
      el.setAttribute('aria-label', str);
      el.classList.add('roll');
      [...str].forEach((ch, i) => {
        const col = document.createElement('span');
        col.className = 'roll__col';
        col.setAttribute('aria-hidden', 'true');
        const strip = document.createElement('span');
        strip.className = 'roll__strip';
        // 0~9를 두 번 쌓은 띠: 아래쪽(목표+10)에서 출발해 위쪽(목표)으로 띠가 내려오며 숫자가 위에서 떨어지듯 보임
        for (let k = 0; k < 20; k++) { const d = document.createElement('span'); d.textContent = k % 10; strip.appendChild(d); }
        // 자릿수 폭은 실제 목표 숫자 폭에 맞춤(1처럼 좁은 숫자도 원래 간격 유지)
        const sizer = document.createElement('span');
        sizer.className = 'roll__sizer';
        sizer.textContent = ch;
        col.append(sizer, strip);
        el.appendChild(col);
        cols.push({ strip, d: +ch, delay: n * 120 + i * 90 });
      });
    });
    const reset = () => cols.forEach(({ strip, d }) => { strip.style.transition = 'none'; strip.style.transform = `translateY(${-(d + 10) * 10 / 2}%)`; });
    const run = () => cols.forEach(({ strip, d, delay }) => {
      strip.style.transition = reduced ? 'none' : `transform 1.9s cubic-bezier(.16,1,.3,1) ${delay}ms`;
      strip.style.transform = `translateY(${-d * 10 / 2}%)`;
    });
    reset();
    if (reduced) run();
    const list = $('.numbers__list', numSec);
    new IntersectionObserver(([e]) => { if (e.isIntersecting) { void list.offsetWidth; run(); } }, { threshold: 0.35 }).observe(list);
    new IntersectionObserver(([e]) => { if (!e.isIntersecting && !reduced) reset(); }, { threshold: 0 }).observe(list);
  }

  /* 아이리스 ERP 모션그래픽 (5초)
     이용신청서 → 오른쪽 'AI 영정사진 제작' 버튼으로 다가가며 버튼이 크게 떠오름 → 누름 → 물러나며 화면이 아래로 내려가고
     위에서 'AI 영정사진 제작하기' 창이 나타남 → 의상(남성 정장 1) 선택 → 제작하기 → 빛이 지나가며 영정사진이 만들어짐 */
  const mg = $('#erpMg');
  if (mg) {
    const stage = $('.mg__stage', mg), f = $$('.ep__f', mg); // [이용신청서, 버튼 확대, 의상 선택, 결과]
    const patch = $('.ep__patch', mg), gen = $('.ep__gen', mg), tap = $('.ep__tap', mg);
    const W0 = 2000, H0 = 1250, DUR = 5000, K = 1.82, PAN = 430;
    const ease = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const cl = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
    const seg = (t, a, b) => ease(cl(t, a, b));
    const lerp = (a, b, k) => a + (b - a) * k;
    const Z_IN = [450, 1250], X_POP = [1250, 1500], T_TAP1 = 1750, X_BACK = [1950, 2100], Z_OUT = [2100, 2650],
      PAN_T = [2650, 3250], T_TAP2 = 3450, X_SEL = [3550, 3750], T_TAP3 = 3950, GEN = [4100, 4750];
    // 누르는 자리 [시각, x, y] (무대 좌표)
    const TAPS = [[T_TAP1, 1257, 816], [T_TAP2, 1089, 870], [T_TAP3, 1100, 1070]];
    let raf = null, t0 = 0;
    const render = (t) => {
      const W = mg.clientWidth, H = mg.clientHeight, base = Math.max(W / W0, H / H0);
      stage.style.transform = `translate(${(W - W0 * base) / 2}px, ${(H - H0 * base) / 2}px) scale(${base})`;
      // 1) 버튼 쪽으로 다가감 → 같은 배율에서 버튼이 떠오른 장면으로 바뀜 → 다시 원래 장면으로 돌아와 물러남
      const z = t < Z_OUT[0] ? lerp(1, K, seg(t, Z_IN[0], Z_IN[1])) : lerp(K, 1, seg(t, Z_OUT[0], Z_OUT[1]));
      const pan = seg(t, PAN_T[0], PAN_T[1]) * PAN;
      f[0].style.transform = `translateY(${pan}px) scale(${z})`;
      f[1].style.transform = `scale(${z / K})`;
      f[1].style.opacity = t < X_BACK[0] ? cl(t, X_POP[0], X_POP[1]) : 1 - cl(t, X_BACK[0], X_BACK[1]);
      // 2) 화면이 아래로 내려가며 위에서 창이 나타남(배경 이용신청서는 어둡게)
      f[2].style.transform = `translateY(${pan - PAN}px)`;
      f[2].style.opacity = t < X_SEL[1] ? cl(t, PAN_T[0], PAN_T[0] + 350) : 0;
      // 3) 의상 선택 → 목록이 닫힌 화면(결과 자리는 아직 비어 있음)
      f[3].style.opacity = cl(t, X_SEL[0], X_SEL[1]);
      // 4) 제작하기 → 은은한 빛이 위에서 아래로 지나가며 영정사진이 드러남
      const gk = seg(t, GEN[0], GEN[1]), gy = lerp(-120, 454, gk);
      patch.style.opacity = t < X_SEL[0] ? 0 : 1; // 결과 사진은 제작하기 전까지 빈 자리로 가려 둠
      patch.style.clipPath = `inset(${Math.max(0, gy + 60)}px 0 0 0)`;
      gen.style.opacity = t > GEN[0] && t < GEN[1] + 150 ? 1 - cl(t, GEN[1] - 100, GEN[1] + 150) : 0;
      gen.style.transform = `translateY(${gy}px)`;
      gen.style.clipPath = `inset(${Math.max(0, -gy)}px 0 ${Math.max(0, gy + 120 - 450)}px 0)`;
      // 누르기 표시
      const tc = TAPS.find(([a]) => t > a - 180 && t < a + 300);
      if (tc) {
        const [a, x, y] = tc;
        tap.style.opacity = Math.min(cl(t, a - 180, a - 60), 1 - cl(t, a + 150, a + 300));
        tap.style.left = `${x}px`; tap.style.top = `${y}px`;
        tap.style.transform = `scale(${t > a - 40 && t < a + 110 ? 0.82 : 1})`;
      } else tap.style.opacity = 0;
    };
    const loop = () => { const t = performance.now() - t0; render(Math.min(t, DUR)); if (t < DUR) raf = requestAnimationFrame(loop); };
    mg.dur = DUR;
    mg.play = () => { cancelAnimationFrame(raf); if (reduced) { render(DUR); return; } t0 = performance.now(); loop(); };
    mg.stop = () => cancelAnimationFrame(raf);
    mg.seek = (t) => { cancelAnimationFrame(raf); render(t); };
    render(0);
    addEventListener('resize', () => render(Math.min(performance.now() - t0, DUR)));
  }

  /* 부고드림 모션그래픽 (7.4초 + 1초 머묾, 반복, 피그마 706:12479) — 아이폰 기본 전환 그대로
     1-1 '현황판 사진 등록'이 눌리면 카메라 화면이 부드럽게 페이드되며 나타남(1-2) → 셔터가 눌리며 촬영 순간 화면이 깜빡 →
     부고장 화면(1-3)이 부드럽게 페이드되며 나타남 → 휴대폰이 천천히 1.4배로 다가온 뒤 모든 칸의 테두리가 동시에 잠깐 파랗게 물들며 값이 한 번에 입력되고 테두리는 다시 회색 → 1초 머문 뒤 반복 */
  const bd = $('#bugoMg');
  if (bd) {
    const stage = $('.mg__stage', bd), phone = $('.b3__phone', bd), board = $('.b3__board img', bd);
    const s1 = $('.b3__s1', bd), s2 = $('.b3__s2', bd), s3 = $('.b3__s3', bd), flds = $$('.b3__ai', bd);
    const press = $('.b3__press', bd), shut = $('.b3__shut', bd), blink = $('.b3__blink', bd);
    const W0 = 780, H0 = 480, DUR = 5000;
    const cl = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
    const outQ = (t) => 1 - Math.pow(1 - t, 5), ioC = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2), sine = (t) => (1 - Math.cos(Math.PI * t)) / 2;
    const ENTER = [0, 900], TAP = [1250, 1650], FADE1 = [1600, 2100], SHUT = [3100, 3360], BLINK = [3130, 3420], FADE2 = [3500, 3900], ZOOM = [3850, 4750], FILL = 4050, HIT = 700;
    const bump = (t, [a, b]) => { const k = cl(t, a, b); return k <= 0 || k >= 1 ? 0 : Math.sin(Math.PI * k); }; // 눌림: 0 → 1 → 0
    let raf = null, t0 = 0;
    const render = (t) => {
      const W = bd.clientWidth, H = bd.clientHeight, base = Math.max(W / W0, H / H0);
      stage.style.transform = `translate(${(W - W0 * base) / 2}px, ${(H - H0 * base) / 2}px) scale(${base})`;
      // 1-1: CTA 버튼이 눌림(살짝 어두워짐)
      press.style.opacity = bump(t, TAP).toFixed(3);
      // 1-1 → 1-2 → 1-3: 다음 화면이 위에 겹쳐지며 자연스럽게 페이드(위치 이동 없음)
      const u = sine(cl(t, FADE1[0], FADE1[1])), d = sine(cl(t, FADE2[0], FADE2[1]));
      s1.style.transform = s2.style.transform = s3.style.transform = 'none';
      s1.style.filter = s2.style.filter = '';
      s1.style.visibility = u >= 1 ? 'hidden' : 'visible';
      s2.style.opacity = u.toFixed(3); s2.style.visibility = u <= 0 || d >= 1 ? 'hidden' : 'visible';
      s3.style.opacity = d.toFixed(3); s3.style.visibility = d <= 0 ? 'hidden' : 'visible';
      // 자동 입력: 모든 칸이 동시에 한 번에
      flds.forEach((f) => { f.classList.toggle('is-fill', t >= FILL + 80); f.classList.toggle('is-hit', t >= FILL); }); // 파란 테두리는 끝까지 유지
      // 셔터 눌림, 촬영 순간 깜빡
      shut.style.transform = `scale(${1 - 0.14 * bump(t, SHUT)})`;
      blink.style.opacity = (0.75 * bump(t, BLINK)).toFixed(3);
      // 휴대폰: 시작할 때 살짝 다가오고, 1-3에서 천천히 1.4배로(피그마)
      const e0 = outQ(cl(t, ENTER[0], ENTER[1])), z = sine(cl(t, ZOOM[0], ZOOM[1]));
      phone.style.transform = `translateY(${(96 * z).toFixed(2)}px) scale(${((0.97 + 0.03 * e0) * (1 + 0.4 * z)).toFixed(4)})`;
      phone.style.opacity = e0 * 1.5 < 1 ? (e0 * 1.5).toFixed(3) : '';
    };
    const HOLD = 2500; // 값이 파란 테두리와 함께 채워진 화면에서 끝내고 2.5초 머문 뒤 처음부터 다시
    const loop = () => { let t = performance.now() - t0; if (t > DUR + HOLD) { t0 = performance.now(); t = 0; } render(Math.min(t, DUR)); raf = requestAnimationFrame(loop); };
    bd.dur = DUR;
    bd.play = () => { cancelAnimationFrame(raf); if (reduced) { render(DUR); return; } t0 = performance.now(); loop(); };
    bd.stop = () => cancelAnimationFrame(raf);
    bd.seek = (t) => { cancelAnimationFrame(raf); render(t); };
    render(0);
    addEventListener('resize', () => render(Math.min(performance.now() - t0, DUR)));
  }

  /* 추모리 모션그래픽 (6.9초 반복, 보관함 사진으로 포커스 이동 → 캔버스로 이동, 피그마 706:16084 중 1-4~1-6, 2배 해상도 프레임)
     1-4 → 사진 보관함 사진에 보라 테두리가 생기며 살짝(10%) 커지고 연한 보라 빛(1-5) →
     캔버스 사진이 그 사진으로 교체(1-6) → 교체된 캔버스를 중심으로 천천히 클로즈업(1.18배) → 머문 뒤 물러나며 1-4로 돌아가 반복 */
  const cm = $('#chumoMg');
  if (cm) {
    const stage = $('.mg__stage', cm), f = $$('.c6__f', cm); // f[0]=1-4, f[1]=1-5, f[2]=1-6
    const W0 = 780, H0 = 480, DUR = 6800;
    const cl = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
    const outC = (t) => 1 - Math.pow(1 - t, 3), sine = (t) => (1 - Math.cos(Math.PI * t)) / 2;
    // 카메라 층(클로즈업용): 프레임과 조각을 모두 담음
    const cam = document.createElement('div'); cam.className = 'c6__cam';
    while (stage.firstChild) cam.appendChild(stage.firstChild);
    stage.appendChild(cam);
    // 보관함 사진(보라 테두리 포함) 정확한 영역: x128 y325 57×71
    const TX = 128, TY = 325, TW = 57, TH = 71;
    const PIECES = [
      [5, TX, TY, TW, TH, 600, 400, 'lift'],        // 1-5: 보관함 사진 강조
      [6, 306, 118, 330, 190, 1000, 450, 'fade'],   // 1-6: 사진을 누르면 바로 캔버스 사진 교체
      [6, 116, 314, 76, 92, 1100, 420, 'back'],     // 보관함 사진은 제자리로
    ];
    const BASE = [[0, 4], [1500, 6]];
    const BACK = [6100, DUR];
    const pcs = PIECES.map(([n, x, y, w, h, a, d, mode]) => {
      const el = document.createElement('div'); el.className = 'c6__pc';
      Object.assign(el.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px`, zIndex: mode === 'back' ? 3 : (mode === 'lift' ? 5 : 2), borderRadius: mode === 'lift' ? '3px' : '' });
      const im = document.createElement('img'); im.alt = ''; im.src = f[n - 4].src; im.style.left = `${-x}px`; im.style.top = `${-y}px`;
      el.appendChild(im); cam.appendChild(el);
      return { el, n, a, d, mode };
    });
    const glow = document.createElement('div'); glow.className = 'c6__glow';
    Object.assign(glow.style, { left: `${TX}px`, top: `${TY}px`, width: `${TW}px`, height: `${TH}px` });
    cam.appendChild(glow);
    // 클로즈업 초점: 교체된 캔버스 사진 가운데
    const FX = 471, FY = 213, ZOOM = 1.32;
    let raf = null, t0 = 0;
    const render = (t) => {
      const W = cm.clientWidth, H = cm.clientHeight, base = Math.max(W / W0, H / H0);
      stage.style.transform = `translate(${(W - W0 * base) / 2}px, ${(H - H0 * base) / 2}px) scale(${base})`;
      // 카메라: 캔버스 사진이 바뀌는 동안 함께 클로즈업 → 끝난 화면에서 3초 이상 머묾 → 물러나며 처음으로
      // [시각, 초점 x, 초점 y, 배율] — 전체 화면에서 사진 선택 → 바로 교체 → 바뀐 캔버스로 한 번만 천천히 다가감 → 머묾 → 물러남
      const CAMK = [[0, 390, 240, 1], [1000, 390, 240, 1], [2600, FX, FY, ZOOM], [5600, FX, FY, ZOOM], [6500, 390, 240, 1], [DUR, 390, 240, 1]];
      // 화면 밖으로 나가지 않게 각 지점을 미리 맞춘 뒤 그 사이를 곧은 대각선으로 이동(중간에 꺾이지 않음)
      const K = CAMK.map(([k, x, y, z]) => { const hw = W0 / 2 / z, hh = H0 / 2 / z; return [k, Math.min(W0 - hw, Math.max(hw, x)), Math.min(H0 - hh, Math.max(hh, y)), z]; });
      let j = 1; while (j < K.length - 1 && K[j][0] < t) j++;
      const [ka, xa, ya, za] = K[j - 1], [kb, xb, yb, zb] = K[j], kk = sine(cl(t, ka, kb));
      const sc = za + (zb - za) * kk, cx = xa + (xb - xa) * kk, cy = ya + (yb - ya) * kk;
      cam.style.transform = `translate(${(W0 / 2 - cx * sc).toFixed(2)}px, ${(H0 / 2 - cy * sc).toFixed(2)}px) scale(${sc.toFixed(4)})`;
      // 보관함 사진 강조: 테두리와 함께 10% 커지고, 연한 빛 — 교체 직전에 원래대로
      const lk = outC(cl(t, 600, 1000)) * (1 - sine(cl(t, 1500, 1900)));
      const lsc = `scale(${(1 + 0.1 * lk).toFixed(4)})`;
      glow.style.opacity = lk.toFixed(3); glow.style.transform = lsc;
      let b = 4; BASE.forEach(([at, n]) => { if (t >= at) b = n; });
      const back = sine(cl(t, BACK[0], BACK[1]));
      f.forEach((im, i) => {
        const n = i + 4;
        if (n === 4 && back > 0) { im.style.opacity = back; im.style.zIndex = 4; return; }
        im.style.zIndex = '';
        im.style.opacity = n === b ? 1 : 0;
      });
      pcs.forEach((p) => {
        const q = cl(t, p.a, p.a + p.d);
        if (p.n <= b || q <= 0) { p.el.style.opacity = 0; p.el.style.transform = ''; return; }
        if (p.mode === 'lift') { p.el.style.opacity = lk.toFixed(3); p.el.style.transform = lsc; }
        else { p.el.style.opacity = outC(q); p.el.style.transform = ''; }
      });
    };
    const loop = () => { let t = performance.now() - t0; if (t > DUR) { t0 = performance.now(); t = 0; } render(t); raf = requestAnimationFrame(loop); };
    cm.dur = DUR;
    cm.play = () => { cancelAnimationFrame(raf); if (reduced) { render(2400); return; } t0 = performance.now(); loop(); };
    cm.stop = () => cancelAnimationFrame(raf);
    cm.seek = (t) => { cancelAnimationFrame(raf); render(t); };
    render(0);
    addEventListener('resize', () => render(Math.min(performance.now() - t0, DUR)));
  }

  /* 서비스 패널: 화면 가운데를 지나는 패널을 활성으로 — 그 패널의 모션만 처음부터 재생하고 나머지는 멈춤 */
  const panels = $$('.svc-panel');
  // 서비스 패널 글자: 제목·설명을 줄 단위로 나눠 아래에서 한 줄씩 올라오게 함(버튼은 마지막에 떠오름)
  panels.forEach((p) => {
    let n = 0;
    $$('.svc-panel__title, .svc-panel__desc', p).forEach((el) => {
      el.innerHTML = el.innerHTML.split(/<br\s*\/?>/i).map((t) => `<span class="sl"><span class="sl__in" style="--i:${n++}">${t.trim()}</span></span>`).join('');
    });
    const more = $('.svc-panel__more', p); if (more) more.style.setProperty('--i', n);
  });
  if (panels.length) {
    let active = -1;
    const mgOf = (i) => $('.mg', panels[i]);
    const media0 = $('.svc-panel__media', panels[0]);
    const prog = $('.services .svc-prog'), progBars = prog ? $$('i', prog) : [];
    const svcEl = $('.services');
    const update = () => {
      const vh = innerHeight, wrap = svcEl.classList.contains('is-wrap'); // is-wrap: 추모리 → ERP로 이어지는 동안 ERP가 추모리 아래에 붙어 있음
      const seen = panels.map((p, i) => [p, i]); if (wrap) seen.push(seen.shift()); // 화면에 보이는 순서
      // 진행 표시: 서비스 영역이 화면 가운데를 덮는 동안 보이고, 화면 가운데를 지난 마지막 패널 순서의 막대만 파랑
      if (prog) {
        const sr2 = (() => { const a = (wrap ? svcEl : $('#svc-erp')).getBoundingClientRect(), b = $('.services').getBoundingClientRect(); return { top: a.top, bottom: b.bottom }; })(); // 제목 영역 동안엔 점 표시 안 함
        prog.classList.toggle('is-show', !$('main#top').hidden && sr2.top <= vh * 0.5 && sr2.bottom >= vh * 0.5);
        let cur = 0; seen.forEach(([p, i]) => { if (p.offsetHeight && p.getBoundingClientRect().top <= vh * 0.5) cur = i; });
        progBars.forEach((b, i) => { b.classList.toggle('is-on', i === cur); b.parentElement.setAttribute('aria-current', String(i === cur)); });
      }
      // 첫 패널(ERP)은 들어올 때 덮이지 않고 패널과 함께 올라온 뒤, 가운데에 닿으면 고정
      if (media0) {
        if (innerWidth > 1023) {
          const off = wrap ? 0 : Math.max(0, panels[0].getBoundingClientRect().top);
          media0.style.transform = `translateY(calc(-50% + ${off}px))`;
        } else media0.style.transform = '';
      }
      let a = -1;
      seen.forEach(([p, i]) => { const r = p.getBoundingClientRect(); if (r.top <= vh * 0.5 && r.bottom > vh * 0.2) a = i; });
      // 서비스 영역을 완전히 벗어나면 모두 멈춤
      const sr = $('.services').getBoundingClientRect();
      if (sr.bottom < vh * 0.3 || sr.top > vh * 0.6) a = -1;
      if (a === active) return;
      active = a;
      panels.forEach((p, i) => { if (i !== a) { const m = mgOf(i); if (m && m.stop) m.stop(); } });
      start(a);
    };
    const AUTO_ADVANCE = false; // 서비스 패널 자동 넘김 끔
    const AUTO_NEXT = []; // 모션이 끝나도 다음 패널로 넘어가지 않음(부고드림·추모리는 반복 재생)
    // 패널 모션 재생 (AUTO_ADVANCE가 켜져 있으면 끝난 뒤 다음 패널로 자동 이동)
    const start = (a) => {
      // 활성 패널만 is-in → 다른 패널로 넘어갔다 돌아오면 글자 등장 모션이 다시 재생됨
      panels.forEach((p, i) => p.classList.toggle('is-in', i === a));
      if (a >= 0) { const m = mgOf(a); if (m && m.play) m.play(); }
      clearTimeout(advT);
      // 자동으로 다음 패널로 넘어가는 스크롤은 끔 (AUTO_ADVANCE = true로 바꾸면 다시 켜짐)
      const autoNext = a >= 0 && AUTO_NEXT.includes(panels[a].id);
      if ((AUTO_ADVANCE || autoNext) && a >= 0 && innerWidth > 1023 && !reduced) {
        const m = mgOf(a), wait = (m && m.dur ? m.dur : 3000) + (autoNext ? 500 : 1200);
        advT = setTimeout(() => {
          if (active !== a) return;
          const next = panels[a + 1] || $('.voices');
          const y = next.getBoundingClientRect().top + scrollY;
          lenis ? lenis.scrollTo(y, { duration: 1.6 }) : scrollTo({ top: y, behavior: 'smooth' });
        }, wait);
      }
    };
    let advT = 0;
    // 로고를 누르면 그 서비스 패널의 시작점으로 이동해 모션을 처음부터 재생 (지금 보고 있는 서비스면 그 자리에서 다시 재생)
    $$('.svc-panel__logos [data-go]').forEach((img) => {
      const go = () => {
        const i = +img.dataset.go;
        if (i === active) { start(i); return; }
        const y = panels[i].getBoundingClientRect().top + scrollY;
        lenis ? lenis.scrollTo(y, { duration: 1.4 }) : scrollTo({ top: y, behavior: 'smooth' });
      };
      img.addEventListener('click', go);
      img.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
    });
    addEventListener('scroll', update, { passive: true });
    addEventListener('resize', update);
    update();
    // 메인·서브페이지 넘김(데스크톱 휠): 휠 한 번에 다음(이전) 영역으로 이동
    // 영상 → 문장 → 서비스(ERP, 가만히 있으면 자동으로 넘어감) → 보안 체계 → 고객 후기(제목 → 카드가 한 번에 이어짐) → 도입 문의 + 푸터
    (() => {
      const absTop = (el) => { let t = 0; for (let e = el; e; e = e.offsetParent) t += e.offsetTop; return t; };
      // 서브페이지(ERP·부고드림·모시다·추모리): 휠 한 번에 다음 섹션 내용이 헤더 아래 화면의 정중앙에 오는 자리
      const SUB = {
        erp: ['.er-s1__row', ['.er-sec--feat .er-head', '.er-rows .er-row'], '.er-rows .er-row', ['.er-bn__head', '.er-bn__list']],
        bugodream: ['.bd2__list .bd-row', ['.bd-ben__head', '.bd-benefit__list']],
        mosida: ['.ms-features .ms-row'],
        chumory: ['.cm-features .cm-row'],
      };
      const subStops = (view) => {
        const root = document.getElementById(view), vh = innerHeight, max = document.documentElement.scrollHeight - vh, out = [0];
        const hd = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 64, area = vh - hd;
        const shown = (e) => !!e && e.offsetParent !== null && e.offsetHeight > 0;
        // 행은 이미지 기준(글과 이미지가 같은 중심선), 혜택 목록은 아래 여백을 뺀 마지막 글자까지를 내용으로 봄
        const box = (e) => {
          const img = e.querySelector('.bd-row__img, .ms-row__img'), ps = /__list/.test(e.className) ? $$('p', e).filter(shown) : [];
          const k = shown(img) ? img : e, t = absTop(k);
          return [t, ps.length ? Math.max(...ps.map((x) => absTop(x) + x.offsetHeight)) : t + k.offsetHeight];
        };
        const mid = (a, b) => out.push((a + b) / 2 - (hd + vh) / 2);
        let used = null;
        SUB[view].forEach((sel) => {
          if (typeof sel === 'string') { $$(sel, root).filter(shown).forEach((e) => { if (e !== used) mid(...box(e)); }); return; }
          const a = $(sel[0], root), b = $(sel[1], root); if (!shown(b)) return;
          const B = box(b); used = b;
          if (!shown(a)) { mid(...B); return; }
          const A = box(a);
          if (B[1] - A[0] <= area - 40) mid(A[0], B[1]); else { mid(...A); mid(...B); } // 제목과 첫 내용이 한 화면에 들어오면 묶어서 가운데
        });
        out.push(max); // 하단 문의 + 푸터
        return out.map((v) => Math.round(Math.min(max, Math.max(0, v)))).sort((x, y) => x - y);
      };
      const subView = () => { const v = document.documentElement.dataset.view, e = SUB[v] && document.getElementById(v); return e && !e.hidden ? v : ''; };
      window.__irisSubStops = () => { const v = subView(); return v ? subStops(v) : null; };
      // 멈추는 자리: 창 크기가 바뀌어도 맞도록 휠을 굴릴 때마다 계산
      const stops = () => {
        const sub = subView(); if (sub) return subStops(sub);
        const vh = innerHeight, max = document.documentElement.scrollHeight - vh, out = [0];
        const mom = $('#top .moments'), sec = $('#top .sec'), rv = $('#top .rv'), cta = $('#contact');
        if (mom && mom.offsetHeight) { const t = absTop(mom), run = Math.max(0, mom.offsetHeight - vh); out.push(t + run * 0.4); }
        out.push(absTop(panels[0])); // 서비스 영역은 첫 화면(ERP)에서만 멈추고 다음은 바로 보안 체계
        if (sec && sec.offsetHeight) { // 제목 + 카드 묶음이 헤더 아래 화면의 가운데에 오는 자리
          const hd = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 64;
          const a = absTop($('.sec__title', sec)), l = $('.sec__list', sec), b = absTop(l) + l.offsetHeight;
          out.push((a + b) / 2 - (hd + vh) / 2);
        }
        if (rv && rv.offsetHeight) { const t = absTop(rv), run = Math.max(0, rv.offsetHeight - vh); out.push(t + run * 0.72); } // 카드가 다 놓인 자리
        if (cta && cta.offsetHeight) out.push(absTop(cta));
        out.push(max);
        return out.map((v) => Math.round(Math.min(max, Math.max(0, v))));
      };
      // 문의 팝업·메뉴처럼 자체 스크롤이 있는 곳에서는 그 안의 스크롤을 그대로 둠
      const innerScroll = (el) => {
        for (let e = el; e && e.nodeType === 1 && e !== document.body && e !== document.documentElement; e = e.parentElement) {
          if (e.hasAttribute('data-lenis-prevent')) return true;
          if (e.scrollHeight > e.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(e).overflowY)) return true;
        }
        return false;
      };
      let animating = false, slowAt = 0, goalY = 0, run = 0, endT = 0, lastWheel = 0, lastAbs = 0, held = false, readUntil = 0;
      const READ = 2000; // 고객 후기 카드가 다 놓인 뒤 읽을 수 있게 머무는 시간(ms)
      const jump = (v) => { lenis.resize(); window.scrollTo({ top: v, behavior: 'instant' }); lenis.scrollTo(v, { immediate: true, force: true }); };
      const softEase = (x) => (x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2); // 저절로 넘어갈 때: 부드럽게 출발해 부드럽게 멈춤
      const go = (y, from, auto) => {
        animating = true; held = true; const id = ++run;
        // 서비스 ↔ 보안 체계(또는 뒤 서비스 → ERP): 사이에 낀 서비스 화면은 이동하는 동안만 접어 스쳐 지나가지 않게 하고, 도착하면 되돌림
        const sec = $('#top .sec'), vh = innerHeight, goal = y, onMain = !!(sec && sec.offsetHeight), n = panels.length;
        // 위치 → 순서: -1 서비스 위, 0~3 서비스, 4 보안 체계 이후
        const idx = (v) => (v >= absTop(sec) - vh * 0.5 ? n : panels.reduce((k, p, i) => (v >= absTop(p) - 4 ? i : k), -1));
        const iFrom = onMain ? idx(from) : -1, iTo = onMain ? idx(y) : -1, lo = Math.min(iFrom, iTo), hi = Math.max(iFrom, iTo);
        const rest = lo >= 0 ? panels.slice(lo + 1, hi) : [], fold = rest.length > 0, edge = hi === n && lo >= 0 ? panels[lo] : null;
        if (fold) {
          const before = absTop(sec);
          rest.forEach((p) => p.style.setProperty('display', 'none', 'important')); if (edge) edge.classList.add('is-release');
          const cut = before - absTop(sec);
          if (y > from) { y -= cut; jump(from); } else { from -= cut; jump(from); }
        }
        let dur = Math.min(1.25, Math.max(0.85, Math.abs(y - from) / 1100)), ease = (x) => 1 - Math.pow(1 - x, 3);
        if (auto) { dur = 1.3; ease = softEase; }
        // 보안 체계 → 고객 후기: 제목 자리에서 속도를 늦춰 읽을 틈을 주고, 멈추지 않은 채 카드까지 이어 감
        const rv = $('#top .rv'); slowAt = 0; goalY = goal; readUntil = 0;
        if (rv && rv.offsetHeight) {
          const t = absTop(rv), len = Math.max(0, rv.offsetHeight - vh), title = t + len * 0.16;
          if (from < title - vh * 0.4 && Math.abs(y - (t + len * 0.72)) < 4) {
            const a = 0.4, f = (title - from) / (y - from), m = 0.12; // a: 제목에 닿는 시점, m: 그때의 느린 속도
            const herm = (u, p0, p1, m0, m1) => { const u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * p0 + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * p1 + (u3 - u2) * m1; };
            ease = (x) => (x >= 1 ? 1 : x < a ? herm(x / a, 0, f, 1.2 * f, m * a) : herm((x - a) / (1 - a), f, 1, m * (1 - a), 0));
            dur = 3.3; slowAt = performance.now();
          }
        }
        const end = () => {
          if (id !== run || !animating) return;
          if (slowAt && Math.abs(lenis.scroll - goal) > 2 && performance.now() - slowAt < 8000) { setTimeout(end, 50); return; } // 느린 기기: 카드가 실제로 도착한 뒤부터 셈
          if (fold) { rest.forEach((p) => p.style.removeProperty('display')); if (edge) edge.classList.remove('is-release'); jump(goal); }
          animating = false; endT = performance.now(); if (slowAt) readUntil = endT + READ; arm(); if (queued >= 0) { const k = queued; queued = -1; show(k); }
        };
        lenis.scrollTo(y, { duration: dur, easing: ease, force: true, lock: true, onComplete: end });
        setTimeout(end, dur * 1000 + 350);
      };
      // 추모리 → ERP: 거꾸로 올라가지 않고 다른 화면과 같은 방향으로 이어지게, 이동하는 동안만 ERP를 추모리 아래에 붙였다가 도착하면 원래 순서로 되돌림
      const goFirst = () => {
        const erp = panels[0], last = panels[panels.length - 1], id = ++run, gap = lenis.scroll - absTop(last);
        animating = true; held = true; slowAt = 0; readUntil = 0;
        svcEl.classList.add('is-wrap'); jump(absTop(last) + gap);
        const end = () => {
          if (id !== run || !animating) return;
          svcEl.classList.remove('is-wrap'); jump(absTop(erp));
          animating = false; endT = performance.now(); arm(); if (queued >= 0) { const k = queued; queued = -1; show(k); }
        };
        lenis.scrollTo(absTop(erp), { duration: 1.3, easing: softEase, force: true, lock: true, onComplete: end });
        setTimeout(end, 1650);
      };
      addEventListener('wheel', (e) => {
        if (innerWidth < 1024 || reduced || !lenis || lenis.isStopped || e.ctrlKey || ($('main#top').hidden && !subView())) return;
        if (Math.abs(e.deltaX) > Math.abs(e.deltaY) || innerScroll(e.target)) return;
        e.preventDefault(); e.stopImmediatePropagation();
        const now = performance.now(), gap = e.timeStamp - lastWheel, ab = Math.abs(e.deltaY) * (e.deltaMode === 1 ? 33 : 1), prev = lastAbs;
        lastWheel = e.timeStamp; lastAbs = ab;
        // 트랙패드 관성(점점 작아지는 입력)은 같은 동작으로 보고 무시, 새로 굴리거나 휠을 계속 굴리면 다음 영역으로
        const fresh = (gap > 400 && ab >= 10) || (gap > 180 && ab >= prev * 0.95) || ab > prev * 1.6 + 4, rolling = ab >= 80 && ab >= prev && now - endT > 320;
        // 고객 후기: 카드가 올라오는 중이거나 막 놓였을 때 아래로 굴린 휠은 무시해 카드를 읽을 틈을 줌. 위로 되돌아가는 것만 허용
        if (e.deltaY > 0 && now < readUntil) return;
        const skip = animating && slowAt && fresh && e.deltaY < 0 && now - slowAt > 2400;
        if (ab < 4 || (animating && !skip) || (held && !fresh && !rolling)) return;
        const y = skip ? goalY : lenis.scroll, all = stops();
        const target = e.deltaY > 0 ? all.find((t) => t > y + 4) : all.reverse().find((t) => t < y - 4);
        if (target !== undefined) go(target, lenis.scroll);
      }, { capture: true, passive: false });
      // 서비스 화면 자동 넘김(PC): 가만히 보고 있으면 ERP → 부고드림 → 모시다 → 추모리로 저절로 이어지고, 추모리 다음에는 다시 ERP로 돌아가 반복
      const WAIT = [4000, 5500, 5000, 6300]; // 각 화면에 머무는 시간(부고드림은 5초, 추모리는 6.8초 모션이 한 번 끝난 뒤)
      let autoT = 0, idleT = 0, queued = -1;
      // 점 누르기: 해당 서비스를 바로 보여 주고, 도착한 화면부터 자동 넘김을 다시 시작
      const show = (k) => {
        const y = absTop(panels[k]); clearTimeout(autoT);
        if (reduced || !lenis) window.scrollTo({ top: y, behavior: 'instant' });
        else if (Math.abs(y - lenis.scroll) > 2) go(y, lenis.scroll);
        else arm(); // 지금 보고 있는 서비스를 누르면 머무는 시간만 처음부터
      };
      $$('.svc-prog__dot').forEach((b, k) => b.addEventListener('click', () => { if (animating) queued = k; else show(k); })); // 이동 중에 누르면 도착한 뒤 이어서 이동
      const resting = () => { // 지금 가만히 보고 있는 서비스 화면 순서(없으면 -1)
        if (innerWidth < 1024 || reduced || !lenis || lenis.isStopped || animating || $('main#top').hidden) return -1;
        const y = lenis.scroll; return panels.findIndex((p) => { const t = absTop(p); return y >= t - 4 && y <= t + p.offsetHeight - innerHeight + 4; });
      };
      const arm = () => {
        clearTimeout(autoT);
        const k = resting(); if (k < 0 || k >= WAIT.length || !panels[k]) return;
        autoT = setTimeout(() => {
          if (resting() !== k) return;
          if (document.hidden || panels[k].querySelector('a:hover, a:focus-visible, button:focus-visible')) { arm(); return; } // 다른 탭을 보거나 '자세히 보기'를 누르려는 중이면 기다림
          if (k === panels.length - 1) goFirst(); else go(absTop(panels[k + 1]), lenis.scroll, true);
        }, WAIT[k]);
      };
      addEventListener('scroll', () => { clearTimeout(autoT); clearTimeout(idleT); idleT = setTimeout(arm, 200); }, { passive: true });
    })();
    // 스크롤이 멈췄을 때 패널이 정렬 구간 가까이 있으면 텍스트·이미지가 맞춰지는 위치로 살짝 끌어당김
    let snapT = 0;
    const snap = () => {
      if (innerWidth <= 1023) return;
      const vh = innerHeight, y = scrollY;
      let best = null;
      // 서비스 패널 + 고객 리뷰·성과 섹션: 섹션 전체가 한 화면에 보이는 위치 근처에서 멈추면 그 자리로 맞춤
      [$('.voices'), $('.numbers')].filter(Boolean).forEach((p) => { // 서비스 패널은 끌어당기지 않음(스크롤 멈춘 뒤 천천히 끌려가는 느낌 제거)
        const a = p.getBoundingClientRect().top + y, b = a + Math.max(0, p.offsetHeight - vh);
        const t = y < a ? a : y > b ? b : y;
        const d = Math.abs(t - y);
        if (p === panels[0] && t > y) return; // 위 문장 섹션에서 첫 패널로 끌어당기지 않음(문장을 끝까지 스크롤하도록)
        if (d > 0 && d < vh * 0.32 && (!best || d < best.d)) best = { t, d };
      });
      if (best) lenis ? lenis.scrollTo(best.t, { duration: 0.9 }) : scrollTo({ top: best.t, behavior: 'smooth' });
    };
    addEventListener('scroll', () => { clearTimeout(snapT); snapT = setTimeout(snap, 160); }, { passive: true });
    // 헤더 메뉴(서비스명)를 누르면 해당 서비스 화면으로 이동
    $$('#nav a[data-svc]').forEach((a) => a.addEventListener('click', (e) => {
      e.preventDefault(); e.stopImmediatePropagation();
      const target = panels[+a.dataset.svc];
      const y = target.getBoundingClientRect().top + scrollY;
      lenis ? lenis.scrollTo(y, { duration: 1.4 }) : scrollTo({ top: y, behavior: 'smooth' });
    }, true));
  }


  /* 메인 하단 CTA('직접 경험해보세요'): 아래로 스크롤하면 CTA가 화면을 꽉 채운 자리에서 한 번 멈추고, 휠을 다시 굴리면 푸터로 넘어감 */
  (() => {
    const cta = $('.cta--rise'); if (!cta || reduced || true) return; /* 도입 문의에서 한 번 멈추던 휠 잠금 끔 */
    let lock = false, quietT = 0;
    const hold = (ms) => { lock = true; clearTimeout(quietT); quietT = setTimeout(() => (lock = false), ms); };
    addEventListener('wheel', (e) => {
      const v = document.documentElement.dataset.view;
      if (e.ctrlKey || (v && v !== 'main')) return;
      if (lock) { e.preventDefault(); e.stopImmediatePropagation(); hold(420); return; } // 같은 휠 동작(관성 포함)이 끝날 때까지 붙잡음
      if (e.deltaY <= 0) return;
      const y = lenis ? lenis.scroll : scrollY, cur = lenis ? (lenis.targetScroll ?? y) : y;
      const stop = Math.round(cta.getBoundingClientRect().top + scrollY);
      if (y < stop - 2 && cur + e.deltaY > stop - 2) {
        e.preventDefault(); e.stopImmediatePropagation();
        lenis ? lenis.scrollTo(stop, { duration: 0.9 }) : scrollTo({ top: stop, behavior: 'smooth' });
        hold(900);
      }
    }, { capture: true, passive: false });
  })();

  /* 모시다 페이지: 하위 메뉴(서비스 소개 / 앱 다운로드) 이동 + 현재 위치 표시, 내용이 화면에 들어오면 떠오름 */
  const subLinks = $$('[data-sub]');
  const offset = () => (header.classList.contains('is-hidden') ? 0 : header.offsetHeight) + 64;
  subLinks.forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault(); e.stopImmediatePropagation();
    const t = $(a.getAttribute('href'));
    const y = a.getAttribute('href') === '#ms-intro' ? 0 : t.getBoundingClientRect().top + scrollY - 52;
    lenis ? lenis.scrollTo(y, { duration: 1.2 }) : scrollTo({ top: y, behavior: 'smooth' });
  }, true));
  const markSub = () => {
    if (!subLinks.length) return;
    const dl = $('#download').getBoundingClientRect().top < innerHeight * 0.6;
    subLinks[0].classList.toggle('is-on', !dl);
    subLinks[1].classList.toggle('is-on', dl);
  };
  addEventListener('scroll', markSub, { passive: true });
  markSub();
  const rio = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('is-in'); rio.unobserve(e.target); }
  }), { threshold: 0.2, rootMargin: '0px 0px -8% 0px' });
  $$('.ms-reveal').forEach((el) => (reduced ? el.classList.add('is-in') : rio.observe(el)));
  addEventListener('iris:view', (ev) => { if (reduced || !ev.detail) return; $$('.ms-reveal', ev.detail).forEach((el) => { el.classList.remove('is-in'); rio.unobserve(el); rio.observe(el); }); });
  // 인수인계 모션은 화면에 보일 때만 재생
  const pio = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle('is-play', e.isIntersecting && !reduced)), { threshold: 0.3 });
  // 답례품 모션: 선택 상품 카드는 원본 캡처에서 잘라 쓰고, 주문 화면에는 같은 상태바를 흰 바탕으로 복제
  $$('.b3').forEach((b) => {
    const lift = $('.bph__lift', b), bar = $('.bph__bar', b);
    if (lift) { const box = document.createElement('div'), im = $('.bph__s1', b).cloneNode(); im.className = ''; box.append(im); lift.append(box); }
    if (bar) bar.append($('.bph__sb', b).cloneNode(true));
  });
  // 특별 혜택 코인: 같은 이미지를 앞뒤로 겹쳐 두께 만들기(가운데 겹은 어둡게 해 옆면처럼)
  $$('.bd-ico--coin').forEach((box) => {
    const img = $('img', box); if (!img) return;
    const coin = document.createElement('span'); coin.className = 'bd-coin';
    for (let k = -4; k <= 4; k++) {
      const c = img.cloneNode(); c.removeAttribute('style'); c.style.setProperty('--z', k * 1.5 + 'px');
      if (Math.abs(k) < 4) c.classList.add('is-rim');
      coin.append(c);
    }
    img.replaceWith(coin);
  });
  // 부고드림 카드 목록: 화면 가운데에 가장 가까운 카드를 활성화(나머지는 작고 흐리게)
  // 모시다 기능 행도 같은 방식으로 각각 처리
  [$$('.bd2__list .bd-row'), $$('.ms-features .ms-row'), $$('.cm-features .cm-row'), $$('.er-rows .er-row')].forEach((bdRows) => {
  if (bdRows.length) {
    const pickRow = () => {
      const c = innerHeight / 2; let best = null, bestD = Infinity;
      bdRows.forEach((r) => { const b = r.getBoundingClientRect(); const d = Math.abs(b.top + b.height / 2 - c); if (d < bestD) { bestD = d; best = r; } });
      bdRows.forEach((r) => r.classList.toggle('is-active', r === best));
      // 모시다: 포커스(가운데·확대)된 행의 모션만 처음부터 재생
      const near = best && bestD < innerHeight * 0.35;
      bdRows.forEach((r) => $$('.hy, .af, .nt, .sd, .hv', r).forEach((m) => m.classList.toggle('is-play', r === best && near && !reduced)));
    };
    addEventListener('scroll', pickRow, { passive: true }); addEventListener('resize', pickRow); pickRow();
  }
  });
  $$('.mB .mph__scr').forEach((scr) => { const s2 = $('.mph__s2', scr); if (!s2) return; const hd = document.createElement('div'); hd.className = 'mph__hd'; const im = s2.cloneNode(); im.className = ''; hd.append(im); scr.append(hd); });
  $$('.m-veil[data-from]').forEach((v) => { const s = v.parentElement.querySelector(v.dataset.from); if (s) v.src = s.src; });
  $$('.ho, .bj, .mph, .bph').forEach((el) => pio.observe(el));


  /* 한 파일 안에서 메인 ↔ 모시다 화면 전환: 헤더 '모시다' → 모시다 화면, 그 외 메인 링크(로고·다른 서비스) → 메인으로 돌아와 해당 위치로 이동 */
  const mainEl = $('main#top');
  const views = { '#erp': $('#erp'), '#mosida': $('#mosida'), '#bugodream': $('#bugodream'), '#chumory': $('#chumory'), '#inquiry': $('#inquiry') };
  let curKey = null;
  const curView = () => curKey;
  const setView = (key) => {
    if (key === curView()) return;
    curKey = key;
    Object.values(views).forEach((v) => { if (v) v.hidden = true; });
    if (key && views[key]) views[key].hidden = false;
    mainEl.hidden = !!key;
    document.documentElement.dataset.view = key ? key.slice(1) : 'main';
    $$('#nav a').forEach((a) => (a.getAttribute('href') === key ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
    header.classList.remove('is-hidden', 'is-intro');
    dispatchEvent(new Event('resize'));
    lenis && lenis.resize(); // 페이지 길이가 바뀌었으니 관성 스크롤 범위도 다시 계산
    // 다른 페이지에 갔다가 돌아오면 그 페이지의 등장 모션·자동 재생을 모두 처음 상태로 되돌림
    dispatchEvent(new CustomEvent('iris:view', { detail: key ? views[key] : mainEl }));
  };
  // 다른 화면으로 넘어갈 때는 부드러운 스크롤 없이 즉시 맨 위로(중간이 보였다가 올라가지 않게)
  const toTop = () => {
    const html = document.documentElement, prev = html.style.scrollBehavior;
    html.style.scrollBehavior = 'auto';
    if (lenis) { lenis.stop(); lenis.scrollTo(0, { immediate: true, force: true }); }
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    if (lenis) lenis.start();
    requestAnimationFrame(() => { html.style.scrollBehavior = prev; });
  };
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    if (!a) return;
    const h = a.getAttribute('href');
    if (views[h]) {
      e.preventDefault(); e.stopImmediatePropagation();
      setMenu(false);
      if (location.hash !== h) history.pushState(null, '', h);
      setView(h); toTop();
    } else if (curView() && h.length > 1 && h[0] === '#' && !a.closest('.ms-view')) {
      // 서비스 화면에서 메인 페이지 링크를 누르면 먼저 메인을 보여준 뒤(원래 동작으로 해당 위치로 이동)
      history.pushState(null, '', location.pathname + location.search);
      setView(null);
      if (h === '#top') { e.preventDefault(); e.stopImmediatePropagation(); toTop(); }
    }
  }, true);
  addEventListener('popstate', () => { setView(views[location.hash] ? location.hash : null); toTop(); });
  if (views[location.hash]) setView(location.hash);

  /* 아이리스 ERP 섹션 1 모션: 이용신청서(저장하기 강조 → 눌림) → 현황판(대기 화면 → 고인 정보) → 모바일 부고장(문자 알림 → 부고장) → 위패·축문 → 서식·문서
     결과물은 부드럽게 바뀌고 목록은 하나씩 진해짐. 화면에 보일 때만 반복 재생, 목록을 누르면 그 단계로 이동 */
  const ex = $('.ex');
  if (ex) {
    const L = { form: $('.ex-l--form', ex), mon: $('.ex-l--mon', ex), phone: $('.ex-l--phone', ex), wipae: $('.ex-l--wipae', ex), a4: $('.ex-l--a4', ex) };
    const items = $$('.ex-item', ex), stage = $('.ex-stage', ex);
    // [보이는 결과물, 결과물 안 상태, 진해진 목록 수, 머무는 시간]
    const STEPS = [['form', 0, 0, 3000], ['mon', 0, 1, 1900], ['mon', 1, 1, 2300], ['phone', 0, 2, 1900], ['phone', 1, 2, 2300], ['wipae', 0, 3, 2800], ['a4', 0, 4, 2900]];
    const fit = () => { if (stage.offsetWidth) stage.style.setProperty('--z', Math.min(1, stage.offsetWidth / 800)); };
    fit(); addEventListener('resize', fit);
    let step = -1, timer = 0, playing = false;
    const show = (k, jump) => {
      fit();
      step = k;
      const [layer, sub, lit] = STEPS[k];
      Object.entries(L).forEach(([name, el]) => el.classList.toggle('is-on', name === layer));
      stage.classList.toggle('is-form', layer === 'form');
      L.mon.classList.toggle('is-live', layer === 'mon' && sub === 1);
      L.phone.classList.toggle('is-open', layer === 'phone' && sub === 1);
      L.form.classList.remove('is-save');
      if (k === 0) { void L.form.offsetWidth; setTimeout(() => step === 0 && L.form.classList.add('is-save'), jump ? 0 : 500); }
      items.forEach((it, i) => it.classList.toggle('is-on', i === lit - 1));
    };
    const next = () => { clearTimeout(timer); if (!playing) return; timer = setTimeout(() => { show((step + 1) % STEPS.length); next(); }, STEPS[step][3]); };
    const FIRST = [1, 3, 5, 6];
    items.forEach((it, i) => $('button', it).addEventListener('click', () => { show(FIRST[i], true); next(); }));
    new IntersectionObserver((es) => es.forEach((e) => {
      playing = e.isIntersecting && !reduced;
      if (playing) { step = -1; show(0); next(); } else clearTimeout(timer);
    }), { threshold: 0.35 }).observe(ex);
    show(reduced ? 6 : 0, true);
  }
  const pos = $('.ex2-pos');
  if (pos && !reduced) new IntersectionObserver(([e]) => pos.classList.toggle('is-play', e.isIntersecting), { threshold: 0.3 }).observe(pos);
  const eSub = $$('[data-esub]');
  eSub.forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault(); e.stopImmediatePropagation();
    const y = a.getAttribute('href') === '#ex-intro' ? 0 : $('#ex-ai').getBoundingClientRect().top + scrollY - 52;
    lenis ? lenis.scrollTo(y, { duration: 1.2 }) : scrollTo({ top: y, behavior: 'smooth' });
  }, true));
  // 부고드림 하위 메뉴(서비스 소개 / 앱 다운로드)
  const bSub = $$('[data-bsub]');
  bSub.forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault(); e.stopImmediatePropagation();
    const y = a.getAttribute('href') === '#bd-intro' ? 0 : $('#bd-download').getBoundingClientRect().top + scrollY - 52;
    lenis ? lenis.scrollTo(y, { duration: 1.2 }) : scrollTo({ top: y, behavior: 'smooth' });
  }, true));
  addEventListener('scroll', () => {
    if (!bSub.length || views['#bugodream'].hidden) return;
    const dl = $('#bd-download').getBoundingClientRect().top < innerHeight * 0.6;
    bSub[0].classList.toggle('is-on', !dl); bSub[1].classList.toggle('is-on', dl);
  }, { passive: true });

  /* 도입 문의 모달(피그마 766:27254): 한 장짜리 입력 폼 · 헤더/메인/ERP의 '도입 문의'·'문의하기' 버튼으로 열림 */
  const cForm = $('#contactForm'), cDone = $('#contactDone'), cErr = $('#contactError');
  const phone = $('input[name="phone"]', cForm);
  phone.addEventListener('input', () => { phone.value = phone.value.replace(/\D/g, '').slice(0, 11); }); // 숫자만
  const dateIn = $('input[name="date"]', cForm), timeSel = $('select[name="time"]', cForm);
  const markFilled = () => { dateIn.classList.toggle('is-filled', !!dateIn.value); timeSel.classList.toggle('is-filled', !!timeSel.value); };
  dateIn.addEventListener('input', markFilled); timeSel.addEventListener('change', markFilled);
  // 날짜 칸 어디를 눌러도 달력이 열리게
  dateIn.closest('.iq-box').addEventListener('click', () => { try { dateIn.showPicker && dateIn.showPicker(); } catch (e) {} });
  const clearErr = (el) => { el.classList.remove('is-invalid'); if (!$('.is-invalid', cForm)) cErr.textContent = ''; };
  $$('input, textarea, select', cForm).forEach((el) => { const g = () => { if (el.type === 'radio' || el.name === 'ctype') $$('input[name="' + el.name + '"]', cForm).forEach(clearErr); else clearErr(el); }; el.addEventListener('input', g); el.addEventListener('change', g); });
  cForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const fields = $$('input[required], select[required], input[type="email"]', cForm).filter((el, i, arr) => (el.type !== 'radio' && el.name !== 'ctype') || arr.findIndex((x) => x.name === el.name) === i);
    fields.forEach((el) => el.classList.remove('is-invalid'));
    const bad = fields.filter((el) => !el.checkValidity());
    if (bad.length) {
      bad.forEach((el) => el.classList.add('is-invalid'));
      const f = bad.find((el) => el.name !== 'agree') || bad[0];
      cErr.textContent = f.name === 'agree' ? '개인정보 수집/이용에 동의해주세요.'
        : f.name === 'email' && f.value ? '이메일 형식을 확인해주세요.'
        : f.name === 'phone' && f.value ? '연락처를 확인해주세요.'
        : f.name === 'ctype' ? '희망 상담 유형을 선택해주세요.'
        : (f.name === 'date' || f.name === 'time') ? '희망 상담 일시를 선택해주세요.'
        : '필수 항목을 입력해주세요.';
      f.focus();
      return;
    }
    // TODO: 실제 접수 API 연결 (현재는 프로토타입용 화면 전환만)
    const data = Object.fromEntries(new FormData(cForm));
    console.info('[도입 문의]', data);
    cForm.hidden = true; cDone.hidden = false;
  });
  const resetForm = () => {
    cForm.reset(); cErr.textContent = '';
    $$('.is-invalid', cForm).forEach((el) => el.classList.remove('is-invalid'));
    cForm.hidden = false; cDone.hidden = true; markFilled();
  };

  // 도입 문의 페이지: 버튼을 누르면 문의 화면(#inquiry)으로 바뀌고, 취소·확인을 누르면 원래 보던 화면·위치로 돌아감
  const iqPage = $('#inquiry');
  let iqBack = null; // { key, y }: 문의 화면을 열기 직전의 화면과 스크롤 위치
  const openModal = (e) => {
    if (e) e.preventDefault();
    if (curView() === '#inquiry') return;
    iqBack = { key: curView(), y: lenis ? lenis.scroll : scrollY };
    resetForm();
    setMenu(false);
    history.pushState(null, '', '#inquiry');
    setView('#inquiry'); toTop();
  };
  const closeModal = () => {
    const back = iqBack; iqBack = null;
    if (back) {
      history.back(); // popstate가 이전 화면으로 되돌림 → 그다음 원래 스크롤 위치로
      addEventListener('popstate', () => requestAnimationFrame(() => {
        if (lenis) lenis.scrollTo(back.y, { immediate: true, force: true }); else scrollTo(0, back.y);
      }), { once: true });
    } else { // 주소로 바로 들어온 경우: 메인으로
      history.pushState(null, '', location.pathname + location.search);
      setView(null); toTop();
    }
  };
  $$('.js-open-inquiry').forEach((b) => b.addEventListener('click', openModal));
  iqPage.addEventListener('click', (e) => { if (e.target.closest('.js-close-inquiry')) closeModal(); });
  addEventListener('iris:view', (ev) => { if (ev.detail === iqPage && !iqBack) resetForm(); });
  const pv = $('#privacy');
  const openPv = () => { pv.hidden = false; setTimeout(() => $('.js-close-privacy.iq__submit', pv).focus({ preventScroll: true }), 40); };
  const closePv = () => { pv.hidden = true; $('.js-open-privacy').focus({ preventScroll: true }); };
  $$('.js-open-privacy').forEach((b) => b.addEventListener('click', openPv));
  pv.addEventListener('click', (e) => { if (e.target.closest('.js-close-privacy')) closePv(); });
  addEventListener('keydown', (e) => { if (e.key !== 'Escape') return; if (!pv.hidden) closePv(); });
})();
