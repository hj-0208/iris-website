document.addEventListener('DOMContentLoaded', function () {
  var ul = document.querySelector('#erp .er-s1__list'); if (!ul) return;
  /* 선택된 탭이 바뀌면 그 탭이 보이도록 탭 줄만 살짝 넘김 */
  new MutationObserver(function () {
    if (ul.scrollWidth <= ul.clientWidth) return;
    var on = ul.querySelector('.is-on, .is-active, [aria-selected="true"], .active'); if (!on) return;
    var li = on.closest('li') || on, x = li.offsetLeft - (ul.clientWidth - li.offsetWidth) / 2;
    ul.scrollTo({ left: Math.max(0, x), behavior: 'smooth' });
  }).observe(ul, { subtree: true, attributes: true, attributeFilter: ['class', 'aria-selected'] });
});
