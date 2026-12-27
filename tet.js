/* Trang Tết 2027: mở thẳng diễn đàn, thêm lời chào và chữ mờ trong ô nội dung */
const tetRender=render;
render=function(){
 tetRender();
 const main=root.querySelector('.main');
 if(main&&page!=='quiz'&&!main.querySelector('.tet-banner'))main.insertAdjacentHTML('afterbegin','<header class="tet-banner"><p>Xuân Đinh Mùi 2027</p><h2>Chúc mừng năm mới!</h2><span>Vạn sự như ý · Học hành tấn tới</span></header>');
};
new MutationObserver(()=>{const t=root.querySelector('form textarea');if(t&&page==='forum'&&!t.placeholder)t.placeholder='Hãy đăng chúc mừng năm mới nếu có thể!';}).observe(root,{childList:true,subtree:true});
if(user)page='forum';
