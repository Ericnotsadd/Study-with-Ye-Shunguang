/* Thẻ quảng bá web Home-work ở trang chủ, một dòng lời mời */
(()=>{
const URL_HW='https://mythicxn.github.io/Home-work/';
document.head.insertAdjacentHTML('beforeend','<style>'+
'#promo{display:flex;flex-wrap:wrap;align-items:center;justify-content:flex-start;gap:28px;margin-top:22px;padding:16px 20px;border-radius:14px;border:2px solid var(--gold,#e8cb85);background:var(--paper,#fffaf3);color:var(--ink,#302832);text-decoration:none;transition:transform .2s,box-shadow .2s}'+
'#promo:hover,#promo:focus-visible{transform:translateY(-2px);box-shadow:0 10px 24px #0003}'+
'#promo span{font-size:18px;color:var(--muted,#6c6068)}#promo strong{color:var(--rose,#a43a52)}'+
'@media(max-width:760px){#promo{gap:12px}#promo span{font-size:15px}}'+
'#promo b{padding:9px 16px;border-radius:10px;background:var(--rose,#a43a52);color:#fff;white-space:nowrap}</style>');
function show(){
 const hero=root.querySelector('.hero');
 if(page!=='home'||!hero||root.querySelector('#promo'))return;
 hero.insertAdjacentHTML('afterend','<a id="promo" href="'+URL_HW+'" target="_blank" rel="noopener"><span>Đừng quên ghé thăm: <strong>Lunar homework</strong></span><b>Ghé thăm →</b></a>');
}
const promoRender=render;
render=function(){promoRender();show();};
show();
})();
