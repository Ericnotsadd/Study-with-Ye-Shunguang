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
let opened=false;
document.addEventListener('click',e=>{
 const el=e.target.closest('button,a,summary');
 const nav=el&&el.matches('.side button:not(#fx-toggle),[data-t]');
 /* mở màn: lần chạm đầu tiên; không gắn âm vào đáp án */
 if(!opened){opened=true;if(!e.target.closest('.option,input,textarea,select')){play('slash');return;}}
 if(!el||el.disabled||el.id==='vinyl')return;
 if(el.id==='theme-toggle'||el.id==='fx-toggle'){setTimeout(()=>play('tick'),120);return;}
 play(nav?'slash':'tick');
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
