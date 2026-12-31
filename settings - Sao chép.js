/* Mục Cài đặt: gộp hiệu ứng, âm lượng và hồ sơ. Nạp sau cùng để bọc trang Hồ sơ đã có. */
const settingsBase=profilePage;
profilePage=function(box){
 settingsBase(box);
 const title=box.querySelector('h1');title.textContent='Cài đặt';
 title.insertAdjacentHTML('afterend','<section class="card settings"><h2>Hiệu ứng và âm thanh</h2><button type="button" id="fx-toggle" onclick="fxToggle()">Hiệu ứng: '+(fxOn?'Bật':'Tắt')+'</button><small data-fx'+(fxOn?' hidden':'')+'>Đang tắt hiệu ứng nên không có tiếng hiệu ứng.</small><div data-sound></div></section><h2>Hồ sơ</h2>');
 mountSoundControls(box.querySelector('[data-sound]'));
};
/* mở thẳng vào trang này thì vẽ lại để có đủ phần mới */
if(page==='profile')render();
