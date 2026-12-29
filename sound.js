/* Bảng chỉnh âm lượng nhạc nền và hiệu ứng, nhớ lựa chọn trên từng máy. Nạp trước music.js và sfx.js. */
(()=>{
const KEY={music:'sg-vol-music',sfx:'sg-vol-sfx'},now={};
for(const k in KEY){let v=50;try{const s=localStorage.getItem(KEY[k]);if(s!==null&&s!==''&&Number.isFinite(+s))v=Math.min(100,Math.max(0,+s));}catch(e){}now[k]=v;}
window.soundLevel=k=>now[k];
/* iPhone, iPad bỏ qua việc gán audio.volume */
const probe=new Audio();probe.volume=.5;const fixed=probe.volume!==.5;
const row=(k,label)=>'<label><span>'+label+'</span><output>'+now[k]+'%</output><input type="range" min="0" max="100" step="5" value="'+now[k]+'" data-k="'+k+'"></label>';
document.body.insertAdjacentHTML('beforeend','<button type="button" id="sound-btn" aria-label="Chỉnh âm lượng" title="Chỉnh âm lượng" aria-expanded="false">🔊</button>'+
 '<section id="sound-panel" class="card" hidden aria-label="Âm lượng"><strong>Âm lượng</strong>'+row('music','Nhạc nền')+row('sfx','Hiệu ứng')+
 (fixed?'<small>Máy này không cho web chỉnh độ lớn nhạc nền: kéo về 0 để tắt tiếng, còn độ lớn hãy chỉnh bằng nút âm lượng của máy.</small>':'')+
 '<small data-fx hidden>Hiệu ứng đang tắt nên chưa có tiếng. Bật công tắc "Hiệu ứng" để nghe.</small></section>');
const btn=document.querySelector('#sound-btn'),panel=document.querySelector('#sound-panel');
const open=on=>{panel.hidden=!on;btn.setAttribute('aria-expanded',on);panel.querySelector('[data-fx]').hidden=document.documentElement.classList.contains('fx');};
btn.onclick=()=>open(panel.hidden);
document.addEventListener('pointerdown',e=>{if(!panel.hidden&&!panel.contains(e.target)&&e.target!==btn)open(false);});
document.addEventListener('keydown',e=>{if(e.key==='Escape')open(false);});
panel.querySelectorAll('input').forEach(input=>{
 const k=input.dataset.k;
 input.oninput=()=>{
  now[k]=+input.value;input.previousElementSibling.textContent=now[k]+'%';
  try{localStorage.setItem(KEY[k],now[k]);}catch(e){}
  (k==='music'?window.applyMusicVolume:window.applySfxVolume)?.();
 };
 if(k==='sfx')input.onchange=()=>window.previewSfx?.();
});
})();
