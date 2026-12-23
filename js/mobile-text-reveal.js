/* 모바일 전용 글자 떠오름 v4: 글 덩어리째 '한 번에' 떠오름
   - 대상: 서비스 페이지·홈의 제목/본문(.rl), 홈 '수기로 하는 업무…' 문장, 서비스 소개 제목·설명, '99개의 장례식장과…' 제목, 도입 문의 제목
   - 화면에 실제로 보이기 시작하면 .is-up → CSS 애니메이션(아래 32px에서 1.05s)
   - 감지는 브라우저의 IntersectionObserver(앱 미리보기처럼 다른 화면 안에 끼워진 경우에도 '실제로 보이는 부분' 기준으로 판단)
     + 일반 브라우저(최상위 창)일 때만 위치 직접 확인을 보조로 사용
   - 제목과 바로 딸린 본문은 같은 순간 함께, 다른 페이지 갔다가 돌아오면 처음부터 다시 */
(function () {
  if (!window.matchMedia) return;
  var mq = matchMedia('(max-width: 767px)');
  var SEL = '.rl, #statement, .svc-panel__title, .svc-panel__desc, .rv__title, #inquiry .iq__title, #inquiry .iq__sub';
  var inFrame = true; try { inFrame = window.self !== window.top; } catch (e) { inFrame = true; }
  var items = [];
  var groupOf = function (e) { return e.closest('.svc-panel') || e.parentElement; };
  var show = function (e) {
    var g = groupOf(e), mates = g ? g.querySelectorAll('.mup:not(.is-up)') : [];
    e.classList.add('is-up'); if (io) io.unobserve(e);
    for (var i = 0; i < mates.length; i++) { mates[i].classList.add('is-up'); if (io) io.unobserve(mates[i]); }
  };
  var io = ('IntersectionObserver' in window) ? new IntersectionObserver(function (es) {
    es.forEach(function (en) { if (en.isIntersecting && en.intersectionRect.height > 0) show(en.target); });
  }, { threshold: 0.15 }) : null;
  var collect = function () {
    var list = document.querySelectorAll(SEL);
    for (var i = 0; i < list.length; i++) {
      var e = list[i];
      if (e.dataset.mup || e.closest('.fph') || e.closest('.header') || e.id === 'heroCaption' || (e.parentElement && e.parentElement.closest('.mup'))) continue;
      if (!e.closest('#top, #erp, #mosida, #bugodream, #chumory, #inquiry')) continue;
      e.dataset.mup = '1'; e.classList.add('mup'); items.push(e);
      if (io) io.observe(e);
    }
  };
  // 보조: 최상위 창에서만(끼워진 화면에선 창 높이가 실제 보이는 높이와 달라 쓰지 않음)
  var check = function () {
    if (inFrame && io) return;
    var vh = window.innerHeight || document.documentElement.clientHeight, line = vh * 0.88;
    for (var i = 0; i < items.length; i++) {
      var e = items[i]; if (e.classList.contains('is-up')) continue;
      var r = e.getBoundingClientRect();
      if (r.height > 0 && r.top < line && r.bottom > 0) show(e);
    }
  };
  var ticking = false;
  var onScroll = function () { if (ticking) return; ticking = true; requestAnimationFrame(function () { ticking = false; check(); }); };
  collect(); check();
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  document.addEventListener('DOMContentLoaded', function () { collect(); check(); });
  window.addEventListener('load', function () { collect(); check(); });
  if (!inFrame) setInterval(check, 300);
  var onMq = function () {
    if (!mq.matches) return;
    collect();
    var vh = window.innerHeight || document.documentElement.clientHeight;
    for (var i = 0; i < items.length; i++) {
      var r = items[i].getBoundingClientRect();
      if (r.top > vh * 0.88 || r.height === 0) { items[i].classList.remove('is-up'); if (io) { io.unobserve(items[i]); io.observe(items[i]); } }
    }
    requestAnimationFrame(check);
  };
  if (mq.addEventListener) mq.addEventListener('change', onMq); else if (mq.addListener) mq.addListener(onMq);
  window.addEventListener('iris:view', function (ev) {
    var v = ev.detail; if (!v) return;
    collect();
    for (var i = 0; i < items.length; i++) if (v.contains(items[i])) { items[i].classList.remove('is-up'); if (io) { io.unobserve(items[i]); io.observe(items[i]); } }
    requestAnimationFrame(function () { requestAnimationFrame(check); });
  });
})();
