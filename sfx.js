/* Âm thanh giao diện tổng hợp bằng Web Audio. Theo công tắc "Hiệu ứng"; chế độ tối trầm và vang hơn. */
(()=>{
let ctx=null,dry,echo;const last={};
const enabled=()=>document.documentElement.classList.contains('fx');
const dark=()=>document.documentElement.dataset.theme==='dark';
function audio(){
 if(!ctx){const A=window.AudioContext||window.webkitAudioContext;if(!A)return null;
  ctx=new A();dry=ctx.createGain();dry.connect(ctx.destination);
  /* đường vang: trễ ngắn, lặp lại và lọc bớt tiếng cao */
  echo=ctx.createGain();const delay=ctx.createDelay(),back=ctx.createGain(),low=ctx.createBiquadFilter();
  delay.delayTime.value=.13;back.gain.value=.35;low.type='lowpass';low.frequency.value=2200;
  echo.connect(delay);delay.connect(low);low.connect(back);back.connect(delay);low.connect(ctx.destination);
 }
 if(ctx.state==='suspended')ctx.resume();
 return ctx;
}
/* cooldown riêng cho từng loại để bấm nhanh không chồng tiếng */
function ready(kind,ms){const now=performance.now();if(now-(last[kind]||-1e9)<ms)return false;last[kind]=now;return true;}
function envelope(node,peak,start,length){
 const g=ctx.createGain();g.gain.setValueAtTime(.0001,start);g.gain.exponentialRampToValueAtTime(peak,start+.012);g.gain.exponentialRampToValueAtTime(.0001,start+length);
 node.connect(g);g.connect(dry);if(dark())g.connect(echo);
}
function tone(freq,peak,length,wait=0,type='sine'){
 const o=ctx.createOscillator(),t=ctx.currentTime+wait;o.type=type;o.frequency.value=freq*(dark()?.8:1);
 envelope(o,peak,t,length);o.start(t);o.stop(t+length+.02);
}
/* tiếng kiếm lướt: nhiễu dải cao quét nhanh lên */
function whoosh(){
 const t=ctx.currentTime,len=.24,buf=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*len),ctx.sampleRate),d=buf.getChannelData(0);
 for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 const src=ctx.createBufferSource(),f=ctx.createBiquadFilter(),k=dark()?.7:1;src.buffer=buf;f.type='bandpass';f.Q.value=3;
 f.frequency.setValueAtTime(2500*k,t);f.frequency.exponentialRampToValueAtTime(8000*k,t+len);
 src.connect(f);envelope(f,.09,t,len);src.start(t);
}
function play(kind){
 if(!enabled()||!audio())return;
 if(kind==='slash'){if(!ready(kind,280))return;whoosh();tone(1568,.045,.45,.09);tone(2349,.022,.35,.11);}
 else{if(!ready(kind,110))return;tone(1320,.035,.09);tone(2640,.012,.06);}
}
/* khai triển: tiếng trầm bung ra, lưỡi kiếm quét lên và chuỗi ngọc mở dần */
function deploy(){
 if(!enabled()||!audio()||!ready('deploy',320))return;
 const t=ctx.currentTime,o=ctx.createOscillator();
 o.frequency.setValueAtTime(170,t);o.frequency.exponentialRampToValueAtTime(48,t+.3);envelope(o,.16,t,.34);o.start(t);o.stop(t+.36);
 whoosh();
 [523,784,1175,1568,2349].forEach((f,i)=>tone(f,.032,.5,.05+i*.055,'triangle'));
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
 tone(NOTES[i],.022,.16);tone(NOTES[i]*2,.007,.1,.015);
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
 const nav=el&&!el.disabled&&el.matches('.side button:not(#fx-toggle),[data-t],.main .card button.primary');
 if(nav&&page!=='quiz'){opened=true;deploy();return;}
 /* mở màn: lần chạm đầu tiên; không gắn âm vào đáp án */
 if(!opened){opened=true;if(!e.target.closest('.option,input,textarea,select')){play('slash');return;}}
 if(!el||el.disabled||el.id==='vinyl')return;
 if(el.id==='theme-toggle'||el.id==='fx-toggle'){setTimeout(()=>play('tick'),120);return;}
 play('tick');
},true);
/* thẻ điểm: tick kim loại trầm; từ 8 điểm có thêm dư âm sáng */
const sfxFinish=finish;
finish=function(){
 if(!active)return;
 sfxFinish();
 const score=Number(records().at(-1)?.score);
 if(!enabled()||!audio())return;
 tone(392,.09,.22,0,'triangle');tone(1046,.03,.12,.01,'square');
 if(score>=8)[1319,1760,2637].forEach((f,i)=>tone(f,.045,.9,.25+i*.11));
};
})();
