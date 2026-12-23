(()=>{const els=document.querySelectorAll('#top .rv .fcs, #top .sec .sec__list');els.forEach(el=>{el.setAttribute('data-lenis-prevent-touch','');let x0=0,s0=0,down=false,moved=false,id=0;
el.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'||el.scrollWidth<=el.clientWidth+2||e.button!==0)return;down=true;moved=false;x0=e.clientX;s0=el.scrollLeft;id=e.pointerId;});
addEventListener('pointermove',e=>{if(!down)return;const dx=e.clientX-x0;if(!moved&&Math.abs(dx)>4){moved=true;el.classList.add('is-drag');}if(moved){el.scrollLeft=s0-dx;e.preventDefault();}});
const up=e=>{if(!down)return;down=false;if(!moved)return;const dx=e.clientX-x0;const kids=[...el.children].filter(c=>c.offsetWidth>0);const pad=parseFloat(getComputedStyle(el).paddingLeft)||0;
let cur=0,best=1e9;kids.forEach((c,i)=>{const d=Math.abs(c.offsetLeft-pad-el.scrollLeft);if(d<best){best=d;cur=i}});
const st=kids.findIndex(c=>c.offsetLeft-pad>=s0-2);let tgt=cur;if(Math.abs(dx)>40&&st>=0){tgt=Math.max(0,Math.min(kids.length-1,st+(dx<0?1:-1)));}
const left=kids[tgt]?kids[tgt].offsetLeft-pad:el.scrollLeft;el.classList.remove('is-drag');el.style.scrollSnapType='none';el.scrollTo({left,behavior:'smooth'});setTimeout(()=>{el.style.scrollSnapType='';},450);
const blk=ev=>{ev.preventDefault();ev.stopPropagation();};el.addEventListener('click',blk,{capture:true,once:true});setTimeout(()=>el.removeEventListener('click',blk,{capture:true}),50);};
addEventListener('pointerup',up);addEventListener('pointercancel',up);el.addEventListener('dragstart',e=>e.preventDefault());});})();
