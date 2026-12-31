/* Âm lượng nhạc nền và hiệu ứng, nhớ lựa chọn trên từng máy. Nạp trước music.js và sfx.js. */
(()=>{
const KEY={music:'sg-vol-music',sfx:'sg-vol-sfx'},now={};
for(const k in KEY){let v=50;try{const s=localStorage.getItem(KEY[k]);if(s!==null&&s!==''&&Number.isFinite(+s))v=Math.min(100,Math.max(0,+s));}catch(e){}now[k]=v;}
window.soundLevel=k=>now[k];
/* iPhone, iPad bỏ qua việc gán audio.volume */
const probe=new Audio();probe.volume=.5;const fixed=probe.volume!==.5;
const row=(k,label)=>'<label><span>'+label+'</span><output>'+now[k]+'%</output><input type="range" min="0" max="100" step="5" value="'+now[k]+'" data-k="'+k+'"></label>';
/* settings.js gọi để đặt hai thanh kéo vào trang Cài đặt */
window.mountSoundControls=box=>{
 box.innerHTML=row('music','Nhạc nền')+row('sfx','Hiệu ứng')+(fixed?'<small>Máy này không cho web chỉnh độ lớn nhạc nền: kéo về 0 để tắt tiếng, còn độ lớn hãy chỉnh bằng nút âm lượng của máy.</small>':'');
 box.querySelectorAll('input').forEach(input=>{
  const k=input.dataset.k;
  input.oninput=()=>{
   now[k]=+input.value;input.previousElementSibling.textContent=now[k]+'%';
   try{localStorage.setItem(KEY[k],now[k]);}catch(e){}
   (k==='music'?window.applyMusicVolume:window.applySfxVolume)?.();
  };
  if(k==='sfx')input.onchange=()=>window.previewSfx?.();
 });
};
})();
