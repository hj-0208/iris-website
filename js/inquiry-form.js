document.addEventListener('DOMContentLoaded', function () {
  var f = document.getElementById('contactForm'); if (!f) return;
  function sync() {
    var ct = f.querySelectorAll('input[name="ctype"]'), any = [].some.call(ct, function (i) { return i.checked; });
    ct.forEach(function (i) { i.required = !any; });
    var other = f.querySelector('input[name="program"][value="타사 프로그램"]');
    f.querySelector('.iq2-etc--prog').hidden = !(other && other.checked);
    f.querySelectorAll('.iq2-opt--etc').forEach(function (o) {
      var etc = o.parentNode.querySelector('.iq2-etc');
      if (etc) etc.hidden = !o.querySelector('input').checked;
    });
  }
  f.addEventListener('change', function (e) {
    sync();
    var t = e.target;
    if (t && t.matches && (t.matches('.iq2-opt--etc input') || t.matches('.iq2-opt--other input')) && t.checked) {
      var inp = t.name === 'program' ? f.querySelector('.iq2-etc--prog') : t.closest('.iq2-grid').querySelector('.iq2-etc');
      if (inp) setTimeout(function () { inp.focus({ preventScroll: true }); }, 0);
    }
  });
  f.addEventListener('reset', function () { setTimeout(sync, 0); });
  var ev = f.querySelector('input[name="events"]');
  if (ev) ev.addEventListener('input', function () { ev.value = ev.value.replace(/\D/g, '').slice(0, 5); });
  sync();
});
