/* Nghi thức đăng nhập, vào luyện tập, vào thi thật và khai điểm từ 9 trở lên. Nạp sau sfx.js. */
(()=>{
const SHOW_FROM=9;
/* tắt công tắc Hiệu ứng hoặc hệ máy yêu cầu giảm chuyển động thì bỏ qua */
const allowed=()=>document.documentElement.classList.contains('fx')&&!matchMedia('(prefers-reduced-motion:reduce)').matches;
const close=()=>document.querySelectorAll('.cine').forEach(x=>x.remove());
function mount(cls,html,life){
 close();
 const el=document.createElement('div');el.className='cine '+cls;el.innerHTML=html;document.body.append(el);
 setTimeout(()=>el.remove(),life);return el;
}

/* mây cuộn ánh kim trên mỗi cánh cửa */
const cloud='<svg viewBox="0 0 120 60" aria-hidden="true"><path d="M4 44h68c12 0 12-18 0-18-4-16-28-16-32-2-12-6-24 6-16 14m28-6c0-10 16-10 16 0s-12 8-10 2M48 52h64M14 56h24"/></svg>';
/* một khung nghi thức chung, mỗi loại chỉ khác màu và chữ */
const LENGTH=3200;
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

/* đăng nhập thành công: vào, giữ, tan. Admin và thí sinh có hình và tiếng khác nhau */
/* Đăng nhập dựng như một cảnh phim 4.6s:
   0 núi non dưới trăng · 0.5 kiếm bay · 1.35 đại kiếm giáng · 1.6 sơn môn mở · 2.3 hiện danh · 3.9 lao vào ánh sáng */
const LOGIN_LENGTH=4600;
const sword='<svg viewBox="0 0 40 220"><path class="blade" d="M20 218L10 186V66h20v120z"/><path class="spine" d="M20 70v132"/><path class="hilt" d="M2 56h36v10H2zM15 16h10v40H15zM20 2l8 8-8 8-8-8z"/></svg>';
const ridge=(cls,d)=>'<svg class="cm-ridge '+cls+'" viewBox="0 0 400 160" preserveAspectRatio="none"><path d="'+d+'"/></svg>';
function cinemaLogin(name,admin){
 const rand=(a,b)=>(a+Math.random()*(b-a)).toFixed(2);
 const flyers=Array.from({length:admin?9:4},(_,i)=>'<i class="cm-flyer" style="--top:'+rand(6,62)+'%;--d:'+(.45+i*.09).toFixed(2)+'s;--size:'+rand(.6,1.3)+'">'+sword+'</i>').join('');
 const sparks=Array.from({length:admin?60:34},()=>'<i style="--x:'+rand(0,100)+'%;--d:'+rand(1.4,3.2)+'s;--s:'+rand(2,7)+'px;--w:'+rand(-60,60)+'px"></i>').join('');
 /* mỗi chữ cái hiện lần lượt, giữ nguyên từng từ khi xuống dòng */
 let n=0;
 const letters=name.normalize('NFC').split(' ').map(word=>'<span>'+Array.from(word).map(c=>'<b style="--i:'+(n++)+'">'+esc(c)+'</b>').join('')+'</span>').join(' ');
 const door=side=>'<div class="cm-door '+side+'"><i></i></div>';
 const el=mount('cine-cinema '+(admin?'admin':'guest'),
  '<div class="cm-camera" aria-hidden="true">'+
   '<div class="cm-sky"></div><div class="cm-rays"></div><div class="cm-moon"></div>'+
   ridge('far','M0 160V96L40 60 70 88 118 30 160 86 205 52 250 92 300 24 345 80 400 48V160z')+
   ridge('mid','M0 160V122L55 78 92 112 140 70 196 124 248 84 292 118 352 66 400 104V160z')+
   ridge('near','M0 160V140L48 116 100 142 160 120 220 148 285 118 340 138 400 122V160z')+
   '<div class="cm-mist"></div>'+door('left')+door('right')+'<div class="cm-seam"></div>'+flyers+
  '</div>'+
  '<i class="cm-great" aria-hidden="true">'+sword+'</i><b class="cm-wave" aria-hidden="true"></b><b class="cm-wave two" aria-hidden="true"></b>'+
  '<div class="cm-sparks" aria-hidden="true">'+sparks+'</div>'+
  '<div class="cm-title"><small>'+(admin?'Tông chủ · Lệnh bài khai môn':'Môn đồ · Nhập tịch')+'</small><strong>'+letters+'</strong><em>'+(admin?'Vân Quy Sơn mở cửa đón tông chủ':'Sơn môn đã mở, mời nhập học')+'</em><u>'+(admin?'TÔNG CHỦ':'NHẬP MÔN')+'</u></div>'+
  '<i class="cm-bar top"></i><i class="cm-bar bottom"></i><i class="cm-flash"></i><i class="cm-white"></i><span class="cm-skip">Chạm để bỏ qua</span>',LOGIN_LENGTH);
 el.setAttribute('role','status');el.setAttribute('aria-label',(admin?'Chào mừng tông chủ ':'Chào mừng ')+name);
 el.onclick=close;
}
window.ysgLoginCelebrate=(name,admin)=>{
 if(!allowed())return;
 window.sfxLogin?.(admin);
 cinemaLogin(name,admin);
};
/* bọc bước gửi biểu mẫu cuối cùng: chỉ chạy khi thật sự vào được */
function celebrateOnLogin(){
 const f=root.querySelector('.login-form');if(!f||!f.onsubmit||f.dataset.cine)return;
 f.dataset.cine='1';
 const next=f.onsubmit;
 f.onsubmit=async e=>{
  e.preventDefault();
  if(f.dataset.busy)return;f.dataset.busy='1';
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
