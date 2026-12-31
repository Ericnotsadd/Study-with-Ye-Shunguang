/* Nhạc nền dạng đĩa than: bấm để bật/tắt, nhớ lựa chọn trên từng máy */
(()=>{
const audio=new Audio('assets/nhac-nen.mp3');audio.loop=true;
/* 50 là mức gốc (0.2); iPhone không cho chỉnh audio.volume nên mức 0 dùng muted */
let ducked=false,hush=1,hushTimer=null;
function applyVolume(){const v=window.soundLevel('music');audio.muted=v===0||hush===0;audio.volume=v/250*(ducked?.4:1)*hush;}
/* thi thật: hạ nhạc về 0 và giữ im đến khi rời bài */
window.hushMusic=(on,ms=0)=>{
 clearInterval(hushTimer);
 if(!on||!ms){hush=on?0:1;applyVolume();return;}
 const from=hush,began=performance.now();
 hushTimer=setInterval(()=>{const t=Math.min(1,(performance.now()-began)/ms);hush=from*(1-t);applyVolume();if(t===1)clearInterval(hushTimer);},40);
};
window.applyMusicVolume=applyVolume;applyVolume();
/* nhạc nền nhỏ lại trong lúc có âm thanh hiệu ứng lớn */
let duckTimer=null;window.duckMusic=ms=>{ducked=true;applyVolume();clearTimeout(duckTimer);duckTimer=setTimeout(()=>{ducked=false;applyVolume();},ms);};audio.preload='none';
let off=false;try{off=localStorage.getItem('sg-music')==='off';}catch(e){}
document.head.insertAdjacentHTML('beforeend','<style>'+
'#vinyl{position:fixed;bottom:25px;right:150px;z-index:25;width:44px;height:44px;padding:0;border:0;border-radius:50%;cursor:pointer;box-shadow:0 4px 14px #0005;'+
'background:radial-gradient(circle,#fff 0 2px,#c8161d 3px 8px,#f2c14e 9px 10px,transparent 11px),repeating-radial-gradient(circle,#161316 0 2px,#373238 2px 3px);animation:vinyl 3s linear infinite paused}'+
/* vệt sáng để thấy đĩa đang quay */
'#vinyl::after{content:"";position:absolute;inset:0;border-radius:50%;background:conic-gradient(transparent 0 40deg,#fff4 60deg,transparent 80deg 220deg,#fff4 240deg,transparent 260deg)}'+
'#vinyl.on{animation-play-state:running}#vinyl:not(.on){opacity:.65}@keyframes vinyl{to{transform:rotate(360deg)}}'+
/* sóng âm, nốt nhạc và bảng tên bài */
'#vinyl-fx{position:fixed;bottom:25px;right:150px;width:44px;height:44px;z-index:24;pointer-events:none;display:none}#vinyl-fx.on{display:block}'+
'#vinyl-fx i{position:absolute;inset:0;border:2px solid #f2c14e;border-radius:50%;animation:wave 2s ease-out infinite}#vinyl-fx i+i{animation-delay:1s}'+
'#vinyl-fx b{position:absolute;left:14px;top:0;color:#f2c14e;font-size:18px;text-shadow:0 1px 3px #0009;animation:note 2.4s ease-out infinite}#vinyl-fx b+b{left:28px;animation-delay:1.2s}'+
'@keyframes wave{from{opacity:.9;transform:scale(1)}to{opacity:0;transform:scale(1.7)}}@keyframes note{from{opacity:0;transform:translateY(0)}25%{opacity:1}to{opacity:0;transform:translate(-14px,-48px) rotate(-20deg)}}'+
/* bảng tên nằm dưới đĩa: mép phải neo ở tâm đĩa, mở dần sang trái rồi rút lại vào đĩa */
'#song{position:fixed;bottom:29px;right:172px;z-index:24;height:36px;line-height:34px;padding:0 32px 0 16px;border-radius:18px 0 0 18px;background:#221a29;color:#fff3d0;border:1px solid #f2c14e;font-size:14px;text-decoration:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:calc(100vw - 186px);clip-path:inset(0 0 0 100%);opacity:0;visibility:hidden;transition:clip-path .6s ease,opacity .25s ease .35s,visibility 0s .6s}'+
'#song.show{clip-path:inset(0);opacity:1;visibility:visible;transition:clip-path .6s ease,opacity .2s}</style>');
const disc=document.createElement('button');disc.type='button';disc.id='vinyl';document.body.append(disc);
document.body.insertAdjacentHTML('beforeend','<div id="vinyl-fx" aria-hidden="true"><i></i><i></i><b>♪</b><b>♫</b></div><a id="song" target="_blank" rel="noopener" href="https://www.youtube.com/watch?v=q3vi8oH7ACM">♫ ZZZ Suibian Temple OST - Theme 2</a>');
const waves=document.querySelector('#vinyl-fx'),song=document.querySelector('#song');let songTimer=null;
audio.addEventListener('playing',()=>{song.classList.add('show');clearTimeout(songTimer);songTimer=setTimeout(()=>song.classList.remove('show'),5000);});
function show(){
 const on=!audio.paused,label=on?'Tắt nhạc nền':'Bật nhạc nền';
 disc.classList.toggle('on',on);waves.classList.toggle('on',on);if(!on)song.classList.remove('show');disc.title=label;disc.setAttribute('aria-label',label);disc.setAttribute('aria-pressed',on);
}
audio.onplay=audio.onpause=show;show();
/* trả về true nếu phát được; lần tải trước bị lỗi thì tải lại */
const play=()=>{if(audio.error)audio.load();return audio.play().then(()=>true,e=>{console.warn('Chưa phát được nhạc nền:',e.name);return false;});};
audio.addEventListener('error',()=>{show();disc.title='Không tải được file nhạc assets/nhac-nen.mp3';});
disc.onclick=()=>{off=!audio.paused;if(off)audio.pause();else play();try{localStorage.setItem('sg-music',off?'off':'on');}catch(e){}};
/* trình duyệt chặn tự phát, nên chờ lần chạm đầu tiên vào trang */
function stopWaiting(){removeEventListener('click',first,true);removeEventListener('keydown',first,true);}
/* chỉ thôi chờ khi nhạc đã phát: phím như Shift, Ctrl không được trình duyệt tính là tương tác */
let held=false,wasOn=false;
/* Sudden Death có nhạc riêng nên tạm dừng nhạc nền */
window.holdMusic=h=>{if(h){wasOn=!audio.paused;held=true;audio.pause();}else{held=false;if(wasOn)play();}};
function first(e){
 if(held)return;
 if(off){stopWaiting();return;}
 if(!audio.paused||disc.contains(e.target))return;
 play().then(ok=>{if(ok)stopWaiting();});
}
audio.addEventListener('playing',stopWaiting);
/* thử phát ngay khi vào web; trình duyệt chặn thì chờ lần bấm hoặc gõ phím đầu tiên */
/* trình duyệt chặn tự phát thì hiện màn chào: một chạm là vào web và nhạc phát */
function gate(){
 const g=document.createElement('button');g.type='button';g.id='music-gate';
 g.innerHTML='<span>♫</span><strong>Chạm để vào</strong><small>Nhạc nền sẽ được bật</small>';
 g.style.cssText='position:fixed;inset:0;width:100%;z-index:70;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;border:0;border-radius:0;background:linear-gradient(135deg,#c8161d,#7d080e);color:#ffe9b0;font-size:22px';
 g.querySelector('span').style.fontSize='56px';g.querySelector('small').style.cssText='color:#ffe9b0;opacity:.8;font-size:14px';
 g.onclick=()=>g.remove();document.body.append(g);g.focus();
}
if(!off)audio.play().catch(e=>{console.warn('Chưa phát được nhạc nền:',e.name);if(e.name==='NotAllowedError')gate();});
addEventListener('click',first,true);addEventListener('keydown',first,true);
})();
