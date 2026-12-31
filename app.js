const $=selector=>document.querySelector(selector);
const el=(tag,props)=>Object.assign(document.createElement(tag),props);
const load=key=>{try{return localStorage.getItem(key)||""}catch{return""}};
const save=(key,value)=>{try{localStorage.setItem(key,value);return true}catch{return false}};

// پس‌زمینه‌ی ستاره‌ای فقط برای ایجاد عمق بصری است و هیچ تعامل بازی‌گونه‌ای ندارد.
for(let i=0;i<105;i++){
  const star=el('i');
  star.style.cssText=`top:${Math.random()*100}%;left:${Math.random()*100}%;animation-delay:${Math.random()*4}s`;
  $('#stars').append(star);
}

$('#paper').textContent=LETTER;
$('#open').addEventListener('click',()=>{$('#paper').hidden=false;$('#open').hidden=true;});

let currentPhoto=0;
const showPhoto=index=>{
  currentPhoto=(index+PHOTOS.length)%PHOTOS.length;
  $('#view img').src=PHOTOS[currentPhoto].src;
  $('#cp').textContent=PHOTOS[currentPhoto].caption||'یک قاب از دنیای ما';
  $('#view').hidden=false;
};
PHOTOS.forEach((photo,index)=>{
  const button=el('button',{type:'button',ariaLabel:`نمایش عکس ${index+1}`});
  button.append(el('img',{src:photo.src,alt:photo.caption||`عکس ${index+1} از مهتاب`,loading:'lazy'}));
  button.addEventListener('click',()=>showPhoto(index));
  $('#grid').append(button);
});
$('#view').querySelectorAll('[data-d]').forEach(button=>button.addEventListener('click',()=>{
  const direction=Number(button.dataset.d);
  if(direction===0)$('#view').hidden=true;else showPhoto(currentPhoto+direction);
}));
addEventListener('keydown',event=>{
  if(event.key==='Escape')$('#view').hidden=true;
  if(!$('#view').hidden&&event.key==='ArrowLeft')showPhoto(currentPhoto+1);
  if(!$('#view').hidden&&event.key==='ArrowRight')showPhoto(currentPhoto-1);
});

DREAMS.forEach(([icon,title,description],index)=>{
  const button=el('button',{type:'button'});
  button.innerHTML=`<strong>${icon} ${title}</strong><small>${description}</small>`;
  button.addEventListener('click',()=>{
    $('#dreamNote').textContent=description;
    $('#dreamList').querySelectorAll('button').forEach(item=>item.classList.remove('selected'));
    button.classList.add('selected');
    window.showDream3D?.(index);
  });
  $('#dreamList').append(button);
});

$('#cap').addEventListener('click',()=>{
  $('#capText').textContent=CAPSULE;
  $('#capText').hidden=false;
  $('.capsule-shell').style.transform='translateY(-8px) rotate(-24deg)';
  $('.capsule-core').style.transform='scale(1.18)';
});
$('#note').value=load('future-note');
$('#note').addEventListener('input',event=>save('future-note',event.target.value));

// لینک بخش جاری در نوار بالا به‌آرامی مشخص می‌شود.
if('IntersectionObserver' in window){
  const sections=[...document.querySelectorAll('main section[id]')];
  const links=[...document.querySelectorAll('.nav-links a')];
  const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{
    if(entry.isIntersecting){
      links.forEach(link=>link.classList.toggle('is-active',link.getAttribute('href')===`#${entry.target.id}`));
    }
  }),{rootMargin:'-35% 0px -55% 0px'});
  sections.forEach(section=>observer.observe(section));
}
