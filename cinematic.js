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
 if(!loginSound){loginSound=new Audio('dang-nhap.mp3?v=20261230-ceremony');loginSound.preload='auto';}
 return loginSound;
}
/* iPhone chỉ cho phát tiếng ngay trong cú bấm: phát câm một nhịp để mở khóa */
function unlockLoginSound(){
 const a=loginAudio();soundLive=false;a.muted=true;
 a.play().then(()=>{if(!soundLive){a.pause();a.currentTime=0;}}).catch(()=>{});
}
function endLoginSound(){
 soundLive=false;if(loginSound){loginSound.pause();loginSound.playbackRate=1;loginSound.currentTime=0;}window.hushMusic?.(false);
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
  if(t<1)requestAnimationFrame(step);else{a.pause();a.playbackRate=1;window.hushMusic?.(false);}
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
/* Đăng nhập: dựng theo bản nhạc 16.039s. Admin chạy trọn nhạc; thí sinh tăng tốc đồng bộ.
   3.72s kiếm giáng, các đợt chấn động tiếp theo bám những cao trào 4.5 / 5.9 / 8.8s.
   Admin khai danh ở 8.8s; thí sinh khai danh sớm hơn ở 5.9s; cuối cảnh thu ấn và mờ vào web. */
const LOGIN_LENGTH=16039,HIT=3.72,TAU=Math.PI*2;
const clamp=v=>v<0?0:v>1?1:v;
const span=(t,a,b)=>clamp((t-a)/(b-a));
const easeOut=p=>1-Math.pow(1-p,3);
const easeInOut=p=>p<.5?4*p*p*p:1-Math.pow(-2*p+2,3)/2;
const backOut=p=>1+2.7*Math.pow(p-1,3)+1.7*Math.pow(p-1,2);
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
function cinemaLogin(name,admin,speed=1){
 let n=0;
 const letters=name.normalize('NFC').split(' ').map(word=>'<span class="cm-word">'+Array.from(word).map(c=>(n++,'<b class="cm-char">'+esc(c)+'</b>')).join('')+'</span>').join(' ');
 const duration=LOGIN_LENGTH/speed;
 const el=mount('cine-cinema '+(admin?'admin':'guest'),
  '<canvas class="cm-canvas" aria-hidden="true"></canvas><div class="cm-vignette"></div><div class="cm-frame" aria-hidden="true"></div><p class="cm-phase"></p>'+
  '<div class="cm-title"><i class="cm-title-bg"></i><small class="cm-kicker">'+(admin?'Tông chủ · Đại lễ khai môn':'Môn đồ · Ngọc ấn nhập tịch')+'</small><strong class="cm-name">'+letters+'</strong><em class="cm-sub">'+(admin?'Vân Quy Sơn nghênh đón tông chủ':'Sơn môn mở lối, mời nhập môn')+'</em><u class="cm-seal">'+(admin?'ĐẠI ẤN · TÔNG CHỦ':'NGỌC ẤN · NHẬP MÔN')+'</u></div>'+
  '<i class="cm-bar top"></i><i class="cm-bar bottom"></i><i class="cm-load"></i><span class="cm-skip">Chạm để bỏ qua</span>',duration);
 el.setAttribute('role','status');el.setAttribute('aria-label',(admin?'Chào mừng tông chủ ':'Chào mừng ')+name);
 el.onclick=()=>exitOverlay(el);
 const $=s=>el.querySelector(s),canvas=$('.cm-canvas'),x=canvas.getContext('2d');
 const phase=$('.cm-phase'),title=$('.cm-title'),kicker=$('.cm-kicker'),sub=$('.cm-sub'),seal=$('.cm-seal'),load=$('.cm-load'),chars=[...el.querySelectorAll('.cm-char')];
 const C=admin?{gold:'#f4d37d',light:'#fff7dc',glow:'#ff5436',sky:['#14071c','#6d1418','#0d040c'],hill:['#4a1020','#2a0a18','#120510'],moon:'#ffb08a'}
  :{gold:'#8ef2df',light:'#f0fffc',glow:'#27c8b2',sky:['#020c14','#0f4a55','#02090d'],hill:['#0d3540','#08222c','#03111a'],moon:'#d6fff4'};
 const glow=glowSprite(C.glow),gold=glowSprite(C.gold),sword=swordSprite(C.light,C.gold,C.glow);
 const small=innerWidth<761,list=(count,f)=>Array.from({length:count},(_,i)=>f(i,count));
 const rand=(a,b)=>a+Math.random()*(b-a);
 const stars=list(small?40:90,()=>({x:Math.random(),y:Math.random()*.7,r:rand(.6,1.8),d:rand(0,TAU)}));
 const streaks=list(small?44:90,(i,c)=>({a:rand(0,TAU),at:(HIT-.9)*Math.sqrt(i/c),len:rand(30,110)}));
 const flyers=list(admin?26:7,i=>({y:rand(.08,.8),at:3.75+i*(admin?.28:.22),s:rand(.6,admin?1.5:1.15),back:i%2}));
 const works=[[.22,.24,3.75],[.78,.2,4.2],[.14,.62,4.8],[.85,.58,5.4],[.5,.13,6.1],[.3,.78,6.8],[.72,.76,7.4],[.1,.4,9.2],[.9,.38,10.1],[.5,.82,11.1],[.25,.15,12.2],[.76,.16,13.1]].slice(0,admin?12:6);
 const embers=list(small?(admin?54:24):(admin?150:38),()=>({x:Math.random(),at:rand(3.7,admin?14.2:9.5),r:rand(2,admin?7:4),w:rand(-60,60),life:rand(2,3)}));
 let W=0,H=0,R=0,door=null;
 /* một cánh cửa: vẽ cánh trái, cánh phải là bản lật gương nên hai nửa khớp đúng tâm */
 const resize=()=>{
  W=el.clientWidth;H=el.clientHeight;R=Math.min(W*.36,H*.27,230);
  const ratio=Math.min(devicePixelRatio||1,1.5);canvas.width=W*ratio;canvas.height=H*ratio;x.setTransform(ratio,0,0,ratio,0,0);
  door=sprite(Math.ceil(W/2),H,(d,w,h)=>{
   const g=d.createLinearGradient(0,0,w,h);g.addColorStop(0,C.hill[0]);g.addColorStop(1,C.hill[2]);d.fillStyle=g;d.fillRect(0,0,w,h);
   d.fillStyle='#0005';for(let px=w-46;px>0;px-=48)d.fillRect(px,0,3,h);
   d.strokeStyle=C.gold;d.globalAlpha=.55;d.strokeRect(w*.12,h*.09,w*.74,h*.82);
   d.fillStyle=C.gold;for(let px=w*.12+22;px<w*.82;px+=38)for(let py=h*.09+30;py<h*.9;py+=72){d.beginPath();d.arc(px,py,3,0,TAU);d.fill();}
   d.globalAlpha=1;d.fillRect(w-3,0,3,h);
   d.shadowColor=C.glow;d.shadowBlur=22;d.strokeStyle=C.gold;d.lineWidth=3;[46,38].forEach(r=>{d.beginPath();d.arc(w,h/2,r,Math.PI/2,Math.PI*1.5);d.stroke();});
  });
 };
 resize();addEventListener('resize',resize);
 const dot=(img,px,py,size,alpha=1)=>{if(alpha<=0)return;x.globalAlpha=Math.min(1,alpha);x.drawImage(img,px-size/2,py-size/2,size,size);x.globalAlpha=1;};
 const blade=(px,py,angle,height,alpha=1)=>{if(alpha<=0)return;x.save();x.globalAlpha=Math.min(1,alpha);x.translate(px,py);x.rotate(angle);x.drawImage(sword,-height/8,-height/2,height/4,height);x.restore();};
 const ridge=(points,color,top,rise)=>{
  x.beginPath();x.moveTo(-20,H);points.forEach((p,i)=>x.lineTo(-20+(W+40)*i/(points.length-1),H-H*top*p+H*.35*(1-rise)));x.lineTo(W+20,H);x.closePath();
  x.fillStyle=color;x.fill();x.strokeStyle=C.gold;x.globalAlpha=.35;x.stroke();x.globalAlpha=1;
 };
 function scenery(t){
  const g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,C.sky[0]);g.addColorStop(.68,C.sky[1]);g.addColorStop(1,C.sky[2]);x.fillStyle=g;x.fillRect(-20,-20,W+40,H+40);
  x.fillStyle=C.light;stars.forEach(s=>{x.globalAlpha=.35+.45*Math.sin(t*3+s.d);x.beginPath();x.arc(s.x*W,s.y*H,s.r,0,TAU);x.fill();});x.globalAlpha=1;
  const up=easeOut(span(t,HIT,HIT+(admin?5.2:3.2))),my=H*(.3+.2*(1-up)),mr=Math.min(W*(admin?.34:.3),H*(admin?.28:.24),admin?210:170);
  dot(glow,W/2,my,mr*4.4,up*.9);
  const m=x.createRadialGradient(W/2-mr*.25,my-mr*.3,0,W/2,my,mr);m.addColorStop(0,'#fff');m.addColorStop(.55,C.moon);m.addColorStop(1,C.glow);
  x.globalAlpha=up;x.fillStyle=m;x.beginPath();x.arc(W/2,my,mr,0,TAU);x.fill();x.globalAlpha=1;
  const rise=d=>easeOut(span(t,HIT+d,HIT+d+2.6));
  ridge([.55,.85,.7,1,.6,.8,.65,.92,.6],C.hill[0],.46,rise(0));
  ridge([.6,.95,.65,.88,.55,.78,.7,1,.6],C.hill[1],.34,rise(.1));
  ridge([.7,.95,.62,.9,.58,.92,.66,.86,.7],C.hill[2],.23,rise(.2));
 }
 function gathering(t,cx,cy){
  if(t>=HIT)return;
  streaks.forEach(s=>{const p=span(t,s.at,s.at+.9);if(!p||p===1)return;
   const d=(1-p*p)*Math.max(W,H)*.6+24,c=Math.cos(s.a),k=Math.sin(s.a);
   x.strokeStyle=C.gold;x.globalAlpha=Math.sin(p*Math.PI);x.lineWidth=2;x.beginPath();x.moveTo(cx+c*d,cy+k*d);x.lineTo(cx+c*(d+s.len*(1-p*.6)),cy+k*(d+s.len*(1-p*.6)));x.stroke();});
  x.globalAlpha=1;
  const count=admin?20:8,shrink=span(t,HIT-1,HIT),radius=R*(1-.95*shrink*shrink),turn=t*.5+Math.pow(t/HIT,4)*6;
  for(let i=0;i<count;i++){const a=i*TAU/count+turn;blade(cx+Math.sin(a)*radius,cy-Math.cos(a)*radius,a,Math.min(130,R*.62)*(1-.6*shrink),span(t,.15,.9)*(1-span(t,HIT-.12,HIT)));}
  const core=span(t,.2,HIT-.1);
  dot(glow,cx,cy,70+260*core*core,core);dot(gold,cx,cy,40+120*core,core);
 }
 function gate(t){
  const open=easeInOut(span(t,HIT+.06,HIT+1.55));
  if(open===1)return;
  const half=W/2,shift=(half+60)*open;
  x.drawImage(door,-shift,0,half,H);
  x.save();x.translate(W+shift,0);x.scale(-1,1);x.drawImage(door,0,0,half,H);x.restore();
  const seam=span(t,1.2,HIT);
  if(t<HIT+.3){x.globalAlpha=seam*(1-span(t,HIT,HIT+.3));x.fillStyle='#fff';x.fillRect(half-1-2*seam,0,2+4*seam,H);x.globalAlpha=1;}
 }
 function strike(t,cx,cy){
  const fall=span(t,HIT-.46,HIT),gone=span(t,HIT+.35,HIT+1.1),size=Math.min(H*.66,460);
  if(fall&&gone<1)blade(cx,cy-size*.12-(1-fall*fall*fall)*H,0,size*(1+gone*.8),1-gone);
  [0,.24,.6].forEach((delay,i)=>{const p=span(t,HIT+delay,HIT+delay+1.2);if(!p||p===1)return;
   x.strokeStyle=i===1?C.gold:C.light;x.lineWidth=4*(1-p)+1;x.globalAlpha=1-p;x.beginPath();x.ellipse(cx,cy,40+W*.7*easeOut(p),(40+W*.7*easeOut(p))*.34,0,0,TAU);x.stroke();});
  x.globalAlpha=1;
 }
 function impactRings(t){
  const beats=admin?[4.5,5.9,8.8,11.6,13.2]:[4.5,5.9,8.8];
  beats.forEach((at,i)=>{
   const p=span(t,at,at+(admin?.95:.72));
   if(p<=0||p>=1)return;
   x.save();x.translate(W/2,H*.52);x.scale(1, .38);
   x.globalAlpha=(1-p)*(admin?.85:.55);x.strokeStyle=i%2?C.light:C.gold;
   x.lineWidth=admin?4-2*p:2.5-1.2*p;x.shadowColor=C.glow;x.shadowBlur=admin?28:16;
   x.beginPath();x.arc(0,0,24+Math.max(W,H)*.72*easeOut(p),0,TAU);x.stroke();
   x.restore();x.globalAlpha=1;
  });
 }
 function festival(t){
  works.forEach(([wx,wy,at],k)=>{const p=span(t,at,at+1.3);if(!p||p===1)return;
   const count=small?14:22,d=Math.min(W*.24,150)*easeOut(p);
   for(let i=0;i<count;i++){const a=i*TAU/count;dot(k%2?glow:gold,W*wx+Math.cos(a)*d,H*wy+Math.sin(a)*d+40*p*p,22*(1-p*.6),1-p*p);}});
  flyers.forEach(f=>{const p=span(t,f.at,f.at+1.1);if(!p||p===1)return;
   const dir=f.back?-1:1,px=f.back?W*(1.2-1.45*p):W*(-.2+1.45*p),py=H*f.y+60-150*p;
   const g=x.createLinearGradient(px-dir*200*f.s,py,px,py);g.addColorStop(0,'transparent');g.addColorStop(1,C.light);x.strokeStyle=g;x.lineWidth=2.5;x.beginPath();x.moveTo(px-dir*200*f.s,py+22*dir*f.s);x.lineTo(px,py);x.stroke();
   blade(px,py,-dir*Math.PI/2-dir*.1,110*f.s,Math.min(1,p*5,(1-p)*5));});
  embers.forEach(m=>{const p=span(t,m.at,m.at+m.life);if(!p||p===1)return;dot(gold,m.x*W+m.w*p,H+10-H*1.05*easeOut(p),m.r*5,Math.sin(p*Math.PI));});
 }
 function lanterns(t){
  const drop=span(t,4.5,5.6);if(!drop)return;
  const size=Math.max(20,Math.min(W*.055,38)),y=H*.19-(1-backOut(drop))*H*.4;
  [[W*.1,'福',1],[W*.9,'春',-1]].forEach(([px,word,side])=>{
   x.save();x.translate(px,-10);x.rotate(side*.05*Math.sin((t-4.5)*2.2));
   x.strokeStyle=C.gold;x.lineWidth=2;x.beginPath();x.moveTo(0,0);x.lineTo(0,y);x.stroke();
   dot(glow,0,y+size,size*5,.8*drop);
   const g=x.createRadialGradient(0,y+size,0,0,y+size,size);g.addColorStop(0,'#ff7a4a');g.addColorStop(.6,'#c8161d');g.addColorStop(1,'#7d0a0f');x.fillStyle=g;x.beginPath();x.ellipse(0,y+size,size,size*1.08,0,0,TAU);x.fill();
   x.fillStyle=C.gold;x.fillRect(-size*.55,y-4,size*1.1,7);x.fillRect(-size*.55,y+size*2-2,size*1.1,7);
   x.fillStyle='#ffe9b0';x.font='700 '+size*.9+'px serif';x.textAlign='center';x.textBaseline='middle';x.fillText(word,0,y+size);x.restore();});
 }
 /* chữ: cùng đồng hồ với hình */
 const show=(node,p,transform)=>{node.style.opacity=p;if(transform!==undefined)node.style.transform=transform;};
 function words(t){
  const first=t<2.15,a=first?.45:2.15,b=first?2.05:3.55,p=span(t,a,b);
  const text=first?(admin?'Chu sa tụ linh':'Ngọc quang hội tụ'):(admin?'Đại trận khai môn':'Sơn môn khai ấn');
  if(phase.textContent!==text)phase.textContent=text;
  show(phase,p&&p<1?clamp(Math.min(p,1-p)*4):0,'scale('+(.94+.1*p)+')');
  const reveal=admin?8.8:5.9;
  show(title,t>=reveal?1:0,'translateY(-50%) scale('+(.97+.08*span(t,reveal,LOGIN_LENGTH/1000))+')');
  show(kicker,easeOut(span(t,reveal+.12,reveal+.82)));
  chars.forEach((c,i)=>{const at=reveal+.35+i*Math.min(.075,1.25/chars.length),q=easeOut(span(t,at,at+.68));
   show(c,q,q<1?'translateY('+(38*(1-q))+'px) scale('+(1+(1-q)*.8)+')':'none');});
  const subP=easeOut(span(t,reveal+1.35,reveal+2.15));
  show(sub,subP,'translateY('+16*(1-subP)+'px)');
  const s=span(t,reveal+2.15,reveal+2.65);
  show(seal,s,'rotate(-4deg) scale('+(2.4-1.4*backOut(s))+')');
 }
 const start=performance.now();
 function frame(now){
  if(!el.isConnected){removeEventListener('resize',resize);return;}
  const t=Math.max(0,(now-start)/1000)*speed,cx=W/2,cy=H/2;
  const beats=admin?[HIT,4.5,5.9,8.8,11.6,13.2]:[HIT,4.5,5.9,8.8];
  let shake=0;
  for(const beat of beats){const dt=t-beat;if(dt>=0&&dt<.72)shake=Math.max(shake,(admin?18:8)*Math.pow(1-dt/.72,2));}
  const zoom=1+.05*span(t,0,HIT)+.08*span(t,HIT+2,LOGIN_LENGTH/1000);
  x.clearRect(0,0,W,H);x.save();
  x.translate(cx+shake*Math.sin(t*70),cy+shake*Math.cos(t*55));x.scale(zoom,zoom);x.translate(-cx,-cy);
  scenery(t);gate(t);gathering(t,cx,cy);strike(t,cx,cy);impactRings(t);festival(t);
  x.restore();
  lanterns(t);
  const flash=t<HIT?span(t,HIT-.05,HIT):1-span(t,HIT,HIT+.55);
  if(flash>0){x.globalAlpha=flash*.95;x.fillStyle=C.light;x.fillRect(0,0,W,H);x.globalAlpha=1;}
  words(t);
  load.style.width=span(t,0,LOGIN_LENGTH/1000)*100+'%';
  requestAnimationFrame(frame);
 }
 requestAnimationFrame(frame);
}
window.ysgLoginCelebrate=(name,admin)=>{
 if(!allowed())return;
 const a=loginAudio(),level=window.soundLevel?window.soundLevel('sfx'):50;
 /* Admin nghe trọn bản nhạc 16s; thí sinh có bản dựng gọn hơn, cùng nhạc nhưng nhịp hình/âm được tăng tốc đồng bộ. */
 const speed=admin?1:1.45;
 soundLive=true;a.muted=level===0;a.volume=Math.min(1,level/50*.7);a.playbackRate=speed;
 try{a.currentTime=0;}catch(e){}
 window.hushMusic?.(true,350);
 let begun=false;
 const begin=()=>{if(!begun){begun=true;cinemaLogin(name,admin,speed);}};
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
