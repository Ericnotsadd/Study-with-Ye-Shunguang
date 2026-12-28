/* Nhạc nền dạng đĩa than: bấm để bật/tắt, nhớ lựa chọn trên từng máy */
(()=>{
const audio=new Audio('assets/nhac-nen.mp3');audio.loop=true;audio.volume=.35;audio.preload='none';
let off=false;try{off=localStorage.getItem('sg-music')==='off';}catch(e){}
document.head.insertAdjacentHTML('beforeend','<style>'+
'#vinyl{position:fixed;bottom:25px;right:150px;z-index:25;width:44px;height:44px;padding:0;border:0;border-radius:50%;cursor:pointer;box-shadow:0 4px 14px #0005;'+
'background:radial-gradient(circle,#fff 0 2px,#c8161d 3px 8px,#f2c14e 9px 10px,transparent 11px),repeating-radial-gradient(circle,#161316 0 2px,#373238 2px 3px);animation:vinyl 3s linear infinite paused}'+
/* vệt sáng để thấy đĩa đang quay */
'#vinyl::after{content:"";position:absolute;inset:0;border-radius:50%;background:conic-gradient(transparent 0 40deg,#fff4 60deg,transparent 80deg 220deg,#fff4 240deg,transparent 260deg)}'+
'#vinyl.on{animation-play-state:running}#vinyl:not(.on){opacity:.65}@keyframes vinyl{to{transform:rotate(360deg)}}'+
'@media(prefers-reduced-motion:reduce){#vinyl{animation:none}}</style>');
const disc=document.createElement('button');disc.type='button';disc.id='vinyl';document.body.append(disc);
function show(){
 const on=!audio.paused,label=on?'Tắt nhạc nền':'Bật nhạc nền';
 disc.classList.toggle('on',on);disc.title=label;disc.setAttribute('aria-label',label);disc.setAttribute('aria-pressed',on);
}
audio.onplay=audio.onpause=show;show();
const play=()=>audio.play().catch(()=>{});
disc.onclick=()=>{off=!audio.paused;if(off)audio.pause();else play();try{localStorage.setItem('sg-music',off?'off':'on');}catch(e){}};
/* trình duyệt chặn tự phát, nên chờ lần chạm đầu tiên vào trang */
function first(e){
 if(!off&&audio.paused&&!disc.contains(e.target))play();
 removeEventListener('click',first,true);removeEventListener('keydown',first,true);
}
addEventListener('click',first,true);addEventListener('keydown',first,true);
})();
