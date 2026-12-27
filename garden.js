/* Ảnh trang chủ chọn ngẫu nhiên mỗi lần mở web; thêm cây vào lời chúc ở trang chủ. */
const HERO_IMAGES=[0,1,2,3,4].map(i=>'assets/background-'+i+'.png');
let lastHero=null;try{lastHero=localStorage.getItem('sg-hero');}catch(e){}
/* không lặp lại ảnh của lần mở trước */
const heroPool=HERO_IMAGES.filter(u=>u!==lastHero),heroImage=heroPool[Math.floor(Math.random()*heroPool.length)];
try{localStorage.setItem('sg-hero',heroImage);}catch(e){}
document.documentElement.style.setProperty('--hero-image','url("'+new URL(heroImage,location.href).href+'")');
const gardenRender=render;
render=function(){
 gardenRender();
 root.querySelector('.tet-banner')?.classList.toggle('garden',page==='home');
};
