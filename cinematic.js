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
const close=(immediate=false,which='.cine')=>{
 document.querySelectorAll(which).forEach(el=>{
  if(!immediate){exitOverlay(el);return;}
  if(el.classList.contains('cine-cinema'))endLoginSound();
  el.remove();
 });
};

/* âm thanh đăng nhập (dang-nhap.mp3 ở thư mục gốc hoặc trong assets), độ lớn theo thanh "Hiệu ứng" */
let loginSound=null,soundLive=false;
function loginAudio(){
 if(!loginSound){
  loginSound=document.createElement('audio');
  /* trình duyệt thử lần lượt từng nguồn, file nằm ở đâu cũng nhận */
  ['dang-nhap.mp3?v=3','assets/dang-nhap.mp3?v=3'].forEach(src=>{const s=document.createElement('source');s.src=src;s.type='audio/mpeg';loginSound.append(s);});
  loginSound.preload='auto';
 }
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
 el.__exitRemaining=Math.max(500,life-ms);
 el.__exitDeadline=Date.now()+el.__exitRemaining;
 /* cảnh đăng nhập tự canh giờ theo khung hình, nên dừng được cả hình lẫn tiếng */
 if(!cls.startsWith('cine-cinema'))el.__exitTimer=setTimeout(()=>exitOverlay(el),el.__exitRemaining);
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

/* Sudden Death mượn đúng nghi thức của thi thật; trả về số mili giây cảnh che màn hình */
window.ysgSealCeremony=(title,note)=>{
 if(!allowed())return 0;
 epic('seal','Lệnh bài khai khảo',title,note);window.sfxSeal?.();return LENGTH-EXIT_MS;
};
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
 const scene=epic('seal','Lệnh bài khai khảo',active.exam.title,'THI THẬT · ĐÃ NIÊM PHONG');window.sfxSeal?.();
 /* giữ đồng hồ và giám sát đến khi giao diện làm bài hiện ra hẳn */
 const run=active;run.intro=true;clearInterval(timer);timer=null;
 const wait=setInterval(()=>{
  if(active!==run){clearInterval(wait);return;}
  if(scene.isConnected||document.hidden)return;
  clearInterval(wait);run.intro=false;wasHidden=false;
  run.end=Date.now()+run.exam.minutes*60000;timer=setInterval(tick,500);tick();
  enterFullscreen();
 },100);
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
/* Dừng deadline kết cảnh trong lúc tab ẩn, rồi tiếp tục phần còn lại khi quay lại.
   Không gỡ lớp phủ hay tạo lại cảnh nên animation không bị cắt. */
document.addEventListener('visibilitychange',()=>{
 document.querySelectorAll('.cine').forEach(el=>{
  /* xét theo tên lớp, không theo __exitTimer: hẹn giờ đã tạm dừng thì bằng 0 và vẫn phải chạy tiếp */
  if(el.classList.contains('cine-cinema')||el.classList.contains('cine-exit'))return;
  if(document.hidden){
   clearTimeout(el.__exitTimer);el.__exitTimer=0;
   el.__exitRemaining=Math.max(0,el.__exitDeadline-Date.now());
  }else if(!el.__exitTimer){
   el.__exitDeadline=Date.now()+el.__exitRemaining;
   el.__exitTimer=setTimeout(()=>{el.__exitTimer=0;exitOverlay(el);},el.__exitRemaining);
  }
 });
});

/* đăng nhập thành công: vào, giữ, tan. Admin và thí sinh có hình và tiếng khác nhau */
/* Đăng nhập: cảnh Canvas 2D canh theo dang-nhap.mp3, hình bám theo đồng hồ của nhạc.
   0.70–3.78 mười tiếng trống dồn · 4.44 tiếng nổ lớn, hiện danh · 8.9 cao trào, đóng ấn · sau đó ngân tắt.
   Admin: "Tông chủ giá lâm" (vạn kiếm, kim long). Thí sinh: "Môn đồ nhập môn" (thềm đá, sơn môn, thiên đăng). */
const ADMIN_LENGTH=15400,GUEST_LENGTH=11800,BOOM=4.44,PEAK=8.9,TAU=Math.PI*2;
const DRUMS=[.7,.84,.98,1.16,1.44,1.79,2.23,2.69,3.27,3.78];
const clamp=v=>v<0?0:v>1?1:v;
const span=(t,a,b)=>clamp((t-a)/(b-a));
const lerp=(a,b,p)=>a+(b-a)*p;
const easeOut=p=>1-Math.pow(1-p,3);
const easeInOut=p=>p<.5?4*p*p*p:1-Math.pow(-2*p+2,3)/2;
const backOut=p=>1+2.7*Math.pow(p-1,3)+1.7*Math.pow(p-1,2);
const rand=(a,b)=>a+Math.random()*(b-a);
const list=(count,f)=>Array.from({length:count},(_,i)=>f(i,count));
/* vẽ sẵn các hình có hào quang một lần, khung hình nào cũng chỉ việc dán lại */
function sprite(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);return c;}
const glowSprite=color=>sprite(128,128,x=>{const g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#fff');g.addColorStop(.18,color);g.addColorStop(1,'transparent');x.fillStyle=g;x.fillRect(0,0,128,128);});
/* kiếm chỉ mũi xuống, tâm sprite là tâm thanh kiếm */
const swordSprite=(blade,edge,glow)=>sprite(120,480,x=>{
 x.translate(40,20);x.scale(1,2);x.shadowColor=glow;x.shadowBlur=26;x.lineJoin='round';
 x.fillStyle=blade;x.strokeStyle=edge;x.lineWidth=2;x.fill(new Path2D('M20 218L10 186V66h20v120z'));x.stroke(new Path2D('M20 218L10 186V66h20v120z'));
 x.shadowBlur=0;x.strokeStyle=glow;x.stroke(new Path2D('M20 70v132'));
 x.shadowBlur=14;x.fillStyle=edge;x.fill(new Path2D('M2 56h36v10H2zM15 16h10v40H15zM20 2l8 8-8 8-8-8z'));
});
/* công cụ vẽ dùng chung cho hai cảnh */
function painter(x,size){
 const dot=(img,px,py,s,alpha=1)=>{if(alpha<=0)return;x.globalAlpha=Math.min(1,alpha);x.drawImage(img,px-s/2,py-s/2,s,s);x.globalAlpha=1;};
 const sky=colors=>{const g=x.createLinearGradient(0,0,0,size.H);colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));x.fillStyle=g;x.fillRect(-30,-30,size.W+60,size.H+60);};
 const ring=(px,py,r,color,width,alpha,flat=1)=>{if(alpha<=0||r<=0)return;x.globalAlpha=Math.min(1,alpha);x.strokeStyle=color;x.lineWidth=width;x.beginPath();x.ellipse(px,py,r,r*flat,0,0,TAU);x.stroke();x.globalAlpha=1;};
 const ridge=(points,color,base,height,drop=0)=>{const {W,H}=size;x.beginPath();x.moveTo(-30,H+30);points.forEach((p,i)=>x.lineTo(-30+(W+60)*i/(points.length-1),H*base-H*height*p+drop));x.lineTo(W+30,H+30);x.closePath();x.fillStyle=color;x.fill();};
 const firework=(t,at,px,py,reach,images,count)=>{const p=span(t,at,at+1.5);if(!p||p===1)return;const d=reach*easeOut(p);
  for(let i=0;i<count;i++){const a=i*TAU/count,k=i%2?.62:1;dot(images[i%images.length],px+Math.cos(a)*d*k,py+Math.sin(a)*d*k+60*p*p,24*(1-p*.6),1-p*p);}};
 return {dot,sky,ring,ridge,firework};
}

/* ── ADMIN: chín tầng trời đỏ, mười thanh kiếm theo trống, kim long xuất thế ── */
function adminScene(x,size,small){
 const {dot,sky,ring,ridge,firework}=painter(x,size);
 const gold=glowSprite('#f4b13d'),red=glowSprite('#ff3d2e'),sword=swordSprite('#fff7dc','#f4d37d','#ff5436');
 const stars=list(small?50:110,()=>({x:Math.random(),y:Math.random()*.75,r:rand(.6,1.7),d:rand(0,TAU)}));
 const embers=list(small?50:110,()=>({x:Math.random(),at:rand(4.5,13),r:rand(2,6),w:rand(-80,80),life:rand(2.2,3.6)}));
 const blade=(px,py,angle,h,alpha=1)=>{if(alpha<=0)return;x.save();x.globalAlpha=Math.min(1,alpha);x.translate(px,py);x.rotate(angle);x.drawImage(sword,-h/8,-h/2,h/4,h);x.restore();};
 function palace(t){
  const {W,H}=size,up=easeOut(span(t,BOOM,BOOM+2.2)),base=H*1.02+H*.3*(1-up),u=Math.min(W,H*1.3);
  ridge([.5,.9,.62,.4,.34,.4,.66,.95,.55],'#2b0712',1.02,.3,H*.25*(1-up));
  x.fillStyle='#120308';x.strokeStyle='#f4d37d';x.lineWidth=1.5;
  [[.46,.05],[.34,.11],[.22,.17]].forEach(([w,h])=>{const half=u*w/2,y=base-H*h-H*.02;
   x.beginPath();x.moveTo(W/2-half*1.22,y-10);x.quadraticCurveTo(W/2-half*.8,y+4,W/2-half*.55,y-H*.035);x.lineTo(W/2+half*.55,y-H*.035);x.quadraticCurveTo(W/2+half*.8,y+4,W/2+half*1.22,y-10);
   x.quadraticCurveTo(W/2+half*.9,y+14,W/2+half*.7,y+12);x.lineTo(W/2-half*.7,y+12);x.quadraticCurveTo(W/2-half*.9,y+14,W/2-half*1.22,y-10);x.fill();x.globalAlpha=.65;x.stroke();x.globalAlpha=1;
   x.fillRect(W/2-half*.6,y+12,half*1.2,H*.06);for(let i=-2;i<=2;i++)dot(gold,W/2+i*half*.22,y+H*.028,22,up*(.6+.3*Math.sin(t*5+i)));});
 }
 /* mười thanh kiếm: mỗi tiếng trống cắm thêm một thanh vào kiếm trận */
 function formation(t,cx,cy,R){
  const burst=span(t,BOOM,BOOM+.75);if(burst===1)return;
  const gather=span(t,3.78,BOOM),turn=t*.18+Math.pow(t/BOOM,5)*2.4;
  ring(cx,cy,R*(1-.55*gather)+burst*R*4,'#f4d37d',1.5,span(t,.04,.5)*(1-burst));
  ring(cx,cy,(R*.72)*(1-.55*gather)+burst*R*3,'#ff5436',3,span(t,.7,1.4)*(1-burst));
  DRUMS.forEach((at,i)=>{const p=easeOut(span(t,at-.14,at));if(!p)return;
   const a=i*TAU/DRUMS.length+turn,d=(R+(1-p)*R*1.6)*(1-.6*gather*gather)+easeOut(burst)*Math.max(size.W,size.H),px=cx+Math.sin(a)*d,py=cy-Math.cos(a)*d;
   blade(px,py,a,Math.min(150,R*.72),p*(1-burst*burst));
   const hit=span(t,at,at+.5);if(hit&&hit<1){dot(red,px,py,150*(1-hit)+30,1-hit);ring(cx,cy,R*.3+R*1.5*easeOut(hit),'#fff7dc',3*(1-hit),.7*(1-hit));}});
  const core=span(t,.04,BOOM);
  dot(red,cx,cy,90+R*2.2*core*core,core*(1-burst));dot(gold,cx,cy,50+R*core,core*(1-burst));
 }
 /* đường bay của rồng theo thời gian: lao lên từ đáy, lượn quanh tên, rồi vút lên trời lúc cao trào */
 function path(t){
  const {W,H}=size,cx=W/2,cy=H/2,rx=Math.min(W*.42,560),ry=Math.min(H*.3,300);
  const a=Math.PI/2+(t-BOOM)*1.45,enter=easeOut(span(t,BOOM,BOOM+1.2)),leave=easeInOut(span(t,PEAK-.5,PEAK+1.6));
  let px=cx+Math.cos(a)*rx,py=cy+Math.sin(a)*ry+Math.sin(t*5)*14;
  py=lerp(H*1.35,py,enter);
  return [lerp(px,cx+Math.sin(t*4)*W*.12*(1-leave),leave),lerp(py,-H*.5,leave)];
 }
 function dragon(t){
  if(t<BOOM||t>PEAK+3)return;
  const unit=Math.max(.6,Math.min(1.25,Math.min(size.W,size.H)/640)),N=small?46:64;
  for(let i=N;i>=1;i--){
   const [px,py]=path(t-i*.024),[qx,qy]=path(t-i*.024+.02),a=Math.atan2(qy-py,qx-px),r=unit*(4+19*Math.pow(1-i/N,.7));
   x.save();x.translate(px,py);x.rotate(a);
   if(i%3===0){x.fillStyle='#ff5436';x.beginPath();x.moveTo(-r*.6,-r*.7);x.lineTo(-r*1.3,-r*1.9);x.lineTo(r*.6,-r*.8);x.fill();}
   if(i===12||i===34){x.strokeStyle='#f4d37d';x.lineWidth=5*unit;x.lineCap='round';x.beginPath();x.moveTo(0,r*.5);x.lineTo(-r*.6,r*1.7);x.lineTo(r*.5,r*2.1);x.moveTo(-r*.6,r*1.7);x.lineTo(r*.2,r*2.4);x.stroke();}
   const g=x.createLinearGradient(0,-r,0,r);g.addColorStop(0,'#fff0b8');g.addColorStop(.5,'#e8a32b');g.addColorStop(1,'#8c3a0c');
   x.fillStyle=g;x.beginPath();x.arc(0,0,r,0,TAU);x.fill();x.strokeStyle='#7a2b08';x.lineWidth=1.2;x.beginPath();x.arc(-r*.2,0,r*.72,-1.2,1.2);x.stroke();x.restore();
  }
  const [hx,hy]=path(t),[nx,ny]=path(t+.03),a=Math.atan2(ny-hy,nx-hx),k=unit*1.5;
  dot(gold,hx,hy,150*unit,.55);
  x.save();x.translate(hx,hy);x.rotate(a);x.scale(k,Math.cos(a)<0?-k:k);x.lineCap='round';
  x.strokeStyle='#ffe9a8';x.lineWidth=2;[[-1,1],[1,1.4]].forEach(([s,f])=>{x.beginPath();x.moveTo(22,s*6);x.bezierCurveTo(30,s*34*f,-10,s*22+Math.sin(t*9+s)*9,-46,s*30*f);x.stroke();});
  x.fillStyle='#e8a32b';x.strokeStyle='#7a2b08';x.lineWidth=1.2;
  x.beginPath();x.moveTo(-14,-14);x.quadraticCurveTo(6,-22,16,-9);x.lineTo(34,-7);x.quadraticCurveTo(40,-2,32,1);x.lineTo(6,3);x.lineTo(28,11);x.quadraticCurveTo(10,21,-12,13);x.closePath();x.fill();x.stroke();
  x.strokeStyle='#fff3d0';x.lineWidth=3.5;x.beginPath();x.moveTo(-4,-15);x.quadraticCurveTo(-18,-34,-38,-31);x.moveTo(-18,-28);x.lineTo(-22,-42);x.stroke();
  x.fillStyle='#fff';x.beginPath();x.arc(8,-10,4,0,TAU);x.fill();x.fillStyle='#c8161d';x.beginPath();x.arc(9,-10,2.2,0,TAU);x.fill();
  x.restore();
 }
 return function draw(t){
  const {W,H}=size,cx=W/2,cy=H/2,R=Math.min(W*.36,H*.27,230),after=span(t,BOOM,BOOM+.3);
  sky(after?['#1a0512','#7a121a','#2a060c']:['#05020a','#1c0712','#05020a']);
  x.fillStyle='#fff7dc';stars.forEach(s=>{x.globalAlpha=(.3+.4*Math.sin(t*3+s.d))*span(t,0,1);x.beginPath();x.arc(s.x*W,s.y*H,s.r,0,TAU);x.fill();});x.globalAlpha=1;
  if(t>=BOOM){
   const swell=easeInOut(span(t,7.6,PEAK))*(1-span(t,10,13));
   x.save();x.translate(cx,cy);x.rotate(t*.09);x.fillStyle='#f4d37d';x.globalAlpha=(.07+.13*swell)*after;const far=Math.hypot(W,H);
   for(let i=0;i<18;i++){const a=i*TAU/18;x.beginPath();x.moveTo(0,0);x.arc(0,0,far,a,a+.09);x.fill();}x.restore();x.globalAlpha=1;
   dot(red,cx,cy,Math.min(W,H)*(1.2+.5*swell),.75*after);
   [R*1.25,R*1.55].forEach((r,i)=>{x.save();x.setLineDash(i?[2,12]:[40,14]);x.lineDashOffset=t*(i?-30:44);ring(cx,cy,r*backOut(span(t,BOOM,BOOM+1)),'#f4d37d',i?3:1.5,.55);x.restore();});
   palace(t);
  }
  formation(t,cx,cy,R);
  [0,.35,.75].forEach((d,i)=>{const p=span(t,BOOM+d,BOOM+d+1.3);if(p&&p<1)ring(cx,cy,40+Math.max(W,H)*.75*easeOut(p),i===1?'#ff5436':'#fff7dc',9*(1-p)+1,1-p,.5);});
  dragon(t);
  [[0,.2,.22],[.12,.82,.18],[.45,.12,.62],[.6,.9,.6],[.95,.3,.82],[1.2,.72,.8],[1.7,.5,.1]].forEach(([d,px,py],i)=>firework(t,PEAK+d,W*px,H*py,Math.min(W*.3,190),i%2?[red,gold]:[gold],small?22:36));
  embers.forEach(m=>{const p=span(t,m.at,m.at+m.life);if(p&&p<1)dot(gold,m.x*W+m.w*p,H+10-H*1.05*p,m.r*5,Math.sin(p*Math.PI));});
 };
}

/* ── THÍ SINH: bình minh, mỗi tiếng trống sáng một bậc đá, sơn môn mở, thiên đăng bay ── */
function guestScene(x,size,small){
 const {dot,sky,ring,ridge,firework}=painter(x,size);
 const jade=glowSprite('#27c8b2'),warm=glowSprite('#ffb24d'),pink=glowSprite('#ff8fb1'),white=glowSprite('#8ef2df');
 const petals=list(small?40:90,()=>({x:Math.random(),at:rand(BOOM,10),life:rand(2.5,4.5),r:rand(4,9),w:rand(.06,.22),d:rand(0,TAU)}));
 const lamps=list(small?12:24,()=>({x:rand(.04,.96),at:rand(PEAK-1.2,PEAK+1),life:rand(3.5,5),s:rand(.6,1.3),d:rand(0,TAU)}));
 const cranes=list(7,i=>({side:i%2?1:-1,at:BOOM+.15+i*.22,y:rand(.1,.4),s:rand(.7,1.2)}));
 const mist=list(9,()=>({x:Math.random(),y:rand(.55,.85),s:rand(.3,.6),v:rand(-.012,.012)}));
 function crane(px,py,s,dir,flap){
  x.save();x.translate(px,py);x.scale(dir*s,s);x.fillStyle='#f6fffd';
  const lift=Math.sin(flap)*18;
  x.beginPath();x.moveTo(-4,0);x.quadraticCurveTo(-18,-lift-8,-40,-lift);x.quadraticCurveTo(-18,-lift+4,4,4);x.fill();
  x.beginPath();x.moveTo(-18,3);x.quadraticCurveTo(0,-5,16,0);x.lineTo(30,-5);x.lineTo(20,4);x.quadraticCurveTo(0,10,-18,3);x.fill();
  x.fillStyle='#e24b4b';x.fillRect(27,-6,4,3);x.restore();
 }
 /* cổng tam quan: hai cánh sáng mở ra đúng lúc tiếng nổ */
 function gate(t,cx,top,w,h){
  const open=easeInOut(span(t,BOOM,BOOM+1.3)),lit=span(t,1.4,BOOM);
  dot(warm,cx,top+h*.62,w*(.5+2.4*open),.35*lit+.55*open);
  x.fillStyle='#fff3cf';x.globalAlpha=open;x.fillRect(cx-w*.18,top+h*.34,w*.36,h*.66);x.globalAlpha=1;
  const leaf=w*.18*(1-open);x.fillStyle='#0c3b40';x.fillRect(cx-w*.18,top+h*.34,leaf,h*.66);x.fillRect(cx+w*.18-leaf,top+h*.34,leaf,h*.66);
  x.fillStyle='#04181d';[-.44,-.21,.18,.41].forEach(k=>x.fillRect(cx+w*k,top+h*.3,w*.035,h*.7));
  const roof=(mx,y,half)=>{x.beginPath();x.moveTo(mx-half*1.25,y-12);x.quadraticCurveTo(mx-half*.7,y+4,mx-half*.5,y-h*.11);x.lineTo(mx+half*.5,y-h*.11);x.quadraticCurveTo(mx+half*.7,y+4,mx+half*1.25,y-12);
   x.quadraticCurveTo(mx+half,y+14,mx+half*.75,y+12);x.lineTo(mx-half*.75,y+12);x.quadraticCurveTo(mx-half,y+14,mx-half*1.25,y-12);x.fillStyle='#04181d';x.fill();x.strokeStyle='#8ef2df';x.lineWidth=1.5;x.globalAlpha=.3+.6*lit;x.stroke();x.globalAlpha=1;};
  roof(cx-w*.33,top+h*.36,w*.14);roof(cx+w*.33,top+h*.36,w*.14);roof(cx,top+h*.2,w*.27);
  x.fillStyle='#04181d';x.fillRect(cx-w*.2,top+h*.22,w*.4,h*.12);
 }
 function stairs(t,cx,from,to,width){
  DRUMS.forEach((at,i)=>{
   const k=i/DRUMS.length,y=lerp(from,to,k),half=lerp(width,width*.24,k)/2,step=(from-to)/DRUMS.length,on=span(t,at,at+.12);
   x.fillStyle='#0a2b31';x.fillRect(cx-half,y-step*.72,half*2,step*.66);
   x.fillStyle='#8ef2df';x.globalAlpha=.16+.84*on;x.fillRect(cx-half,y-step*.72,half*2,2.5);x.globalAlpha=1;
   if(!on)return;const hit=span(t,at,at+.6);
   [-1,1].forEach(s=>{dot(warm,cx+s*(half+14),y-step*.5,lerp(46,20,k)+50*(1-hit),1);});
   if(hit<1)ring(cx,y-step*.4,half+size.W*.3*easeOut(hit),'#d9fff7',3*(1-hit),1-hit,.12);
  });
 }
 return function draw(t){
  const {W,H}=size,cx=W/2,day=easeOut(span(t,BOOM,BOOM+2.5));
  sky(['#03101a','#0c3a48','#1d6b6a','#07222a']);
  x.globalAlpha=day;sky(['#123a5c','#2f8f93','#ffc489','#0b3238']);x.globalAlpha=1;
  dot(warm,cx,H*(.62-.3*day),Math.min(W,H)*1.1,day);
  ridge([.35,.8,.5,.9,.4,.3,.6,1,.55,.75,.4],'#1b5a60',.78,.34,(1-day)*20);
  ridge([.7,1,.55,.6,.25,.2,.45,.7,.9,.6,.8],'#10434b',.86,.3);
  ridge([.9,.7,.5,.3,.12,.1,.2,.45,.65,.85,1],'#082a31',1.02,.3);
  const gw=Math.min(W*.86,H*.62,520),gh=gw*.62,floor=H*.74,push=1+.05*span(t,0,BOOM)+.04*span(t,BOOM,11.8);
  x.save();x.translate(cx,floor);x.scale(push,push);x.translate(-cx,-floor);
  gate(t,cx,floor-gh,gw,gh);stairs(t,cx,H*.95,floor,Math.min(W*.8,560));
  x.restore();
  mist.forEach(m=>{const px=((m.x+m.v*t*4)%1+1)%1;x.save();x.translate(px*W,m.y*H);x.scale(1,.18);dot(white,0,0,W*m.s,.2*(1-.5*day));x.restore();});
  [0,.3].forEach(d=>{const p=span(t,BOOM+d,BOOM+d+1.2);if(p&&p<1)ring(cx,floor-gh*.3,30+Math.max(W,H)*.8*easeOut(p),'#f0fffc',7*(1-p)+1,1-p);});
  cranes.forEach(c=>{const p=span(t,c.at,c.at+3.2);if(!p||p===1)return;
   crane(cx+c.side*W*.65*p,lerp(floor-gh*.5,H*c.y,easeOut(p))+Math.sin(p*9)*10,c.s*(.5+p*.7),c.side,t*9+c.at*7);});
  lamps.forEach(l=>{const p=span(t,l.at,l.at+l.life);if(!p||p===1)return;
   const px=l.x*W+Math.sin(t+l.d)*14,py=H*1.08-H*1.2*p,s=18*l.s,a=Math.min(1,p*6,(1-p)*4);
   dot(warm,px,py,s*5,a*.8);x.globalAlpha=a;x.fillStyle='#ffcf6e';x.beginPath();x.moveTo(px-s*.6,py-s*.7);x.quadraticCurveTo(px,py-s*1.1,px+s*.6,py-s*.7);x.lineTo(px+s*.42,py+s*.6);x.lineTo(px-s*.42,py+s*.6);x.fill();x.fillStyle='#fff3c4';x.fillRect(px-s*.3,py+s*.3,s*.6,s*.3);x.globalAlpha=1;});
  [[0,.18,.2],[.25,.82,.24],[.7,.32,.12],[1,.7,.14]].forEach(([d,px,py],i)=>firework(t,PEAK+d,W*px,H*py,Math.min(W*.22,130),i%2?[pink]:[white,warm],small?16:26));
  x.fillStyle='#ffb7cc';petals.forEach(m=>{const p=span(t,m.at,m.at+m.life);if(!p||p===1)return;
   x.save();x.translate((m.x+m.w*p)*W+Math.sin(t*2+m.d)*18,-20+(H+40)*p);x.rotate(t*2+m.d);x.scale(1,.55+.4*Math.sin(t*3+m.d));x.globalAlpha=.9;x.beginPath();x.ellipse(0,0,m.r,m.r*.62,0,0,TAU);x.fill();x.restore();});
 };
}

function cinemaLogin(name,admin,audio){
 let n=0;
 const length=admin?ADMIN_LENGTH:GUEST_LENGTH;
 const letters=name.normalize('NFC').split(' ').map(word=>'<span class="cm-word">'+Array.from(word).map(c=>(n++,'<b class="cm-char">'+esc(c)+'</b>')).join('')+'</span>').join(' ');
 const el=mount('cine-cinema '+(admin?'admin':'guest'),
  '<canvas class="cm-canvas" aria-hidden="true"></canvas><div class="cm-vignette"></div><p class="cm-phase"></p>'+
  '<div class="cm-title"><i class="cm-title-bg"></i><small class="cm-kicker">'+(admin?'Tông chủ giá lâm':'Môn đồ · Nhập tịch')+'</small><strong class="cm-name">'+letters+'</strong><em class="cm-sub">'+(admin?'Vạn kiếm triều tông, Vân Quy Sơn cung nghênh':'Sơn môn đã mở, chúc bạn thi tốt')+'</em><u class="cm-seal">'+(admin?'TÔNG CHỦ':'NHẬP MÔN')+'</u></div>'+
  '<i class="cm-bar top"></i><i class="cm-bar bottom"></i><i class="cm-load"></i><span class="cm-skip">Chạm để bỏ qua</span>',length);
 el.setAttribute('role','status');el.setAttribute('aria-label',(admin?'Chào mừng tông chủ ':'Chào mừng ')+name);
 el.onclick=()=>exitOverlay(el);
 const $=s=>el.querySelector(s),canvas=$('.cm-canvas'),x=canvas.getContext('2d');
 const phase=$('.cm-phase'),title=$('.cm-title'),kicker=$('.cm-kicker'),sub=$('.cm-sub'),seal=$('.cm-seal'),load=$('.cm-load'),chars=[...el.querySelectorAll('.cm-char')];
 const small=innerWidth<761,size={W:0,H:0};
 const draw=(admin?adminScene:guestScene)(x,size,small);
 const resize=()=>{
  size.W=el.clientWidth;size.H=el.clientHeight;
  const ratio=Math.min(devicePixelRatio||1,1.5);canvas.width=size.W*ratio;canvas.height=size.H*ratio;x.setTransform(ratio,0,0,ratio,0,0);
 };
 resize();addEventListener('resize',resize);
 /* chữ: cùng đồng hồ với hình */
 const show=(node,p,transform)=>{node.style.opacity=p;if(transform!==undefined)node.style.transform=transform;};
 function words(t){
  const first=t<2.4,a=first?.15:2.5,b=first?2.35:BOOM-.05,p=span(t,a,b);
  const text=first?(admin?'Trống điện vang rền':'Từng bước lên sơn môn'):(admin?'Vạn kiếm quy tông':'Sơn môn khai mở');
  if(phase.textContent!==text)phase.textContent=text;
  show(phase,p&&p<1?clamp(Math.min(p,1-p)*4):0,'scale('+(.94+.1*p)+')');
  const beat=t>=PEAK?.06*(1-easeOut(span(t,PEAK,PEAK+.6))):0;
  show(title,t>=BOOM?1:0,'translateY(-50%) scale('+(.96+.07*span(t,BOOM,length/1000)+beat)+')');
  show(kicker,easeOut(span(t,BOOM+.1,BOOM+.7)));
  chars.forEach((c,i)=>{const at=BOOM+.35+i*Math.min(.08,1.2/chars.length),q=easeOut(span(t,at,at+.6));
   show(c,q,q<1?'translateY('+(34*(1-q))+'px) scale('+(1+(1-q))+')':'none');});
  const s2=easeOut(span(t,6.3,7.1));show(sub,s2,'translateY('+14*(1-s2)+'px)');
  const s=span(t,PEAK-.2,PEAK+.15);show(seal,s,'rotate(-4deg) scale('+(2.4-1.4*backOut(s))+')');
 }
 const start=performance.now();let offset=0,hiddenAt=0;
 /* chuyển tab: hình và tiếng cùng dừng, quay lại thì chạy tiếp đúng chỗ */
 function away(){
  if(document.hidden){if(!hiddenAt){hiddenAt=performance.now();if(soundLive)audio?.pause();}}
  else if(hiddenAt){offset-=(performance.now()-hiddenAt)/1000;hiddenAt=0;if(soundLive&&audio&&!audio.ended)audio.play().catch(()=>{});}
 }
 document.addEventListener('visibilitychange',away);away();
 function frame(now){
  if(!el.isConnected){removeEventListener('resize',resize);document.removeEventListener('visibilitychange',away);return;}
  if(hiddenAt){requestAnimationFrame(frame);return;}
  let t=Math.max(0,(now-start)/1000+offset);
  /* máy giật hoặc tiếng phát trễ thì kéo hình theo tiếng */
  if(audio&&!audio.paused&&!audio.ended&&Math.abs(audio.currentTime-t)>.12){offset+=audio.currentTime-t;t=audio.currentTime;}
  const {W,H}=size,cx=W/2,cy=H/2;
  const since=t-BOOM,drum=DRUMS.find(d=>t>=d&&t<d+.18);
  const shake=since>0&&since<.9?(admin?18:8)*Math.pow(1-since/.9,2):admin&&drum?5*(1-(t-drum)/.18):0;
  x.clearRect(0,0,W,H);x.save();
  x.translate(shake*Math.sin(t*70),shake*Math.cos(t*55));
  draw(t);
  x.restore();
  const flash=t<BOOM?span(t,BOOM-.07,BOOM):1-span(t,BOOM,BOOM+.6);
  if(flash>0){x.globalAlpha=flash*(admin?.95:.8);x.fillStyle=admin?'#fff7dc':'#f0fffc';x.fillRect(0,0,W,H);x.globalAlpha=1;}
  words(t);
  load.style.width=span(t,0,length/1000)*100+'%';
  if(t>=(length-CINEMA_EXIT_MS)/1000)exitOverlay(el);
  requestAnimationFrame(frame);
 }
 requestAnimationFrame(frame);
}
window.ysgLoginCelebrate=(name,admin)=>{
 if(!allowed())return;
 const a=loginAudio(),level=window.soundLevel?window.soundLevel('sfx'):50;
 soundLive=true;a.muted=level===0;a.volume=Math.min(1,level/50*.7);
 try{a.currentTime=0;}catch(e){}
 window.hushMusic?.(true,350);
 /* hình chỉ bắt đầu khi tiếng đã phát, để hai bên khớp nhau; chờ tối đa 0.7s */
 let begun=false;
 const begin=()=>{if(!begun){begun=true;cinemaLogin(name,admin,a);}};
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
