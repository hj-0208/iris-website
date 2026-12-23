(()=>{const m=document.querySelector('#svc-mosida .mm');if(!m)return;
const fit=()=>m.style.setProperty('--mms',(m.clientWidth/780).toFixed(5));fit();addEventListener('resize',fit);if(window.ResizeObserver)new ResizeObserver(fit).observe(m);
const vis=()=>{if(document.getElementById('top').hidden)return false;const r=m.getBoundingClientRect();if(r.width<10||r.bottom<innerHeight*.15||r.top>innerHeight*.85)return false;const e=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return !!(e&&m.contains(e));};
let t=0,was=false;setInterval(()=>{const v=vis();if(!v){if(was){m.classList.remove('is-on');t=0;}was=false;return;}was=true;t+=250;
const c=t%6500;m.classList.toggle('is-on',c>=1250&&c<4750);},250);})();
