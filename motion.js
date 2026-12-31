/* Hiệu ứng cho mọi thẻ (hiện dần khi cuộn tới, kể cả nội dung tải sau) . */
(()=>{
const CARDS='.card,.post,.subject-card,#promo,.tet-banner,.hero';
const on=()=>document.documentElement.classList.contains('fx');
let seen=new Set(),seenPage='';
/* diễn đàn và chat vẽ lại liên tục, nên nhớ thẻ đã hiện để không chớp lại */
const keyOf=el=>el.dataset.id||el.className+'|'+(el.querySelector('h1,h2,h3,strong,label')?.textContent||el.textContent).slice(0,60);
const view=new IntersectionObserver(entries=>{
 let n=0;
 entries.forEach(({isIntersecting,target})=>{
  if(!isIntersecting)return;
  view.unobserve(target);
  target.animate([{opacity:0,translate:'0 26px'},{opacity:1,translate:'0 0'}],{duration:650,delay:Math.min(n++,6)*90,easing:'cubic-bezier(.2,.8,.2,1)',fill:'backwards'});
 });
},{threshold:.05});
function scan(){
 const now=user?page+(page==='subject'?':'+subjectNow:''):'login';
 if(now!==seenPage){seenPage=now;seen=new Set();view.disconnect();}
 if(!on()||page==='quiz')return;
 root.querySelectorAll(CARDS).forEach(el=>{
  const key=keyOf(el);
  if(seen.has(key))return;
  seen.add(key);
  /* lúc sang trang, anim.js đã chạy hiệu ứng cho các thẻ này */
  if(!el.closest('.fx-enter'))view.observe(el);
 });
}
new MutationObserver(scan).observe(root,{childList:true,subtree:true});
scan();
})();
