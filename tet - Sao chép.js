/* Trang Tết 2027: mở thẳng diễn đàn, thêm lời chào và chữ mờ trong ô nội dung */
const tetRender=render;
render=function(){
 tetRender();
 const main=root.querySelector('.main');
 if(main&&page!=='quiz'&&!main.querySelector('.tet-banner'))main.insertAdjacentHTML('afterbegin','<header class="tet-banner"><p>Xuân Đinh Mùi 2027</p><h2>Chúc mừng năm mới!</h2><span>Vạn sự như ý · Học hành tấn tới</span></header>');
};
new MutationObserver(()=>{const t=root.querySelector('form textarea');if(t&&page==='forum'&&!t.placeholder)t.placeholder='Hãy đăng chúc mừng năm mới nếu có thể!';}).observe(root,{childList:true,subtree:true});
if(user&&location.pathname.endsWith('tet.html'))page='forum';
/* lồng đèn và hoa rơi, ẩn khi đang làm bài */
const deco=document.createElement('div');deco.id='tet-deco';deco.setAttribute('aria-hidden','true');
deco.innerHTML='<i class="lantern l1">福</i><i class="lantern l2">春</i>'+Array.from({length:18},(_,i)=>'<i class="petal" style="left:'+(i*5.6+2)+'%;animation-duration:'+(8+i%6)+'s;animation-delay:-'+(i*1.7%11).toFixed(1)+'s">'+(i%2?'🌸':'🌼')+'</i>').join('');
document.body.append(deco);
new MutationObserver(()=>{deco.hidden=page==='quiz';}).observe(root,{childList:true});
