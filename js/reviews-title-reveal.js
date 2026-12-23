(()=>{const t=document.querySelector('#top .rv .rv__title');if(!t)return;let ok=false;
const f=()=>{const r=t.getBoundingClientRect(),vh=innerHeight;if(document.getElementById('top').hidden)return;
if(!ok&&r.height>0&&r.top<vh*.9&&r.bottom>0){ok=true;t.classList.add('is-rise');}
else if(ok&&r.top>vh*1.05&&t.closest('.rv').getBoundingClientRect().top>vh){ok=false;t.classList.remove('is-rise');}};
addEventListener('scroll',f,{passive:true});addEventListener('iris:view',()=>{ok=false;t.classList.remove('is-rise');requestAnimationFrame(f)});f();})();
