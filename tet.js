/* Trang Tết 2027: mở thẳng diễn đàn, thêm lời chào và chữ mờ trong ô nội dung */
const tetRender=render;
render=function(){
 tetRender();
 const main=root.querySelector('.main');
 if(main&&page!=='quiz'&&!main.querySelector('.tet-banner'))main.insertAdjacentHTML('afterbegin','<header class="tet-banner"><p>Xuân Đinh Mùi 2027</p><h2>Chúc mừng năm mới!</h2><span>Vạn sự như ý · Học hành tấn tới</span></header>');
};
new MutationObserver(()=>{const t=root.querySelector('form textarea');if(t&&page==='forum'&&!t.placeholder)t.placeholder='Hãy đăng chúc mừng năm mới nếu có thể!';}).observe(root,{childList:true,subtree:true});
if(user&&location.pathname.endsWith('tet.html'))page='forum';
/* hai lồng đèn lớn, cùng vài đèn giấy và đốm sáng trôi chậm dọc rìa trang chủ; ẩn khi đang làm bài */
const deco=document.createElement('div');deco.id='tet-deco';deco.setAttribute('aria-hidden','true');
/* [bên, loại, cách mép px, rộng px, giây một vòng, lệch pha giây, độ mờ] */
const LAMPS=[['l','paper',10,22,34,-4,.6],['r','paper',14,26,38,-19,.6],['l','glim',34,16,27,-15,.75],['r','glim',40,14,31,-6,.75],
 ['l','paper',46,16,44,-29,.45],['r','paper',4,18,41,-33,.45],['l','glim',6,12,36,-24,.7],['r','glim',22,18,29,-22,.7]];
deco.innerHTML='<i class="lantern l1">福</i><i class="lantern l2">春</i><span class="edge-lamps">'+LAMPS.map(([side,kind,x,w,t,d,o])=>'<i class="edge-lamp '+side+' '+kind+'" style="--x:'+x+'px;--w:'+w+'px;--t:'+t+'s;--d:'+d+'s;--o:'+o+'"></i>').join('')+'</span>';
document.body.append(deco);
const lamps=deco.querySelector('.edge-lamps');
/* rìa trái tính từ mép menu, kể cả khi menu được thu gọn */
const edges=new ResizeObserver(([entry])=>{deco.style.setProperty('--edge-left',Math.max(0,entry.target.getBoundingClientRect().left)+'px');});
const syncDeco=()=>{
 deco.hidden=page==='quiz';lamps.hidden=page!=='home'||!user;
 edges.disconnect();const main=root.querySelector('.shell>.main');if(main)edges.observe(main);
};
new MutationObserver(syncDeco).observe(root,{childList:true});syncDeco();
