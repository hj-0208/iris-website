document.addEventListener('DOMContentLoaded', function () {
  document.querySelectorAll('.fph .fph-marquee').forEach(function (m) {
    if (m.closest('.fph-mqwrap')) return;
    var w = document.createElement('div'); w.className = 'fph-mqwrap'; w.setAttribute('aria-hidden', 'true');
    var n = document.createElement('div'); n.className = 'fph-mqin'; w.appendChild(n);
    var ct = m.parentNode, main = ct.parentNode; main.insertBefore(w, ct); n.appendChild(m);
  });
});
