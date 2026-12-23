document.addEventListener('DOMContentLoaded', function () {
  var secs = [].slice.call(document.querySelectorAll('.cta-mo'));
  if (!('IntersectionObserver' in window)) { secs.forEach(function (s) { s.classList.add('is-ctain'); }); return; }
  var io = new IntersectionObserver(function (es) { es.forEach(function (e) {
    if (e.isIntersecting) e.target.classList.add('is-ctain');
    else if (e.boundingClientRect.top > 0) e.target.classList.remove('is-ctain'); /* 아래로 벗어나면 다음에 다시 */
  }); }, { threshold: .35 });
  secs.forEach(function (s) { io.observe(s); });
  addEventListener('iris:view', function () { secs.forEach(function (s) { s.classList.remove('is-ctain'); }); });
});
