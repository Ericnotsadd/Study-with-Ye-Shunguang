/* Thẻ quảng bá web Home-work ở trang chủ, lời mời đổi luân phiên */
(()=>{
const URL_HW='https://mythicxn.github.io/Home-work/';
const LINES=['Bạn có thể ghé qua:','Đừng quên ghé thăm:','Rảnh thì ghé chơi nhé:','Thêm một góc học tập cho bạn:','Ghé một chút, biết đâu bạn sẽ thích:'];
let k=0;
document.head.insertAdjacentHTML('beforeend','<style>'+
'#promo{display:flex;flex-wrap:wrap;align-items:center;justify-content:flex-start;gap:28px;margin-top:22px;padding:16px 20px;border-radius:14px;border:2px solid var(--gold,#e8cb85);background:var(--paper,#fffaf3);color:var(--ink,#302832);text-decoration:none;transition:transform .2s,box-shadow .2s}'+
'#promo:hover,#promo:focus-visible{transform:translateY(-2px);box-shadow:0 10px 24px #0003}'+
'#promo small{display:block;font-size:14px;color:var(--muted,#6c6068)}#promo strong{display:block;font-size:20px;color:var(--rose,#a43a52)}'+
'#promo b{padding:9px 16px;border-radius:10px;background:var(--rose,#a43a52);color:#fff;white-space:nowrap}</style>');
function show(){
 const hero=root.querySelector('.hero');
 if(page!=='home'||!hero||root.querySelector('#promo'))return;
 hero.insertAdjacentHTML('afterend','<a id="promo" href="'+URL_HW+'" target="_blank" rel="noopener"><span><small></small><strong>Home-work</strong></span><b>Ghé thăm →</b></a>');
 root.querySelector('#promo small').textContent=LINES[k];
}
const promoRender=render;
render=function(){promoRender();show();};
show();
setInterval(()=>{const el=root.querySelector('#promo small');if(el){k=(k+1)%LINES.length;el.textContent=LINES[k];}},5000);
})();
