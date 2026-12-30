/* Nghi thức đăng nhập, vào luyện tập, vào thi thật và khai điểm từ 9 trở lên. Nạp sau sfx.js. */
(()=>{
const SHOW_FROM=9;
/* tắt công tắc Hiệu ứng hoặc hệ máy yêu cầu giảm chuyển động thì bỏ qua */
const allowed=()=>document.documentElement.classList.contains('fx')&&!matchMedia('(prefers-reduced-motion:reduce)').matches;
const close=()=>{
 if(document.querySelector('.cine-cinema'))endLoginSound();
 document.querySelectorAll('.cine').forEach(x=>x.remove());
};

/* âm thanh đăng nhập (assets/dang-nhap.mp3), độ lớn theo thanh "Hiệu ứng" */
let loginSound=null,soundLive=false;
function loginAudio(){
 if(!loginSound){loginSound=new Audio('assets/dang-nhap.mp3');loginSound.preload='auto';}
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
function mount(cls,html,life){
 close();
 const el=document.createElement('div');el.className='cine '+cls;el.innerHTML=html;document.body.append(el);
 setTimeout(()=>el.remove(),life);return el;
}

/* mây cuộn ánh kim trên mỗi cánh cửa */
const cloud='<svg viewBox="0 0 120 60" aria-hidden="true"><path d="M4 44h68c12 0 12-18 0-18-4-16-28-16-32-2-12-6-24 6-16 14m28-6c0-10 16-10 16 0s-12 8-10 2M48 52h64M14 56h24"/></svg>';
/* một khung nghi thức chung, mỗi loại chỉ khác màu và chữ */
const LENGTH=1700;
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
 const life=kind==='seal'?1700:900;
 const el=mount('cine-epic '+kind,(halves?'<div class="cine-half top" aria-hidden="true">'+scene+'</div><div class="cine-half bottom" aria-hidden="true">'+scene+'</div>':'<div class="cine-scene" aria-hidden="true">'+scene+'</div>')+
  '<i class="cine-slash"></i><i class="cine-slash cross"></i><i class="cine-flash"></i>',life);
 el.setAttribute('role','status');el.setAttribute('aria-label',small+', '+title);
 el.onclick=close;return el;
}

/* vòng tám thanh kiếm quay quanh điểm số */
const blades=Array.from({length:8},(_,i)=>'<path transform="rotate('+i*45+' 100 100)" d="M100 4l5 14-3 24h6v4h-6v9h-4v-9h-6v-4h6l-3-24z"/>').join('');
function scoreReveal(score){
 const el=mount('cine-score','<div class="cine-stage"><svg class="cine-ring" viewBox="0 0 200 200" aria-hidden="true">'+blades+'<circle cx="100" cy="100" r="62"/><circle cx="100" cy="100" r="68" stroke-dasharray="3 7"/></svg><div class="cine-number">'+esc(score)+'</div></div><p>Khai điểm · Xuất sắc</p><button type="button">Xem bài làm</button>',7000);
 el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Điểm '+score+' trên 10');
 el.onclick=close;el.querySelector('button').focus({preventScroll:true});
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
 clearTimeout(hushDelay);document.querySelector('.cine-seal,.cine-warm')?.remove();window.hushMusic?.(false);
 cineStop();
};
const cineFinish=finish;
finish=function(){
 if(!active)return;
 close();
 cineFinish();
 const score=records().at(-1)?.score;
 if(Number(score)>=SHOW_FROM&&allowed()){scoreReveal(score);window.sfxJade?.();}
};
document.addEventListener('keydown',e=>{if(e.key==='Escape')close();});
/* rời trang giữa chừng thì gỡ ngay, không che cảnh báo giám sát */
document.addEventListener('visibilitychange',()=>{if(document.hidden)close();});

/* Nghi thức đăng nhập: Admin 5.5s, thí sinh 1.35s. Âm thanh được tạo riêng trong sfx.js. */
function cinemaLogin(name,admin){
 const life=admin?5500:1350;
 const el=document.createElement('div');
 el.className='cine cine-login-scene '+(admin?'admin':'guest');
 const safeName=esc(name);
 el.innerHTML='<div class="cl-backdrop" aria-hidden="true"></div>'+
  (admin?'<div class="cl-sigil" aria-hidden="true"><i></i><i></i><i></i><b>✦</b></div>':'')+
  '<div class="cl-token"><small>'+(admin?'TÔNG CHỦ · LỆNH BÀI KHAI MÔN':'MÔN ĐỒ · NHẬP TỊCH')+'</small><strong>'+safeName+'</strong><em>'+(admin?'YUNKUI SUMMIT · KHAI ẤN':'SƠN MÔN · NHẬP MÔN')+'</em></div>'+
  '<div class="cl-cloud" aria-hidden="true"></div><span class="cl-skip">Chạm để bỏ qua</span>';
 document.body.append(el);
 el.setAttribute('role','status');el.setAttribute('aria-label',(admin?'Chào mừng tông chủ ':'Chào mừng ')+name);
 el.onclick=()=>el.remove();
 const finish=()=>{if(el.isConnected)el.remove();endLoginSound();};
 setTimeout(finish,life);
 window.sfxLogin?.(admin);
}
window.ysgLoginCelebrate=(name,admin)=>{
 if(!allowed())return;
 window.hushMusic?.(true,admin?5600:1500);
 cinemaLogin(name,admin);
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
