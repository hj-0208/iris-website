document.addEventListener('DOMContentLoaded', function () {
  var sec = document.querySelector('#top .sec'), list = sec && sec.querySelector('.sec__list');
  if (!list || !('IntersectionObserver' in window)) { if (sec) sec.classList.add('is-rise'); return; }
  /* 제목 자리가 화면 위쪽 약 60% 지점까지 올라왔을 때 떠오름(미리 떠 있는 느낌 없이) */
  var chk = function () {
    if (document.getElementById('top').hidden) return;
    var r = sec.getBoundingClientRect(), vh = innerHeight;
    var ty = r.top + (parseFloat(getComputedStyle(sec).paddingTop) || 0);
    if (r.height && ty < vh * (vh > innerWidth ? 0.72 : 0.62) && r.bottom > 0) sec.classList.add('is-rise');
    else if (r.top > vh) sec.classList.remove('is-rise'); /* 위로 되돌아가면 다음에 다시 떠오름 */
  };
  addEventListener('scroll', chk, { passive: true }); addEventListener('resize', chk);
  addEventListener('iris:view', function () { requestAnimationFrame(chk); }); chk();
  addEventListener('iris:view', function () { sec.classList.remove('is-rise'); });
});
