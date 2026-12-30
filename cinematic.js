/* Nghi thức đăng nhập, vào luyện tập, vào thi thật và khai điểm từ 9 trở lên. Nạp sau sfx.js. */
(()=>{
const SHOW_FROM=9;
/* tắt công tắc Hiệu ứng hoặc hệ máy yêu cầu giảm chuyển động thì bỏ qua */
const allowed=()=>document.documentElement.classList.contains('fx')&&!matchMedia('(prefers-reduced-motion:reduce)').matches;
/* mọi cảnh kết thúc theo một kiểu: mờ dần cả lớp phủ, hiệu ứng bên trong vẫn chạy tiếp nên không bị giật */
const EXIT_MS=900,CINEMA_EXIT_MS=2200;
const exitOverlay=el=>{
 if(!el||!el.isConnected||el.classList.contains('cine-exit'))return;
 clearTimeout(el._exitTimer);
 el.classList.add('cine-exit');
 const cinema=el.classList.contains('cine-cinema'),ms=cinema?CINEMA_EXIT_MS:EXIT_MS;
 if(cinema)fadeLoginSound(ms);
 /* thi thật: hai nửa màn tách ra theo vết chém, để lộ đề bên dưới */
 [['.cine-half.top',-100],['.cine-half.bottom',100]].forEach(([part,to])=>el.querySelector(part)?.animate([{transform:'translateY(0)'},{transform:'translateY('+to+'%)'}],{duration:ms,easing:'cubic-bezier(.65,0,.35,1)',fill:'forwards'}));
 el.animate([{opacity:1},{opacity:1,offset:el.querySelector('.cine-half')?.55:0},{opacity:0}],{duration:ms,easing:'ease-in-out',fill:'forwards'}).onfinish=()=>el.remove();
};
const close=(immediate=false,selector='.cine')=>{
 document.querySelectorAll(selector).forEach(el=>{
  if(!immediate){exitOverlay(el);return;}
  clearTimeout(el._exitTimer);
  if(el.classList.contains('cine-cinema'))endLoginSound();
  el.remove();
 });
};

/* âm thanh đăng nhập (dang-nhap.mp3 bản mới 16.039s), kèm ?v=2 tránh trình duyệt nhớ file cũ */
const LOGIN_AUDIO_SRC='dang-nhap.mp3?v=2';
let loginSound=null,soundLive=false;
function loginAudio(){
 if(!loginSound){loginSound=new Audio(LOGIN_AUDIO_SRC);loginSound.preload='auto';}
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
 el._exitTimer=setTimeout(()=>exitOverlay(el),Math.max(500,life-ms));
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
document.addEventListener('visibilitychange',()=>{if(document.hidden)close(true,'.cine-epic,.cine-score');});

/* đăng nhập thành công: 2 kịch bản hoàn toàn riêng cho Admin (Tông chủ) và Thí sinh (Môn đồ) */
/* Đồng bộ chính xác theo file dang-nhap.mp3 mới (16.039s):
   - 0.02s: tiếng chuông khởi đầu
   - 0.98, 1.18, 1.44, 1.79, 2.22, 2.69, 3.27s: 7 nhịp tích lực liên tiếp
   - 3.74s: cú đánh đầu tiên (kiếm giáng / nguyệt trảm)
   - 4.47s: cao trào bùng nổ chính (mở sơn môn)
   - 6.50s: lắng đọng giữ danh xưng rõ nét
   - 8.83s: cao trào thứ hai (đóng ấn lệnh bài / ngọc ấn)
   - 13.00–15.20s: tan cảnh êm ái theo đuôi nhạc */
const LOGIN_LENGTH=15200,TICKS=[0.98,1.18,1.44,1.79,2.22,2.69,3.27],PRE_HIT=3.74,DROP=4.47,SWELL=8.83,TAU=Math.PI*2;
const clamp=v=>v<0?0:v>1?1:v;
const span=(t,a,b)=>clamp((t-a)/(b-a));
const easeOut=p=>1-Math.pow(1-p,3);
const easeInOut=p=>p<.5?4*p*p*p:1-Math.pow(-2*p+2,3)/2;
const backOut=p=>1+2.7*Math.pow(p-1,3)+1.7*Math.pow(p-1,2);
const tickPulse=(t,at,dur=.38)=>{const d=t-at;return d<0||d>dur?0:Math.pow(1-d/dur,2);};

/* vẽ sẵn sprite hào quang và thanh kiếm để chạy mượt 60fps */
function sprite(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);return c;}
const glowSprite=color=>sprite(128,128,x=>{const g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#fff');g.addColorStop(.18,color);g.addColorStop(1,'transparent');x.fillStyle=g;x.fillRect(0,0,128,128);});
const swordSprite=(blade,edge,glow)=>sprite(120,480,x=>{
 x.translate(40,20);x.scale(1,2);x.shadowColor=glow;x.shadowBlur=26;x.lineJoin='round';
 x.fillStyle=blade;x.strokeStyle=edge;x.lineWidth=2;x.fill(new Path2D('M20 218L10 186V66h20v120z'));x.stroke(new Path2D('M20 218L10 186V66h20v120z'));
 x.shadowBlur=0;x.strokeStyle=glow;x.stroke(new Path2D('M20 70v132'));
 x.shadowBlur=14;x.fillStyle=edge;x.fill(new Path2D('M2 56h36v10H2zM15 16h10v40H15zM20 2l8 8-8 8-8-8z'));
});

function cinemaLogin(name,admin){
 let n=0;
 const letters=name.normalize('NFC').split(' ').map(word=>'<span class="cm-word">'+Array.from(word).map(c=>(n++,'<b class="cm-char">'+esc(c)+'</b>')).join('')+'</span>').join(' ');
 const el=mount('cine-cinema '+(admin?'admin':'guest'),
  '<canvas class="cm-canvas" aria-hidden="true"></canvas><div class="cm-vignette"></div>'+
  '<i class="cm-corner tl"></i><i class="cm-corner tr"></i><i class="cm-corner bl"></i><i class="cm-corner br"></i>'+
  '<p class="cm-phase"></p>'+
  '<div class="cm-title"><i class="cm-title-bg"></i><small class="cm-kicker">'+(admin?'Tông chủ · Lệnh bài khai môn':'Môn đồ · Nhập tịch sơn môn')+'</small><strong class="cm-name">'+letters+'</strong><i class="cm-divider"></i><em class="cm-sub">'+(admin?'Vân Quy Sơn khai điện nghênh đón tông chủ':'Sơn môn thanh tịnh đã mở, mời nhập học')+'</em><u class="cm-seal">'+(admin?'TÔNG CHỦ':'NHẬP MÔN')+'</u></div>'+
  '<i class="cm-bar top"></i><i class="cm-bar bottom"></i><i class="cm-load"></i><span class="cm-skip">Chạm để bỏ qua</span>',LOGIN_LENGTH);
 el.setAttribute('role','status');el.setAttribute('aria-label',(admin?'Chào mừng tông chủ ':'Chào mừng ')+name);
 el.onclick=()=>exitOverlay(el);

 const $=s=>el.querySelector(s),canvas=$('.cm-canvas'),x=canvas.getContext('2d');
 const phase=$('.cm-phase'),title=$('.cm-title'),kicker=$('.cm-kicker'),divider=$('.cm-divider'),sub=$('.cm-sub'),seal=$('.cm-seal'),load=$('.cm-load');
 const chars=[...el.querySelectorAll('.cm-char')],corners=[...el.querySelectorAll('.cm-corner')];

 const C=admin
  ?{gold:'#f6d97e',light:'#fff7dc',glow:'#ff4d2e',sky:['#160513','#6b1116','#0c030a'],hill:['#4d1120','#2c0918','#14040e'],moon:'#ffc294'}
  :{gold:'#8ef2df',light:'#f0fffc',glow:'#38bdf8',sky:['#020c18','#0c4558','#020a10'],hill:['#0c3645','#072330','#03111c'],moon:'#d8fff8'};
 const glow=glowSprite(C.glow),gold=glowSprite(C.gold),sword=swordSprite(C.light,C.gold,C.glow);
 const small=innerWidth<761,list=(count,f)=>Array.from({length:count},(_,i)=>f(i,count));
 const rand=(a,b)=>a+Math.random()*(b-a);

 const stars=list(small?42:96,()=>({x:Math.random(),y:Math.random()*.68,r:rand(.6,1.9),d:rand(0,TAU)}));
 const streaks=list(small?40:88,(i,c)=>({a:rand(0,TAU),at:(PRE_HIT-.95)*Math.sqrt(i/c),len:rand(34,120)}));
 const flyers=list(admin?14:6,i=>({y:rand(.08,.76),at:DROP+.25+i*.28,s:rand(.65,1.25),back:i%2}));
 const works=admin
  ?[[.2,.24,4.7],[.8,.2,5.3],[.14,.62,6.0],[.86,.58,6.7],[.5,.13,8.85],[.26,.76,9.05],[.74,.74,9.3]]
  :[[.24,.28,4.9],[.76,.26,5.8],[.5,.18,8.88]];
 const embers=list(small?32:(admin?76:52),()=>({x:Math.random(),at:rand(DROP,11.6),r:rand(2,6),w:rand(-55,55),life:rand(2.2,3.4)}));
 const floaters=list(admin?0:24,()=>({x:Math.random(),y:rand(.18,.88),ph:rand(0,TAU),sp:rand(.25,.6),sz:rand(10,22)}));

 let W=0,H=0,R=0,door=null;
 const resize=()=>{
  const nw=el.clientWidth,nh=el.clientHeight;
  if(nw<2||nh<2)return;
  W=nw;H=nh;R=Math.min(W*.35,H*.27,235);
  const ratio=Math.min(devicePixelRatio||1,1.5);canvas.width=Math.ceil(W*ratio);canvas.height=Math.ceil(H*ratio);x.setTransform(ratio,0,0,ratio,0,0);
  door=sprite(Math.max(1,Math.ceil(W/2)),Math.max(1,Math.ceil(H)),(d,w,h)=>{
   const g=d.createLinearGradient(0,0,w,h);g.addColorStop(0,C.hill[0]);g.addColorStop(1,C.hill[2]);d.fillStyle=g;d.fillRect(0,0,w,h);
   if(admin){
    /* cửa cung điện sơn son thiếp vàng */
    d.fillStyle='#0006';for(let px=w-48;px>0;px-=50)d.fillRect(px,0,3,h);
    d.strokeStyle=C.gold;d.globalAlpha=.62;d.lineWidth=2;d.strokeRect(w*.1,h*.08,w*.78,h*.84);
    d.fillStyle=C.gold;for(let px=w*.1+24;px<w*.84;px+=40)for(let py=h*.08+32;py<h*.9;py+=74){d.beginPath();d.arc(px,py,3.2,0,TAU);d.fill();}
    d.globalAlpha=1;d.fillRect(w-4,0,4,h);
    d.shadowColor=C.glow;d.shadowBlur=24;d.strokeStyle=C.gold;d.lineWidth=3.5;[50,40].forEach(r=>{d.beginPath();d.arc(w,h/2,r,Math.PI/2,Math.PI*1.5);d.stroke();});
   }else{
    /* bình phong tre ngọc thanh nhã */
    d.fillStyle='rgba(142,242,223,.06)';for(let px=w-36;px>0;px-=44)d.fillRect(px,0,2,h);
    d.strokeStyle='rgba(142,242,223,.28)';d.lineWidth=1.5;
    for(let py=h*.12;py<h*.88;py+=h*.14){d.beginPath();d.moveTo(0,py);d.lineTo(w,py);d.stroke();}
    d.strokeStyle=C.gold;d.globalAlpha=.5;d.strokeRect(w*.12,h*.09,w*.76,h*.82);
    d.globalAlpha=1;d.fillStyle=C.gold;d.fillRect(w-2.5,0,2.5,h);
    d.shadowColor=C.glow;d.shadowBlur=20;d.strokeStyle=C.gold;d.lineWidth=2;d.beginPath();d.arc(w,h/2,36,Math.PI/2,Math.PI*1.5);d.stroke();
   }
  });
 };
 resize();addEventListener('resize',resize);

 const dot=(img,px,py,size,alpha=1)=>{if(alpha<=0)return;x.globalAlpha=Math.min(1,alpha);x.drawImage(img,px-size/2,py-size/2,size,size);x.globalAlpha=1;};
 const blade=(px,py,angle,height,alpha=1)=>{if(alpha<=0)return;x.save();x.globalAlpha=Math.min(1,alpha);x.translate(px,py);x.rotate(angle);x.drawImage(sword,-height/8,-height/2,height/4,height);x.restore();};
 const ridge=(points,color,top,rise)=>{
  x.beginPath();x.moveTo(-20,H);points.forEach((p,i)=>x.lineTo(-20+(W+40)*i/(points.length-1),H-H*top*p+H*.34*(1-rise)));x.lineTo(W+20,H);x.closePath();
  x.fillStyle=color;x.fill();x.strokeStyle=C.gold;x.globalAlpha=admin?.36:.28;x.stroke();x.globalAlpha=1;
 };
 const ringWave=(cx,cy,p,color,width=3.5,flat=.34)=>{
  if(p<=0||p>=1)return;
  const r=36+W*.72*easeOut(p);
  x.strokeStyle=color;x.lineWidth=width*(1-p)+.8;x.globalAlpha=1-p;
  x.beginPath();x.ellipse(cx,cy,r,r*flat,0,0,TAU);x.stroke();x.globalAlpha=1;
 };

 function scenery(t){
  const g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,C.sky[0]);g.addColorStop(.66,C.sky[1]);g.addColorStop(1,C.sky[2]);x.fillStyle=g;x.fillRect(-20,-20,W+40,H+40);
  x.fillStyle=C.light;stars.forEach(s=>{x.globalAlpha=.3+.5*Math.sin(t*2.6+s.d);x.beginPath();x.arc(s.x*W,s.y*H,s.r,0,TAU);x.fill();});x.globalAlpha=1;

  const up=easeOut(span(t,PRE_HIT,DROP+2.6)),my=H*(.29+.22*(1-up)),mr=Math.min(W*.28,H*.24,168);
  const swellGlow=tickPulse(t,SWELL,.9);
  dot(glow,W/2,my,mr*(4.2+swellGlow*.9),up*(.85+.15*swellGlow));
  const m=x.createRadialGradient(W/2-mr*.24,my-mr*.28,0,W/2,my,mr);
  m.addColorStop(0,'#fff');m.addColorStop(.55,C.moon);m.addColorStop(1,C.glow);
  x.globalAlpha=up;x.fillStyle=m;x.beginPath();x.arc(W/2,my,mr,0,TAU);x.fill();x.globalAlpha=1;

  const rise=d=>easeOut(span(t,DROP+d,DROP+d+2.5));
  ridge([.55,.85,.7,1,.6,.8,.65,.92,.6],C.hill[0],.46,rise(0));
  ridge([.6,.95,.65,.88,.55,.78,.7,1,.6],C.hill[1],.34,rise(.1));
  ridge([.7,.95,.62,.9,.58,.92,.66,.86,.7],C.hill[2],.23,rise(.2));

  /* thí sinh: mặt nước phản chiếu ánh trăng gợn sóng */
  if(!admin&&t>=DROP){
   const wp=easeOut(span(t,DROP,DROP+1.6));
   const wy=H*.8;
   const wg=x.createLinearGradient(0,wy,0,H);wg.addColorStop(0,'rgba(56,189,248,.16)');wg.addColorStop(1,'rgba(2,12,24,.78)');
   x.globalAlpha=wp;x.fillStyle=wg;x.fillRect(0,wy,W,H-wy);
   x.strokeStyle='rgba(180,255,244,.32)';x.lineWidth=1.4;
   for(let i=0;i<7;i++){
    const ry=wy+12+i*14,rw=(W*.22-i*W*.02)+Math.sin(t*2.4+i)*18;
    x.beginPath();x.moveTo(W/2-rw,ry);x.lineTo(W/2+rw,ry);x.stroke();
   }
   x.globalAlpha=1;
  }
 }

 /* pha 0 → 3.74s: tích lực đồng bộ 7 tiếng nhịp trong mp3 */
 function gathering(t,cx,cy){
  if(t>=DROP)return;
  const activeTicks=TICKS.filter(k=>t>=k).length;
  const anyPulse=TICKS.reduce((acc,k)=>Math.max(acc,tickPulse(t,k,.32)),0);

  /* vệt linh khí hội tụ */
  if(t<PRE_HIT){
   streaks.forEach(s=>{
    const p=span(t,s.at,s.at+.85);if(!p||p===1)return;
    const d=(1-p*p)*Math.max(W,H)*.6+24,c=Math.cos(s.a),k=Math.sin(s.a);
    x.strokeStyle=C.gold;x.globalAlpha=Math.sin(p*Math.PI);x.lineWidth=admin?2.2:1.6;
    x.beginPath();x.moveTo(cx+c*d,cy+k*d);x.lineTo(cx+c*(d+s.len*(1-p*.55)),cy+k*(d+s.len*(1-p*.55)));x.stroke();
   });
   x.globalAlpha=1;
  }

  /* vòng xung kích mỗi tiếng tick */
  TICKS.forEach(k=>{ringWave(cx,cy,span(t,k,k+.55),C.gold,admin?2.6:2,.86);});

  const shrink=span(t,PRE_HIT-.65,PRE_HIT);
  const rad=R*(1-.88*shrink*shrink)*(1+anyPulse*.08);
  const core=span(t,.15,PRE_HIT);

  if(admin){
   /* ADMIN: 12 thanh kiếm vàng thắp sáng quanh la bàn hoàng gia */
   const count=12,litCount=Math.min(count,Math.round(activeTicks*(count/TICKS.length)));
   const turn=t*.45+Math.pow(clamp(t/PRE_HIT),3.5)*5.5;
   x.save();x.strokeStyle=C.gold;x.globalAlpha=.28+core*.3;x.lineWidth=1.5;
   x.beginPath();x.arc(cx,cy,rad*1.08,0,TAU);x.stroke();
   x.setLineDash([8,10]);x.beginPath();x.arc(cx,cy,rad*.76,0,TAU);x.stroke();x.restore();
   for(let i=0;i<count;i++){
    const a=i*TAU/count+turn;
    const lit=i<litCount?1:.22;
    blade(cx+Math.sin(a)*rad,cy-Math.cos(a)*rad,a,Math.min(130,R*.62)*(1-.52*shrink),lit*span(t,.1,.8)*(1-span(t,PRE_HIT-.06,DROP)));
   }
  }else{
   /* THÍ SINH: 7 cánh sen ngọc phát sáng từng nhịp theo 7 tiếng tick */
   const count=7,turn=t*.32+Math.pow(clamp(t/PRE_HIT),2.8)*2.4;
   x.save();x.strokeStyle=C.gold;x.globalAlpha=.3+anyPulse*.28;x.lineWidth=1.4;
   x.beginPath();x.arc(cx,cy,rad*.92,0,TAU);x.stroke();x.restore();
   for(let i=0;i<count;i++){
    const a=i*TAU/count+turn;
    const lit=i<activeTicks?1:.18;
    const px=cx+Math.sin(a)*rad,py=cy-Math.cos(a)*rad;
    x.save();x.translate(px,py);x.rotate(a);x.globalAlpha=lit*span(t,.12,.7)*(1-span(t,PRE_HIT-.05,DROP));
    const ps=Math.min(34,R*.18)*(1+tickPulse(t,TICKS[i],.45)*.35);
    const pg=x.createRadialGradient(0,0,2,0,0,ps);pg.addColorStop(0,'#fff');pg.addColorStop(.45,C.gold);pg.addColorStop(1,'transparent');
    x.fillStyle=pg;x.beginPath();x.ellipse(0,0,ps*.46,ps,0,0,TAU);x.fill();x.restore();
   }
   /* ấn trận 3 vòng đồng tâm */
   x.save();x.translate(cx,cy);x.rotate(-t*.55);x.strokeStyle=C.light;x.globalAlpha=.35*core;x.lineWidth=1.2;
   x.setLineDash([4,8]);x.beginPath();x.arc(0,0,rad*.54,0,TAU);x.stroke();x.restore();
  }

  dot(glow,cx,cy,68+240*core*core+anyPulse*65,core*(1-span(t,DROP-.1,DROP)));
  dot(gold,cx,cy,38+115*core+anyPulse*35,core*(1-span(t,DROP-.1,DROP)));
 }

 function gate(t){
  if(!door||W<2||H<2)return;
  const crack=easeOut(span(t,PRE_HIT,DROP))*.045;
  const open=crack+easeInOut(span(t,DROP+.04,DROP+1.65))*(1-crack);
  if(open>=1)return;
  const half=W/2,shift=(half+60)*open;
  x.drawImage(door,-shift,0,half,H);
  x.save();x.translate(W+shift,0);x.scale(-1,1);x.drawImage(door,0,0,half,H);x.restore();
  const seam=span(t,.9,PRE_HIT);
  if(t<DROP+.35){
   const glowW=2+10*seam+36*span(t,PRE_HIT,DROP);
   x.globalAlpha=seam*(1-span(t,DROP,DROP+.35));
   x.fillStyle='#fff';x.fillRect(half-glowW/2,0,glowW,H);x.globalAlpha=1;
  }
 }

 /* cú đánh đầu tiên (3.74s) & bùng nổ mở môn (4.47s) */
 function strikes(t,cx,cy){
  if(admin){
   /* ADMIN: Đại Kiếm giáng dọc ở 3.74s */
   const fall=span(t,PRE_HIT-.36,PRE_HIT),gone=span(t,DROP+.25,DROP+1.1),size=Math.min(H*.7,480);
   if(fall&&gone<1)blade(cx,cy-size*.1-(1-fall*fall*fall)*H,0,size*(1+gone*.75),1-gone);
  }else{
   /* THÍ SINH: Nguyệt Trảm ngang bằng ánh ngọc ở 3.74s */
   const sp=span(t,PRE_HIT-.12,PRE_HIT+.45);
   if(sp>0&&sp<1){
    x.save();x.translate(cx,cy);x.rotate(-.16);
    const len=W*1.2*easeOut(sp);
    const sg=x.createLinearGradient(-len/2,0,len/2,0);
    sg.addColorStop(0,'transparent');sg.addColorStop(.5,'#fff');sg.addColorStop(1,'transparent');
    x.fillStyle=sg;x.globalAlpha=1-sp;x.fillRect(-len/2,-4*(1-sp)-1,len,8*(1-sp)+2);x.restore();
   }
  }
  /* sóng xung kích tại PRE_HIT, DROP và SWELL (8.83s) */
  ringWave(cx,cy,span(t,PRE_HIT,PRE_HIT+.95),C.light,3.2,.32);
  [0,.22,.52].forEach((d,i)=>ringWave(cx,cy,span(t,DROP+d,DROP+d+1.3),i===1?C.gold:C.light,4.4,.36));
  [0,.26].forEach((d,i)=>ringWave(cx,cy,span(t,SWELL+d,SWELL+d+1.35),i===0?C.light:C.gold,4.2,admin?.34:.68));
 }

 function festival(t,cx,cy){
  works.forEach(([wx,wy,at],k)=>{
   const p=span(t,at,at+1.35);if(!p||p===1)return;
   const count=small?14:(admin?24:16),d=Math.min(W*.25,155)*easeOut(p);
   for(let i=0;i<count;i++){const a=i*TAU/count;dot(k%2?glow:gold,W*wx+Math.cos(a)*d,H*wy+Math.sin(a)*d+36*p*p,22*(1-p*.6),1-p*p);}
  });
  flyers.forEach(f=>{
   const p=span(t,f.at,f.at+1.15);if(!p||p===1)return;
   const dir=f.back?-1:1,px=f.back?W*(1.2-1.45*p):W*(-.2+1.45*p),py=H*f.y+55-145*p;
   const g=x.createLinearGradient(px-dir*210*f.s,py,px,py);g.addColorStop(0,'transparent');g.addColorStop(1,C.light);
   x.strokeStyle=g;x.lineWidth=admin?2.6:1.8;x.beginPath();x.moveTo(px-dir*210*f.s,py+20*dir*f.s);x.lineTo(px,py);x.stroke();
   if(admin)blade(px,py,-dir*Math.PI/2-dir*.1,110*f.s,Math.min(1,p*5,(1-p)*5));
   else dot(gold,px,py,28*f.s,Math.min(1,p*5,(1-p)*5));
  });
  embers.forEach(m=>{
   const p=span(t,m.at,m.at+m.life);if(!p||p===1)return;
   dot(gold,m.x*W+m.w*p,H+12-H*1.06*easeOut(p),m.r*5,Math.sin(p*Math.PI));
  });
  /* thí sinh: đom đóm ngọc bay lượn nhẹ nhàng */
  if(!admin&&t>=DROP){
   const fp=easeOut(span(t,DROP,DROP+1.8));
   floaters.forEach(f=>{
    const px=f.x*W+Math.sin(t*f.sp+f.ph)*26;
    const py=f.y*H+Math.cos(t*f.sp*.9+f.ph)*18;
    dot(gold,px,py,f.sz*(.8+.3*Math.sin(t*3+f.ph)),fp*(.38+.32*Math.sin(t*2.2+f.ph)));
   });
  }
 }

 /* Admin: cặp đèn lồng hoàng gia 福 / 春 hạ xuống ở 5.2s */
 function lanterns(t){
  if(!admin)return;
  const drop=span(t,5.2,6.4);if(!drop)return;
  const size=Math.max(20,Math.min(W*.054,38)),y=H*.19-(1-backOut(drop))*H*.42;
  [[W*.1,'福',1],[W*.9,'春',-1]].forEach(([px,word,side])=>{
   x.save();x.translate(px,-10);x.rotate(side*.05*Math.sin((t-5.2)*2.1));
   x.strokeStyle=C.gold;x.lineWidth=2;x.beginPath();x.moveTo(0,0);x.lineTo(0,y);x.stroke();
   dot(glow,0,y+size,size*5,.8*drop);
   const g=x.createRadialGradient(0,y+size,0,0,y+size,size);g.addColorStop(0,'#ff7a4a');g.addColorStop(.6,'#c8161d');g.addColorStop(1,'#7d0a0f');
   x.fillStyle=g;x.beginPath();x.ellipse(0,y+size,size,size*1.08,0,0,TAU);x.fill();
   x.fillStyle=C.gold;x.fillRect(-size*.55,y-4,size*1.1,7);x.fillRect(-size*.55,y+size*2-2,size*1.1,7);
   x.fillStyle='#ffe9b0';x.font='700 '+size*.9+'px serif';x.textAlign='center';x.textBaseline='middle';x.fillText(word,0,y+size);x.restore();
  });
 }

 const show=(node,p,transform)=>{node.style.opacity=p;if(transform!==undefined)node.style.transform=transform;};
 function words(t){
  const first=t<2.2,a=first?.3:2.2,b=first?2.15:3.62,p=span(t,a,b);
  const text=admin
   ?(first?'Linh khí hội tụ':'Vạn kiếm quy tông')
   :(first?'Thanh tâm tụ khí':'Sơn môn khẽ mở');
  if(phase.textContent!==text)phase.textContent=text;
  show(phase,p&&p<1?clamp(Math.min(p,1-p)*4):0,'scale('+(.94+.09*p)+')');

  const cornerOp=easeOut(span(t,DROP+.3,DROP+1.1))*(1-span(t,12.6,13.4));
  corners.forEach(c=>c.style.opacity=cornerOp);

  show(title,t>=4.7?1:0,'translateY(-50%) scale('+(.97+.06*span(t,4.7,LOGIN_LENGTH/1000))+')');
  show(kicker,easeOut(span(t,4.8,5.6)));
  chars.forEach((c,i)=>{
   const at=5.05+i*Math.min(.075,1.2/chars.length),q=easeOut(span(t,at,at+.65));
   show(c,q,q<1?'translateY('+(36*(1-q))+'px) scale('+(1+(1-q)*.9)+')':'none');
  });
  const dv=easeOut(span(t,6.1,6.9));
  divider.style.opacity=dv;divider.style.width=(dv*Math.min(280,W*.52))+'px';
  show(sub,easeOut(span(t,6.5,7.3)),'translateY('+14*(1-easeOut(span(t,6.5,7.3)))+'px)');

  /* đóng ấn khớp chính xác cao trào thứ 2 tại 8.83s */
  const s=span(t,SWELL-.12,SWELL+.28);
  const rot=admin?'-4deg':'0deg';
  show(seal,s,'rotate('+rot+') scale('+(2.4-1.4*backOut(s))+')');
 }

 const start=performance.now();
 let rafId=0;
 const onVis=()=>{
  if(!el.isConnected){document.removeEventListener('visibilitychange',onVis);return;}
  if(!document.hidden){
   resize();
   if(!rafId)rafId=requestAnimationFrame(frame);
  }
 };
 document.addEventListener('visibilitychange',onVis);
 function frame(now){
  rafId=0;
  if(!el.isConnected){removeEventListener('resize',resize);document.removeEventListener('visibilitychange',onVis);return;}
  if(W<2||H<2)resize();
  const wallT=Math.max(0,(now-start)/1000);
  const t=(soundLive&&loginSound&&!loginSound.paused&&!loginSound.ended&&Number.isFinite(loginSound.currentTime))?loginSound.currentTime:wallT;
  if(W>=2&&H>=2){
   try{
    const cx=W/2,cy=H/2;
    const s1=t-PRE_HIT,s2=t-DROP,s3=t-SWELL;
    const shake=Math.max(
     s1>0&&s1<.45?(admin?10:5)*Math.pow(1-s1/.45,2):0,
     s2>0&&s2<.85?(admin?16:8)*Math.pow(1-s2/.85,2):0,
     s3>0&&s3<.5?(admin?9:4)*Math.pow(1-s3/.5,2):0
    );
    const zoom=1+.05*span(t,0,DROP)+.07*span(t,DROP+1.5,LOGIN_LENGTH/1000);
    x.clearRect(0,0,W,H);x.save();
    x.translate(cx+shake*Math.sin(t*72),cy+shake*Math.cos(t*58));x.scale(zoom,zoom);x.translate(-cx,-cy);
    scenery(t);gate(t);gathering(t,cx,cy);strikes(t,cx,cy);festival(t,cx,cy);
    x.restore();
    lanterns(t);

    const flash1=t<PRE_HIT?span(t,PRE_HIT-.04,PRE_HIT)*.55:(1-span(t,PRE_HIT,PRE_HIT+.35))*.55;
    const flash2=t<DROP?span(t,DROP-.05,DROP)*.92:(1-span(t,DROP,DROP+.55))*.92;
    const flash3=t<SWELL?0:(1-span(t,SWELL,SWELL+.45))*.42;
    const flash=Math.max(flash1,flash2,flash3);
    if(flash>0){x.globalAlpha=Math.min(.95,flash);x.fillStyle=C.light;x.fillRect(0,0,W,H);x.globalAlpha=1;}
   }catch(err){console.warn('Cinema frame skipped:',err);}
  }
  words(t);
  load.style.width=span(t,0,LOGIN_LENGTH/1000)*100+'%';
  if(!document.hidden&&el.isConnected)rafId=requestAnimationFrame(frame);
 }
 rafId=requestAnimationFrame(frame);
}

window.ysgLoginCelebrate=(name,admin)=>{
 if(!allowed())return;
 const a=loginAudio(),level=window.soundLevel?window.soundLevel('sfx'):50;
 soundLive=true;a.muted=level===0;a.volume=Math.min(1,level/50*.75);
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
