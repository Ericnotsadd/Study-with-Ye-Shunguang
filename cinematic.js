/* Hai màn nghi thức: niêm phong đề khi Thi thật và khai điểm từ 9 trở lên. Nạp sau sfx.js. */
(()=>{
const SHOW_FROM=9;
/* tắt công tắc Hiệu ứng hoặc hệ máy yêu cầu giảm chuyển động thì bỏ qua */
const allowed=()=>document.documentElement.classList.contains('fx')&&!matchMedia('(prefers-reduced-motion:reduce)').matches;
const close=()=>document.querySelectorAll('.cine').forEach(x=>x.remove());
function mount(cls,html,life){
 close();
 const el=document.createElement('div');el.className='cine '+cls;el.innerHTML=html;document.body.append(el);
 setTimeout(()=>el.remove(),life);return el;
}

/* mây cuộn ánh kim trên mỗi cánh cửa */
const cloud='<svg viewBox="0 0 120 60" aria-hidden="true"><path d="M4 44h68c12 0 12-18 0-18-4-16-28-16-32-2-12-6-24 6-16 14m28-6c0-10 16-10 16 0s-12 8-10 2M48 52h64M14 56h24"/></svg>';
function sealCeremony(title){
 const wing=side=>'<div class="cine-wing '+side+'">'+cloud+cloud+cloud+'</div>';
 const scene=wing('left')+wing('right')+'<div class="cine-token"><small>Lệnh bài khai khảo</small><strong>'+esc(title)+'</strong><b>THI THẬT · ĐÃ NIÊM PHONG</b></div>';
 const el=mount('cine-seal','<div class="cine-half top" aria-hidden="true">'+scene+'</div><div class="cine-half bottom" aria-hidden="true">'+scene+'</div><i class="cine-slash"></i>',2300);
 el.setAttribute('role','status');el.setAttribute('aria-label','Thi thật, đề đã niêm phong');
 el.onclick=close;
}

/* vòng tám thanh kiếm quay quanh điểm số */
const blades=Array.from({length:8},(_,i)=>'<path transform="rotate('+i*45+' 100 100)" d="M100 4l5 14-3 24h6v4h-6v9h-4v-9h-6v-4h6l-3-24z"/>').join('');
function scoreReveal(score){
 const el=mount('cine-score','<div class="cine-stage"><svg class="cine-ring" viewBox="0 0 200 200" aria-hidden="true">'+blades+'<circle cx="100" cy="100" r="62"/><circle cx="100" cy="100" r="68" stroke-dasharray="3 7"/></svg><div class="cine-number">'+esc(score)+'</div></div><p>Khai điểm · Xuất sắc</p><button type="button">Xem bài làm</button>',7000);
 el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Điểm '+score+' trên 10');
 el.onclick=close;el.querySelector('button').focus({preventScroll:true});
}

const cineStart=start;
start=async function(mode){
 const before=active;
 await cineStart(mode);
 if(mode!=='exam'||!active||active===before||!allowed())return;
 /* bù lại thời gian chạy hiệu ứng để không mất giờ làm bài */
 if(active.end)active.end+=2000;
 sealCeremony(active.exam.title);window.sfxSeal?.();
};
const cineFinish=finish;
finish=function(){
 if(!active)return;
 close();
 cineFinish();
 const score=records().at(-1)?.score;
 if(Number(score)>=SHOW_FROM&&allowed()){scoreReveal(score);window.sfxJade?.();}
};
document.addEventListener('keydown',e=>{if(e.key==='Escape')close();});
/* rời trang giữa chừng thì gỡ ngay, không che cảnh báo giám sát */
document.addEventListener('visibilitychange',()=>{if(document.hidden)close();});
})();
