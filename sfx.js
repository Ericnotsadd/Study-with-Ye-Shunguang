/* Âm thanh giao diện tổng hợp bằng Web Audio. Theo công tắc "Hiệu ứng"; chế độ tối trầm và vang hơn. */
(()=>{
let ctx=null,dry,echo,hall,master;const last={};
const level=()=>(window.soundLevel?window.soundLevel('sfx'):50)/50;
const enabled=()=>document.documentElement.classList.contains('fx');
const dark=()=>document.documentElement.dataset.theme==='dark';
function audio(){
 if(!ctx){const A=window.AudioContext||window.webkitAudioContext;if(!A)return null;
  ctx=new A();
  /* bộ nén giữ cho nhiều lớp âm chồng nhau không bị rè */
  const limit=ctx.createDynamicsCompressor();limit.threshold.value=-10;limit.ratio.value=8;
  /* âm lượng người dùng chỉnh: 50 là mức gốc */
  master=ctx.createGain();master.gain.value=level();limit.connect(master);master.connect(ctx.destination);
  dry=ctx.createGain();dry.gain.value=1.5;dry.connect(limit);
  /* đại sảnh: tiếng vang dài tạo từ nhiễu tắt dần */
  hall=ctx.createConvolver();const len=Math.ceil(ctx.sampleRate*1.8),ir=ctx.createBuffer(2,len,ctx.sampleRate);
  for(let c=0;c<2;c++){const d=ir.getChannelData(c);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,3);}
  hall.buffer=ir;const wet=ctx.createGain();wet.gain.value=.45;hall.connect(wet);wet.connect(limit);
  /* đường vọng thêm cho chế độ tối */
  echo=ctx.createGain();const delay=ctx.createDelay(),back=ctx.createGain(),low=ctx.createBiquadFilter();
  delay.delayTime.value=.17;back.gain.value=.4;low.type='lowpass';low.frequency.value=2200;
  echo.connect(delay);delay.connect(low);low.connect(back);back.connect(delay);low.connect(limit);
 }
 if(ctx.state==='suspended')ctx.resume();
 return ctx;
}
/* cooldown riêng cho từng loại để bấm nhanh không chồng tiếng */
function ready(kind,ms){const now=performance.now();if(now-(last[kind]||-1e9)<ms)return false;last[kind]=now;return true;}
function envelope(node,peak,start,length,space=true){
 const g=ctx.createGain();g.gain.setValueAtTime(.0001,start);g.gain.exponentialRampToValueAtTime(peak,start+.012);g.gain.exponentialRampToValueAtTime(.0001,start+length);
 node.connect(g);g.connect(dry);if(space)g.connect(hall);if(dark())g.connect(echo);
}
function tone(freq,peak,length,wait=0,type='sine'){
 const o=ctx.createOscillator(),t=ctx.currentTime+wait;o.type=type;o.frequency.value=freq*(dark()?.8:1);
 envelope(o,peak,t,length);o.start(t);o.stop(t+length+.02);
}
/* dải nhiễu quét: lên cao là kiếm lướt, xuống thấp là sóng xung kích */
function sweep(from,to,len,peak,wait=0,q=3){
 const t=ctx.currentTime+wait,buf=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*len),ctx.sampleRate),d=buf.getChannelData(0);
 for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 const src=ctx.createBufferSource(),f=ctx.createBiquadFilter(),k=dark()?.7:1;src.buffer=buf;f.type='bandpass';f.Q.value=q;
 f.frequency.setValueAtTime(from*k,t);f.frequency.exponentialRampToValueAtTime(to*k,t+len);
 src.connect(f);envelope(f,peak,t,len);src.start(t);
}
/* cú nện trầm */
function boom(from,peak,len,wait=0){
 const o=ctx.createOscillator(),t=ctx.currentTime+wait;
 o.frequency.setValueAtTime(from,t);o.frequency.exponentialRampToValueAtTime(34,t+len);envelope(o,peak,t,len,false);o.start(t);o.stop(t+len+.02);
}
/* tiếng thép ngân: các bội âm lệch nhau như lưỡi kiếm rung */
function steel(base,peak,len,wait=0){[1,1.51,2.76,4.07].forEach((m,i)=>tone(base*m,peak/(i+1),len/(1+i*.3),wait));}
/* hợp âm kèn: răng cưa lệch nhẹ, mở bộ lọc dần */
function brass(freqs,peak,len,wait=0){
 const t=ctx.currentTime+wait,f=ctx.createBiquadFilter();f.type='lowpass';
 f.frequency.setValueAtTime(500,t);f.frequency.exponentialRampToValueAtTime(dark()?2200:3800,t+len*.35);
 freqs.forEach(n=>[-6,6].forEach(cents=>{const o=ctx.createOscillator();o.type='sawtooth';o.frequency.value=n*(dark()?.8:1);o.detune.value=cents;o.connect(f);o.start(t);o.stop(t+len+.02);}));
 envelope(f,peak,t,len);
}
/* sound.js gọi khi kéo thanh âm lượng */
window.applySfxVolume=()=>{if(master)master.gain.value=level();};
/* cinematic.js gọi: niêm phong đề thi và chuông ngọc khi khai điểm cao */
/* âm thanh nghi thức, các mốc thời gian khớp với cinematic.js (giây) */
const ceremony=(ms,build)=>()=>{if(!enabled()||!audio())return;duck(ms);build();};
/* Admin 2.1s: trống đại, hợp âm đồng, bốn tiếng chuông lệnh 220→880Hz, đuôi kim loại */
const loginAdmin=ceremony(2100,()=>{
 boom(120,.55,.6);boom(62,.45,.8);
 brass([110,164.8,220],.045,1.35,.35);[.35,.62,.89,1.16].forEach(w=>boom(80,.16,.3,w));
 [220,330,440,880].forEach((f,i)=>{tone(f,.09,.35,.45+i*.22,'triangle');steel(f*3,.014,.3,.45+i*.22);});
 steel(660,.045,.55,1.5);
});
/* Thí sinh 1.35s: nhịp trống nhỏ, một lớp đệm trầm, hai nốt ngọc */
const loginGuest=ceremony(1350,()=>{
 boom(110,.14,.22);tone(130.8,.05,.65,.25);
 const k=dark()?.8:1;tone(523.25/k,.05,.3,.3);tone(783.99/k,.05,.36,.46);
});
window.sfxLogin=admin=>(admin?loginAdmin:loginGuest)();
/* Thi thật: hai tiếng taiko, vệt kiếm, cồng ngắn rồi tắt */
window.sfxSeal=ceremony(1700,()=>{
 boom(140,.5,.19);boom(150,.55,.22,.21);
 sweep(900,10000,.2,.22,.45);boom(95,.35,.45,.56);steel(196,.09,.55,.56);
});
/* Tập luyện: whoosh mảnh, trống mềm, chuông nhỏ */
window.sfxWarmup=ceremony(900,()=>{
 sweep(2500,9000,.2,.07,0,5);boom(110,.1,.18,.03);tone(1568,.03,.32,.3);tone(2349,.012,.3,.34);
});
window.sfxJade=()=>{
 if(!enabled()||!audio())return;duck(2600);
 sweep(2500,12000,.45,.12,.55);
 [1568,2093,2349,3136,4186].forEach((f,i)=>{tone(f,.045,1.8,.7+i*.14);tone(f*2.01,.012,.9,.7+i*.14);});
 steel(784,.04,1.8,.62);
};
window.previewSfx=()=>play('tick');
function duck(ms){window.duckMusic?.(ms);}
function play(kind){
 if(!enabled()||!audio())return;
 if(kind==='slash'){
  if(!ready(kind,280))return;duck(1600);
  /* mở màn: rút kiếm, nện trống, hợp âm vang */
  sweep(900,9000,.5,.22);boom(150,.3,.8,.32);steel(1175,.06,1.3,.34);brass([147,220,294],.05,1.6,.32);
  [1175,1568,1760,2349,3136].forEach((f,i)=>tone(f,.03,.8,.42+i*.07,'triangle'));
 }else{if(!ready(kind,110))return;steel(1320,.045,.22);boom(120,.09,.12);}
}
/* khai triển: tích lực, chém đôi, nện đất, kiếm ngân và hợp âm bung ra */
function deploy(){
 if(!enabled()||!audio()||!ready('deploy',320))return;duck(1300);
 sweep(400,7000,.2,.16);sweep(9000,1500,.22,.24,.17,2);sweep(2000,11000,.18,.14,.26);
 boom(190,.4,.75,.18);sweep(900,80,.6,.2,.18,1);
 steel(988,.07,1.1,.19);brass([196,294,392],.045,.9,.18);
 [784,1175,1568,2349,3136].forEach((f,i)=>tone(f,.028,.6,.24+i*.045,'triangle'));
}
/* hiệu ứng nhìn: vòng kiếm khí nở từ chỗ bấm, trang mở ra từ giữa */
function burst(x,y,unfold){
 if(!enabled())return;
 const layer=(css,frames,ms)=>{const d=document.createElement('div');d.setAttribute('aria-hidden','true');d.style.cssText='position:fixed;pointer-events:none;z-index:50;'+css;document.body.append(d);d.animate(frames,{duration:ms,easing:'cubic-bezier(.2,.8,.2,1)',fill:'forwards'}).onfinish=()=>d.remove();};
 const at='left:'+(x-30)+'px;top:'+(y-30)+'px;width:60px;height:60px;';
 layer(at+'border:3px solid #f2c14e;border-radius:50%;box-shadow:0 0 18px #c8161d',[{transform:'scale(.2)',opacity:1},{transform:'scale(4)',opacity:0}],520);
 layer(at+'border:2px solid #fff3d0;transform:rotate(45deg)',[{transform:'rotate(45deg) scale(.2)',opacity:1},{transform:'rotate(225deg) scale(2.6)',opacity:0}],600);
 layer('left:0;width:100%;top:'+y+'px;height:2px;background:linear-gradient(90deg,transparent,#f2c14e,#fff,#f2c14e,transparent)',[{transform:'scaleX(0)',opacity:1},{transform:'scaleX(1.2)',opacity:0}],420);
  if(unfold)setTimeout(()=>root.querySelector('.main')?.animate([{clipPath:'inset(48% 0 48% 0)'},{clipPath:'inset(0% 0 0% 0)'}],{duration:480,easing:'cubic-bezier(.2,.8,.2,1)'}),0);
}
/* lướt chuột qua mục: tiếng dây ngân, mỗi mục một nốt ngũ cung */
const NOTES=[880,988,1109,1319,1480,1760,1976,2217,2637,2960];
const HOVER='.side button,[data-t],.main .card button';
document.addEventListener('pointerover',e=>{
 const el=e.target.closest(HOVER);
 /* trình duyệt chỉ cho phát tiếng sau lần bấm đầu tiên */
 if(!ctx||!el||el.disabled||e.pointerType!=='mouse'||el.contains(e.relatedTarget)||!enabled()||page==='quiz'||!ready('hover',70))return;
 audio();
 const i=[...document.querySelectorAll(HOVER)].indexOf(el)%NOTES.length;
 tone(NOTES[i],.055,.4,0,'triangle');tone(NOTES[i]*2,.018,.25,.02);sweep(5000,9000,.07,.03);
});
/* hiệu ứng khi bấm cho mọi thành phần tương tác, cả chuột lẫn cảm ứng */
let lastBurst=0;
document.addEventListener('click',e=>{
 const el=e.target.closest('button,a,summary,label,select,input,textarea,[onclick]');
 /* bấm vào nhãn sinh thêm một cú click trên ô bên trong, chỉ tính một lần */
 if(!el||el.disabled||performance.now()-lastBurst<80)return;
 lastBurst=performance.now();
 const box=el.getBoundingClientRect(),pointer=e.clientX||e.clientY;
 /* chỉ mở lại cả trang khi chuyển mục, tránh chớp màn hình lúc đang chọn đáp án hay gõ chữ */
 burst(pointer?e.clientX:box.left+box.width/2,pointer?e.clientY:box.top+box.height/2,page!=='quiz'&&el.matches('.side button:not(#fx-toggle),[data-t],.main .card button.primary'));
},true);
let opened=false;
document.addEventListener('click',e=>{
 const el=e.target.closest('button,a,summary');
 if(el?.closest('.login-form')||el?.matches('[onclick^="start("]')){opened=true;return;}
 const nav=el&&!el.disabled&&el.matches('.side button:not(#fx-toggle),[data-t],.main .card button.primary');
 if(nav&&page!=='quiz'){opened=true;play('tick');return;}
 /* nút sáng/tối dùng tiếng khai triển */
 if(el?.id==='theme-toggle'){opened=true;setTimeout(deploy,120);return;}
 /* mở màn: lần chạm đầu tiên; không gắn âm vào đáp án */
 if(!opened){opened=true;if(!e.target.closest('.option,input,textarea,select')){play('slash');return;}}
 if(!el||el.disabled||el.id==='vinyl')return;
 if(el.id==='fx-toggle'){setTimeout(()=>play('tick'),120);return;}
 play('tick');
},true);
/* thẻ điểm: chiêng trầm; từ 8 điểm có khúc khải hoàn */
const sfxFinish=finish;
finish=function(){
 if(!active)return;
 sfxFinish();
 const score=Number(records().at(-1)?.score);
 if(!enabled()||!audio())return;
 duck(score>=8?3200:1400);
 /* chiêng trầm khi đóng khung kết quả */
 boom(130,.4,1);steel(330,.09,1.4);sweep(1200,200,.5,.12,0,1);
 if(score>=8){
  /* điểm cao: kèn khải hoàn, ba nhịp trống và mưa chuông */
  [[262,330,392],[349,440,523],[392,523,659,784]].forEach((c,i)=>{brass(c,.05,i<2?.34:1.9,.3+i*.26);boom(140,.3,i<2?.25:1,.3+i*.26);});
  sweep(1500,10000,.9,.12,.35);
  [1319,1568,1760,2093,2637,3136,3520,4186].forEach((f,i)=>tone(f,.035,1.1,.85+i*.08,'triangle'));
 }
};
})();
