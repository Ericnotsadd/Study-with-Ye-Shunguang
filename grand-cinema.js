/* Shunguang Live · Grand Ceremony V3
   Standalone cinematic layer. Keeps the existing app, exam timer and scoring intact. */
(()=>{
'use strict';
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const enabled=()=>document.documentElement.classList.contains('fx')&&!reduced();
const volume=()=>Math.max(0,Math.min(1,(window.soundLevel?.('sfx')??55)/100));
let scene=null, sceneTimer=0, sceneDeadline=0, sceneRemaining=0, audioCtx=null, master=null, hushTimer=0;
const ADMIN_MS=9200, GUEST_MS=4700, EXAM_MS=4600, PRACTICE_MS=2900;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function audio(){
 if(!enabled()||volume()<=0)return null;
 try{
  const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;
  if(!audioCtx){audioCtx=new C();master=audioCtx.createGain();master.gain.value=volume()*.72;master.connect(audioCtx.destination);}
  if(audioCtx.state==='suspended')audioCtx.resume();master.gain.setTargetAtTime(volume()*.72,audioCtx.currentTime,.035);return audioCtx;
 }catch(_){return null;}
}
function env(node,peak,start,duration,tail=0){const g=audioCtx.createGain();g.gain.setValueAtTime(.0001,start);g.gain.exponentialRampToValueAtTime(Math.max(.0002,peak),start+.025);g.gain.exponentialRampToValueAtTime(.0001,start+duration);node.connect(g);g.connect(master);if(tail)g.connect(audioCtx.destination);return g;}
function boom(at=0,p=.5,len=1.5){const c=audio();if(!c)return;const t=c.currentTime+at,o=c.createOscillator();o.type='sine';o.frequency.setValueAtTime(105,t);o.frequency.exponentialRampToValueAtTime( thirty(),t+len);env(o,p*volume(),t,len);o.start(t);o.stop(t+len+.03);}
function thirty(){return 31;}
function bell(freq,at=0,p=.12,len=1.8){const c=audio();if(!c)return;const t=c.currentTime+at;[1,2.01,3.93].forEach((m,i)=>{const o=c.createOscillator();o.type='sine';o.frequency.value=freq*m;env(o,p*volume()/(i+1),t,len/(1+i*.22));o.start(t);o.stop(t+len+.04);});}
function sweep(at=0,len=.8,p=.18,from=180,to=6500){const c=audio();if(!c)return;const t=c.currentTime+at,n=Math.max(1,Math.floor(c.sampleRate*len)),b=c.createBuffer(1,n,c.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;const s=c.createBufferSource(),f=c.createBiquadFilter();s.buffer=b;f.type='bandpass';f.Q.value=.8;f.frequency.setValueAtTime(from,t);f.frequency.exponentialRampToValueAtTime(to,t+len);const g=env(f,p*volume(),t,len);s.connect(f);s.start(t);s.stop(t+len+.03);}
function brass(at=0,len=2,p=.08){const c=audio();if(!c)return;const t=c.currentTime+at;[98,147,196,294].forEach((f,i)=>{const o=c.createOscillator();o.type='sawtooth';o.frequency.value=f;o.detune.value=i%2?5:-5;const filter=c.createBiquadFilter();filter.type='lowpass';filter.frequency.setValueAtTime(420,t);filter.frequency.exponentialRampToValueAtTime(2400,t+len*.45);o.connect(filter);env(filter,p*volume()/(i+1),t,len);o.start(t);o.stop(t+len+.04);});}
function loginSound(admin){
 if(!audio())return;
 const beats=admin?[0,.62,1.25,1.82,2.55,3.12,3.72,4.36,5.02]:[0,.55,1.15];
 beats.forEach((t,i)=>boom(t,admin?.28:.13,.7));
 sweep(.08,admin?2.1:1.1,.13,220,4200);
 if(admin){boom(2.2,.82,2.1);sweep(2.18,1.5,.35,9000,45);brass(2.45,3.8,.12);[392,523,659,784,1046,1318].forEach((f,i)=>bell(f,3.4+i*.22,.075,2.5));boom(6.2,.55,2.4);sweep(6.25,1.4,.2,700,9000);}
 else{boom(1.15,.32,1.2);bell(740,1.3,.12,1.7);bell(988,1.72,.1,1.6);}
}
function examSound(){if(!audio())return;[0,.42,.78].forEach((t,i)=>boom(t,.24+i*.06,.55));sweep(.9,.75,.28,8000,80);boom(1.05,.78,2);brass(1.12,1.65,.1);bell(587,1.35,.08,1.2);}
function practiceSound(){if(!audio())return;sweep(0,.48,.15,500,7200);boom(.2,.22,.65);bell(880,.85,.075,1.2);bell(1175,1.1,.06,1.1);}
function clearScene(){clearTimeout(sceneTimer);sceneTimer=0;sceneRemaining=0;sceneDeadline=0;if(scene){scene.remove();scene=null;}clearTimeout(hushTimer);window.hushMusic?.(false);}
function makeScene(kind,{name='',admin=false,title=''}={}){
 clearScene();const el=document.createElement('section');el.className='grand-scene grand-'+kind+(kind==='login'&&admin?' admin':'');el.setAttribute('aria-hidden','true');
 const count=kind==='login'?(admin?84:38):kind==='exam'?52:26;
 const sparks=Array.from({length:count},(_,i)=>`<i style="--x:${(Math.random()*100).toFixed(1)}%;--y:${(Math.random()*100).toFixed(1)}%;--delay:${(Math.random()*1.8).toFixed(2)}s;--drift:${(Math.random()*150-75).toFixed(0)}px"></i>`).join('');
 const label=kind==='login'?(admin?'TÔNG CHỦ · LỆNH BÀI KHAI MÔN':'MÔN ĐỒ · NHẬP TỊCH'):kind==='exam'?'THI THẬT · NGHI THỨC NIÊM PHONG':'LUYỆN TẬP · KHỞI ĐỘNG';
 const headline=kind==='login'?esc(name):kind==='exam'?esc(title):'Khai cuộc';
 el.innerHTML=`<div class="gc-vignette"></div><div class="gc-mountain gc-m1"></div><div class="gc-mountain gc-m2"></div><div class="gc-mountain gc-m3"></div><div class="gc-sun"></div><div class="gc-gate"><i></i><i></i></div><div class="gc-sigil"><b></b><i></i><i></i><i></i><i></i></div><div class="gc-particles">${sparks}</div><div class="gc-shock gc-shock-a"></div><div class="gc-shock gc-shock-b"></div><div class="gc-blade"></div><div class="gc-title"><small>${label}</small><strong>${headline}</strong><em>${kind==='login'?(admin?'VÂN QUY SƠN · KHAI ẤN NGỰ LỆNH':'SƠN MÔN ĐÃ MỞ · MỜI NHẬP HỌC'):kind==='exam'?'Đề thi đã mở · Tâm trí quy nhất':'Sẵn sàng bước vào thử thách'}</em><b>${kind==='login'?(admin?'御':'入'):'✦'}</b></div><div class="gc-bottomline"></div><button class="gc-skip" type="button">Bỏ qua hiệu ứng</button>`;
 document.body.append(el);scene=el;el.querySelector('.gc-skip').onclick=e=>{e.stopPropagation();clearScene();};
 const duration=kind==='login'?(admin?ADMIN_MS:GUEST_MS):kind==='exam'?EXAM_MS:PRACTICE_MS;
 sceneRemaining=duration;sceneDeadline=Date.now()+duration;
 sceneTimer=setTimeout(clearScene,duration);return duration;
}
function celebrate(name,admin){if(!enabled())return;const ms=makeScene('login',{name,admin});loginSound(admin);window.hushMusic?.(true,ms);}
/* Attach to the existing login form without changing its validation or persistence. */
function attachLogin(){const form=document.querySelector('.login-form');if(!form||form.dataset.grandCine)return;const original=form.onsubmit;if(typeof original!=='function')return;form.dataset.grandCine='1';form.onsubmit=async function(e){e.preventDefault();if(form.dataset.grandBusy)return;form.dataset.grandBusy='1';const field=form.elements.namedItem('name');const submittedName=field?.value?.trim()||'';try{await original.call(form,e);if(typeof user!=='undefined'&&user&&!form.isConnected)celebrate(user,user===CONFIG.ADMIN);else if(submittedName&&!form.isConnected)celebrate(submittedName,submittedName===CONFIG.ADMIN);}finally{delete form.dataset.grandBusy;}};}
const oldLogin=window.login;if(typeof oldLogin==='function'){window.login=function(){oldLogin();attachLogin();};}attachLogin();
/* start() is preserved. Exam time is compensated for the cinematic intro. */
const oldStart=window.start;if(typeof oldStart==='function'){window.start=async function(mode){const before=typeof active!=='undefined'?active:null;await oldStart(mode);if(typeof active==='undefined'||!active||active===before)return;if(!enabled())return;const duration=mode==='exam'?EXAM_MS:PRACTICE_MS;if(mode==='exam'){if(active.end)active.end+=duration;makeScene('exam',{title:active.exam?.title||'Bài thi'});examSound();window.hushMusic?.(true,duration);}else{makeScene('practice');practiceSound();}};}
const oldStop=window.stop;if(typeof oldStop==='function')window.stop=function(){clearScene();return oldStop();};
const oldFinish=window.finish;if(typeof oldFinish==='function')window.finish=function(){clearScene();return oldFinish();};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&scene)clearScene();});
document.addEventListener('visibilitychange',()=>{
 if(!scene)return;
 if(document.hidden){
  clearTimeout(sceneTimer);sceneTimer=0;
  sceneRemaining=Math.max(0,sceneDeadline-Date.now());
 }else if(!sceneTimer){
  sceneDeadline=Date.now()+sceneRemaining;
  sceneTimer=setTimeout(clearScene,sceneRemaining);
 }
});
window.grandCinemaPreview=(kind='admin')=>{if(!enabled())return;const admin=kind==='admin';makeScene(kind==='exam'?'exam':kind==='practice'?'practice':'login',{name:admin?'Nguyễn Tuấn Dũng':'Môn đồ',admin,title:'Khảo thí Yunkui Summit'});if(kind==='admin'||kind==='guest')loginSound(admin);else if(kind==='exam')examSound();else practiceSound();};
})();
