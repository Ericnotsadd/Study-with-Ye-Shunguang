/* Hiệu ứng giao diện. Nạp sau cùng để bọc các hàm render và finish đã có. */
const FX_KEY='sg-fx',CONFETTI_FROM=8;
let fxOn=true;try{fxOn=localStorage.getItem(FX_KEY)!=='off';}catch(e){}
document.documentElement.classList.toggle('fx',fxOn);
let fxPage='',fxBar=0,fxSide=false,fxQuestion='';
/* giữ lớp fx-enter đủ lâu để cả nội dung tải sau cũng được chạy hiệu ứng */
const FX_ENTER=3200;

/* Giữ nguyên tiến trình Web Animation khi chuyển sang tab khác.
   Trình duyệt có thể tự làm rAF/CSS hiện thời treo; khi quay lại, chỉ
   tiếp tục các animation đang chạy thay vì tạo lại hoặc cắt cảnh. */
const fxPausedAnimations=new Set();
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){
  document.getAnimations?.().forEach(animation=>{
   if(animation.playState==='running'){
    fxPausedAnimations.add(animation);
    animation.pause();
   }
  });
 }else{
  fxPausedAnimations.forEach(animation=>{
   if(animation.playState==='paused')animation.play();
  });
  fxPausedAnimations.clear();
 }
});

function fxToggle(){
 fxOn=!fxOn;try{localStorage.setItem(FX_KEY,fxOn?'on':'off');}catch(e){}
 document.documentElement.classList.toggle('fx',fxOn);
 if(!fxOn)document.querySelector('#fx-confetti')?.remove();
 const toggle=document.querySelector('#fx-toggle');if(toggle)toggle.textContent='Hiệu ứng: '+(fxOn?'Bật':'Tắt');
 const note=document.querySelector('[data-fx]');if(note)note.hidden=fxOn;
}
const fxRender=render;
render=function(){
 fxRender();
 const key=user?page:'login';
 /* thanh tiến độ: trang được vẽ lại mỗi câu, nên cho chạy tiếp từ vị trí cũ */
 const bar=root.querySelector('.bar i');
 if(bar){
  const to=bar.style.width;
  if(fxOn){bar.style.transition='none';bar.style.width=fxBar+'%';bar.offsetWidth;bar.style.transition='';}
  bar.style.width=to;fxBar=parseFloat(to);
 }else fxBar=0;
 /* menu trượt vào một lần khi mở web */
 const side=root.querySelector('.side');
 if(side&&!fxSide){
  fxSide=true;side.classList.add('fx-side');
  [...side.children].forEach((el,i)=>el.style.setProperty('--s',Math.min(i,14)));
  setTimeout(()=>side.classList.remove('fx-side'),3000);
 }
 /* điện thoại: menu là một hàng vuốt ngang, giữ mục đang chọn trong tầm nhìn */
 const current=side?.querySelector('button.active');
 if(current&&innerWidth<=760)side.scrollLeft=current.offsetLeft-side.clientWidth/2+current.offsetWidth/2;
 /* chuyển câu hỏi: chỉ chạy khi sang câu khác, không chạy lại khi chọn đáp án */
 const question=page==='quiz'&&active?String(active.index):'';
 if(question&&question!==fxQuestion)root.querySelector('.main')?.classList.add('fx-question');
 fxQuestion=question;
 /* chỉ chạy hiệu ứng khi sang trang khác */
 if(key===fxPage)return;
 fxPage=key;
 if(page==='quiz')return;
 const main=root.querySelector('.main,.login');if(!main)return;
 main.classList.add('fx-enter');
 main.querySelectorAll('.hero,.board,.card,h1,.kicker').forEach((el,i)=>el.style.setProperty('--i',Math.min(i,10)));
 setTimeout(()=>main.classList.remove('fx-enter'),FX_ENTER);
};

function countUp(el,score){
 const start=performance.now(),length=1600;
 el.classList.add('fx-score');
 const step=now=>{
  if(!el.isConnected)return;
  const t=Math.min(1,(now-start)/length);
  el.textContent=(score*(1-Math.pow(1-t,3))).toFixed(2)+' / 10';
  if(t<1)requestAnimationFrame(step);
  else{el.classList.add('fx-done');if(score>=CONFETTI_FROM&&fxOn)confetti();}
 };
 step(start);
}
function confetti(){
 document.querySelector('#fx-confetti')?.remove();
 const c=document.createElement('canvas');c.id='fx-confetti';c.setAttribute('aria-hidden','true');document.body.append(c);
 const w=c.width=innerWidth,h=c.height=innerHeight,x=c.getContext('2d');
 const colors=['#a43a52','#f2c14e','#ff8fab','#4fb3a9','#7c6cd8','#ff7a45'];
 /* hai chùm pháo bắn lên từ hai góc dưới */
 const bits=Array.from({length:180},(_,i)=>{const left=i%2,a=(left?-60:-120)*Math.PI/180+(Math.random()-.5)*.7,v=(.55+Math.random()*.55)*Math.sqrt(h)*.8;
  return {x:left?0:w,y:h,vx:Math.cos(a)*v,vy:Math.sin(a)*v,s:6+Math.random()*7,r:Math.random()*6,vr:(Math.random()-.5)*.3,color:colors[i%colors.length]};});
 const start=performance.now();let last=start;
 const frame=now=>{
  if(!c.isConnected)return;
  const k=Math.min(3,(now-last)/16.7),age=now-start;last=now;
  if(age>3800){c.remove();return;}
  x.clearRect(0,0,w,h);x.globalAlpha=Math.min(1,(3800-age)/900);
  for(const p of bits){
   p.vx*=Math.pow(.985,k);p.vy=p.vy*Math.pow(.985,k)+.38*k;p.x+=p.vx*k;p.y+=p.vy*k;p.r+=p.vr*k;
   x.save();x.translate(p.x,p.y);x.rotate(p.r);x.fillStyle=p.color;x.fillRect(-p.s/2,-p.s/4,p.s,p.s/2*Math.abs(Math.cos(p.r*2))+2);x.restore();
  }
  requestAnimationFrame(frame);
 };
 requestAnimationFrame(frame);
}
const fxFinish=finish;
finish=function(){
 if(!active)return;
 fxFinish();
 fxPage='result';
 const main=root.querySelector('.main'),title=main?.querySelector('h1');
 if(!fxOn||!title)return;
 main.classList.add('fx-enter');setTimeout(()=>main.classList.remove('fx-enter'),FX_ENTER);
 countUp(title,parseFloat(title.textContent));
};
