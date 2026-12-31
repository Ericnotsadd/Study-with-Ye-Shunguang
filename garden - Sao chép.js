/* Ảnh trang chủ chọn ngẫu nhiên mỗi lần mở web. */
const HERO_IMAGES=[0,1,3,4,5,6,7,8].map(i=>'assets/background-'+i+'.png');
let lastHero=null;try{lastHero=localStorage.getItem('sg-hero');}catch(e){}
/* không lặp lại ảnh của lần mở trước */
const heroPool=HERO_IMAGES.filter(u=>u!==lastHero),heroImage=heroPool[Math.floor(Math.random()*heroPool.length)];
try{localStorage.setItem('sg-hero',heroImage);}catch(e){}
document.documentElement.style.setProperty('--hero-image','url("'+new URL(heroImage,location.href).href+'")');
/* điện thoại: khung ảnh chào theo đúng tỉ lệ ảnh để không bị cắt */
for(const [name,url] of [['--hero-ratio',heroImage],['--hero-ratio-dark','assets/background-5.png']]){
 const img=new Image();img.onload=()=>document.documentElement.style.setProperty(name,Math.max(1,img.naturalWidth/img.naturalHeight));img.src=url;
}
