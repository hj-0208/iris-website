document.addEventListener('DOMContentLoaded', function () {
  var list = document.querySelector('#top .sec .sec__list'); if (!list) return;
  var cards = [].slice.call(list.children);
  var dots = document.createElement('div'); dots.className = 'secdots'; dots.setAttribute('aria-hidden', 'true');
  dots.innerHTML = cards.map(function () { return '<i></i>'; }).join('');
  list.after(dots);
  var ds = [].slice.call(dots.children);
  var sync = function () {
    var best = 0, bd = 1e9, max = list.scrollWidth - list.clientWidth;
    if (max > 0 && list.scrollLeft >= max - 2) best = cards.length - 1;
    else cards.forEach(function (el, i) { var d = Math.abs(el.offsetLeft - 20 - list.scrollLeft); if (d < bd) { bd = d; best = i; } });
    ds.forEach(function (d, i) { d.classList.toggle('is-on', i === best); });
  };
  list.addEventListener('scroll', function () { requestAnimationFrame(sync); }, { passive: true });
  addEventListener('resize', sync); sync();
});
