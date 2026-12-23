(()=>{/* 카드 마우스 드래그 보강: 포인터 캡처 + 기본동작 차단 */
document.querySelectorAll('#top .rv .fcs, #top .sec .sec__list').forEach(el=>{el.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'||el.scrollWidth<=el.clientWidth+2)return;e.preventDefault();try{el.setPointerCapture(e.pointerId)}catch(_){}} ,true);
el.addEventListener('mousedown',e=>{if(el.scrollWidth>el.clientWidth+2)e.preventDefault();});});})();
