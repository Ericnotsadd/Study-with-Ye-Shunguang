/* Nghi thức đăng nhập, vào luyện tập, vào thi thật và khai điểm từ 9 trở lên. Nạp sau sfx.js. */
(()=>{
const SHOW_FROM=9;
/* tắt công tắc Hiệu ứng hoặc hệ máy yêu cầu giảm chuyển động thì bỏ qua */
const allowed=()=>document.documentElement.classList.contains('fx')&&!matchMedia('(prefers-reduced-motion:reduce)').matches;
/* mọi cảnh kết thúc theo một kiểu: mờ dần cả lớp phủ, hiệu ứng bên trong vẫn chạy tiếp nên không bị giật */
const EXIT_MS=900,CINEMA_EXIT_MS=1400;
const exitOverlay=el=>{
 if(!el||!el.isConnected||el.classList.contains('cine-exit'))return;
 el.classList.add('cine-exit');
 const cinema=el.classList.contains('cine-cinema'),ms=cinema?CINEMA_EXIT_MS:EXIT_MS;
 if(cinema)fadeLoginSound(ms);
 /* thi thật: hai nửa màn tách ra theo vết chém, để lộ đề bên dưới */
 [['.cine-half.top',-100],['.cine-half.bottom',100]].forEach(([part,to])=>el.querySelector(part)?.animate([{transform:'translateY(0)'},{transform:'translateY('+to+'%)'}],{duration:ms,easing:'cubic-bezier(.65,0,.35,1)',fill:'forwards'}));
 el.animate([{opacity:1},{opacity:1,offset:el.querySelector('.cine-half')?.55:0},{opacity:0}],{duration:ms,easing:'ease-in-out',fill:'forwards'}).onfinish=()=>el.remove();
};
const close=(immediate=false)=>{
 document.querySelectorAll('.cine').forEach(el=>{
  if(!immediate){exitOverlay(el);return;}
  if(el.classList.contains('cine-cinema'))endLoginSound();
  el.remove();
 });
};

/* âm thanh đăng nhập (assets/dang-nhap.mp3), độ lớn theo thanh "Hiệu ứng" */
let loginSound=null,soundLive=false;
function loginAudio(){
 if(!loginSound){loginSound=new Audio('dang-nhap.mp3');loginSound.preload='auto';}
 return loginSound;
}
/* iPhone chỉ cho phát tiếng ngay trong cú bấm: phát câm một nhịp để mở khóa */
function unlockLoginSound(){
 const a=loginAudio();soundLive=false;a.muted=true;
 a.play().then(()=>{if(!soundLive){a.pause();a.currentTime=0;}}).catch(()=>{});
}
function endLoginSound(){
 soundLive=false;loginSound?.pause();window.hushMusic?.(false);
}
/* bỏ qua giữa chừng thì tiếng nhỏ dần theo hình, không tắt phụt */
function fadeLoginSound(ms){
 const a=loginSound;if(!a||!soundLive){window.hushMusic?.(false);return;}
 soundLive=false;
 const from=a.volume,start=performance.now();
 const step=now=>{
  /* một cảnh mới đã dùng lại tiếng thì thôi */
  if(soundLive)return;
  const t=Math.min(1,(now-start)/ms);a.volume=Math.max(0,from*(1-t));
  if(t<1)requestAnimationFrame(step);else{a.pause();window.hushMusic?.(false);}
 };
 requestAnimationFrame(step);
}
function mount(cls,html,life){
 close(true);
 const el=document.createElement('div');el.className='cine '+cls;el.innerHTML=html;document.body.append(el);
 const ms=cls.startsWith('cine-cinema')?CINEMA_EXIT_MS:EXIT_MS;
 setTimeout(()=>exitOverlay(el),Math.max(500,life-ms));
 return el;
}

/* mây cuộn ánh kim trên mỗi cánh cửa */
const cloud='<svg viewBox="0 0 120 60" aria-hidden="true"><path d="M4 44h68c12 0 12-18 0-18-4-16-28-16-32-2-12-6-24 6-16 14m28-6c0-10 16-10 16 0s-12 8-10 2M48 52h64M14 56h24"/></svg>';
/* một khung nghi thức chung, mỗi loại chỉ khác màu và chữ */
const LENGTH=4700;
function epic(kind,small,title,seal){
 const sparks=Array.from({length:46},()=>'<i style="--x:'+(Math.random()*100).toFixed(1)+'%;--d:'+(Math.random()*1.6).toFixed(2)+'s;--s:'+(3+Math.random()*6).toFixed(1)+'px;--w:'+(Math.random()*80-40).toFixed(0)+'px"></i>').join('');
 const wing=side=>'<div class="cine-wing '+side+'">'+cloud+cloud+cloud+'</div>';
 const ring=(cls,body)=>'<svg class="cine-orbit '+cls+'" viewBox="0 0 200 200">'+body+'</svg>';
 const scene='<div class="cine-sky"></div>'+wing('left')+wing('right')+'<div class="cine-rays"></div>'+
  '<div class="cine-center">'+ring('a',blades+'<circle cx="100" cy="100" r="66"/>')+ring('b','<circle cx="100" cy="100" r="96" stroke-dasharray="1 6"/><circle cx="100" cy="100" r="88" stroke-dasharray="30 12"/>')+
  '<b class="cine-shock"></b><b class="cine-shock two"></b><b class="cine-shock three"></b></div>'+
  '<div class="cine-sparks">'+sparks+'</div>'+
  '<div class="cine-token"><small>'+small+'</small><strong>'+esc(title)+'</strong>'+(seal?'<b>'+seal+'</b>':'')+'</div>';
 /* thi thật: dựng hai nửa giống nhau để vệt kiếm chém đôi màn hình */
 const halves=kind==='seal';
 const el=mount('cine-epic '+kind,(halves?'<div class="cine-half top" aria-hidden="true">'+scene+'</div><div class="cine-half bottom" aria-hidden="true">'+scene+'</div>':'<div class="cine-scene" aria-hidden="true">'+scene+'</div>')+
  '<i class="cine-slash"></i><i class="cine-slash cross"></i><i class="cine-flash"></i>',LENGTH);
 el.setAttribute('role','status');el.setAttribute('aria-label',small+', '+title);
 el.onclick=()=>exitOverlay(el);return el;
}

/* vòng tám thanh kiếm quay quanh điểm số */
const blades=Array.from({length:8},(_,i)=>'<path transform="rotate('+i*45+' 100 100)" d="M100 4l5 14-3 24h6v4h-6v9h-4v-9h-6v-4h6l-3-24z"/>').join('');
function scoreReveal(score){
 const el=mount('cine-score','<div class="cine-stage"><svg class="cine-ring" viewBox="0 0 200 200" aria-hidden="true">'+blades+'<circle cx="100" cy="100" r="62"/><circle cx="100" cy="100" r="68" stroke-dasharray="3 7"/></svg><div class="cine-number">'+esc(score)+'</div></div><p>Khai điểm · Xuất sắc</p><button type="button">Xem bài làm</button>',7000);
 el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Điểm '+score+' trên 10');
 el.onclick=()=>exitOverlay(el);el.querySelector('button').focus({preventScroll:true});
}

let hushDelay=null;
const cineStart=start;
start=async function(mode){
 const before=active;
 await cineStart(mode);
 if(!active||active===before)return;
 if(mode!=='exam'){if(allowed()){epic('warm','Khai cuộc luyện kiếm',active.exam.title,'LUYỆN TẬP · KHỞI ĐỘNG');window.sfxWarmup?.();}return;}
 /* nhạc nền tắt suốt bài thi, kể cả khi đã tắt hiệu ứng */
 hushDelay=setTimeout(()=>window.hushMusic?.(true,550),allowed()?2600:0);
 if(!allowed())return;
 /* bù lại thời gian chạy hiệu ứng để không mất giờ làm bài */
 if(active.end)active.end+=LENGTH;
 epic('seal','Lệnh bài khai khảo',active.exam.title,'THI THẬT · ĐÃ NIÊM PHONG');window.sfxSeal?.();
};
/* nộp, dừng hoặc bị hủy bài đều đi qua stop(): mở lại nhạc */
const cineStop=stop;
stop=function(){
 clearTimeout(hushDelay);const activeScene=document.querySelector('.cine-seal,.cine-warm');if(activeScene)exitOverlay(activeScene);window.hushMusic?.(false);
 cineStop();
};
const cineFinish=finish;
finish=function(){
 if(!active)return;
 close();
 cineFinish();
 const score=records().at(-1)?.score;
 if(Number(score)>=SHOW_FROM&&allowed()){setTimeout(()=>{scoreReveal(score);window.sfxJade?.();},300);}
};
document.addEventListener('keydown',e=>{if(e.key==='Escape')close();});
/* rời trang giữa chừng thì gỡ ngay, không che cảnh báo giám sát */
document.addEventListener('visibilitychange',()=>{if(document.hidden)close(true);});

/* đăng nhập thành công: vào, giữ, tan. Admin và thí sinh có hình và tiếng khác nhau */
/* Đăng nhập dựng như một cảnh phim 10.5s, khớp từng nhịp với dang-nhap.mp3:
   0 linh khí hội tụ trước sơn môn (tiếng dâng) · 3.6 đại kiếm giáng, cửa mở (tiếng nổ)
   3.8–6 kiếm bay, pháo hoa, hiện danh · 6–8.8 đóng ấn, lắng lại · 8.8–10.5 bước vào ánh sáng */
const LOGIN_LENGTH=10530;
const sword='<svg viewBox="0 0 40 220"><path class="blade" d="M20 218L10 186V66h20v120z"/><path class="spine" d="M20 70v132"/><path class="hilt" d="M2 56h36v10H2zM15 16h10v40H15zM20 2l8 8-8 8-8-8z"/></svg>';
const ridge=(cls,d)=>'<svg class="cm-ridge '+cls+'" viewBox="0 0 400 160" preserveAspectRatio="none"><path d="'+d+'"/></svg>';
function cinemaLogin(name,admin){
 const rand=(a,b)=>(a+Math.random()*(b-a)).toFixed(2);
 const many=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
 const small=innerWidth<761;
 const stars=many(small?30:60,()=>'<i style="left:'+rand(0,100)+'%;top:'+rand(0,70)+'%;--d:'+rand(0,2.5)+'s"></i>');
 /* tia linh khí hút về tâm, càng gần lúc nổ càng dày */
 const streaks=many(small?30:54,i=>{const n=small?30:54;return '<i style="--r:'+rand(0,360)+'deg;--d:'+(2.7*Math.sqrt(i/n)).toFixed(2)+'s"></i>';});
 const ringSwords=many(admin?12:8,i=>'<i style="--r:'+(i*360/(admin?12:8))+'deg">'+sword+'</i>');
 const flyers=many(admin?14:8,i=>'<i class="cm-flyer'+(i%2?' back':'')+'" style="--top:'+rand(5,82)+'%;--d:'+(3.7+i*.16).toFixed(2)+'s;--size:'+rand(.6,1.3)+'">'+sword+'</i>');
 const works=[[22,24,3.75],[78,20,4.15],[14,62,4.75],[85,58,5.3],[50,14,6.05],[30,78,6.7],[72,76,7.3]]
  .slice(0,admin?7:5).map(([x,y,d],k)=>'<div class="cm-work'+(k%2?' alt':'')+'" style="left:'+x+'%;top:'+y+'%;--d:'+d+'s">'+many(small?12:18,i=>'<i style="--r:'+(i*360/(small?12:18))+'deg"></i>')+'</div>').join('');
 const sparks=many(small?30:(admin?64:44),()=>'<i style="--x:'+rand(0,100)+'%;--d:'+rand(3.7,7.8)+'s;--s:'+rand(2,7)+'px;--w:'+rand(-60,60)+'px"></i>');
 /* mỗi chữ cái hiện lần lượt, giữ nguyên từng từ khi xuống dòng */
 let n=0;
 const letters=name.normalize('NFC').split(' ').map(word=>'<span>'+Array.from(word).map(c=>'<b style="--i:'+(n++)+'">'+esc(c)+'</b>').join('')+'</span>').join(' ');
 const door=side=>'<div class="cm-door '+side+'"><i></i></div>';
 const lantern=(side,word)=>'<i class="cm-lantern '+side+'"><b>'+word+'</b></i>';
 const el=mount('cine-cinema '+(admin?'admin':'guest'),
  '<div class="cm-shake" aria-hidden="true">'+
   '<div class="cm-camera">'+
    '<div class="cm-sky"></div><div class="cm-stars">'+stars+'</div><div class="cm-rays"></div><div class="cm-moon"></div>'+
    ridge('far','M0 160V96L40 60 70 88 118 30 160 86 205 52 250 92 300 24 345 80 400 48V160z')+
    ridge('mid','M0 160V122L55 78 92 112 140 70 196 124 248 84 292 118 352 66 400 104V160z')+
    ridge('near','M0 160V140L48 116 100 142 160 120 220 148 285 118 340 138 400 122V160z')+
    '<div class="cm-mist"></div>'+door('left')+door('right')+'<div class="cm-seam"></div>'+
   '</div>'+
   '<div class="cm-gather">'+streaks+'</div><div class="cm-circle">'+ringSwords+'</div><b class="cm-core"></b>'+
   '<p class="cm-call one">Linh khí hội tụ</p><p class="cm-call two">Kiếm ý thức tỉnh</p>'+
   '<i class="cm-great">'+sword+'</i><b class="cm-wave"></b><b class="cm-wave two"></b><b class="cm-wave three"></b>'+
   works+flyers+lantern('left','福')+lantern('right','春')+
  '</div>'+
  '<div class="cm-sparks" aria-hidden="true">'+sparks+'</div>'+
  '<div class="cm-title"><small>'+(admin?'Tông chủ · Lệnh bài khai môn':'Môn đồ · Nhập tịch')+'</small><strong>'+letters+'</strong><em>'+(admin?'Vân Quy Sơn mở cửa đón tông chủ':'Sơn môn đã mở, mời nhập học')+'</em><u>'+(admin?'TÔNG CHỦ':'NHẬP MÔN')+'</u></div>'+
  '<i class="cm-bar top"></i><i class="cm-bar bottom"></i><i class="cm-load"></i><i class="cm-flash"></i><i class="cm-white"></i><span class="cm-skip">Chạm để bỏ qua</span>',LOGIN_LENGTH);
 el.setAttribute('role','status');el.setAttribute('aria-label',(admin?'Chào mừng tông chủ ':'Chào mừng ')+name);
 el.onclick=()=>exitOverlay(el);
}
window.ysgLoginCelebrate=(name,admin)=>{
 if(!allowed())return;
 const a=loginAudio(),level=window.soundLevel?window.soundLevel('sfx'):50;
 soundLive=true;a.muted=level===0;a.volume=Math.min(1,level/50*.7);
 try{a.currentTime=0;}catch(e){}
 window.hushMusic?.(true,350);
 /* hình chỉ bắt đầu khi tiếng đã phát, để hai bên khớp nhau; chờ tối đa 0.7s */
 let begun=false;
 const begin=()=>{if(!begun){begun=true;cinemaLogin(name,admin);}};
 a.play().then(begin,begin);setTimeout(begin,700);
};
/* bọc bước gửi biểu mẫu cuối cùng: chỉ chạy khi thật sự vào được */
function celebrateOnLogin(){
 const f=root.querySelector('.login-form');if(!f||!f.onsubmit||f.dataset.cine)return;
 f.dataset.cine='1';
 if(allowed())loginAudio();
 const next=f.onsubmit;
 f.onsubmit=async e=>{
  e.preventDefault();
  if(f.dataset.busy)return;f.dataset.busy='1';
  if(allowed())unlockLoginSound();
  try{
   await next.call(f,e);
   if(user&&!f.isConnected)ysgLoginCelebrate(user,user===CONFIG.ADMIN);
  }finally{delete f.dataset.busy;}
 };
}
const cineLogin=login;
login=function(){cineLogin();celebrateOnLogin();};
celebrateOnLogin();
})();
