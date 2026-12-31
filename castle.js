/* تجربه‌ی قدم‌زدن در قلعه
   محیط با هندسه‌های procedural ساخته شده تا پروژه بدون فایل مدل خارجی اجرا شود.
   برای واقع‌گرایی بیشتر می‌توان بعداً مدل‌های اختصاصی GLB جایگزین کرد. */
(() => {
  const $ = s => document.querySelector(s);
  const world = $('#castle-world'), gate = $('#gate'), welcome = $('#welcome-card');
  const enter = $('#enter'), startWalk = $('#start-walk'), exit = $('#castle-exit');
  const interact = $('#castle-interact'), interactLabel = $('#castle-interact-label');
  const useButton = $('#castle-use'), loading = $('#castle-loading');
  const audio = document.querySelector('audio');
  const welcomeLetter = $('#welcome-letter');
  if (welcomeLetter && typeof LETTER !== 'undefined') welcomeLetter.textContent = LETTER;
  if (!world) return;
  if (!window.THREE) {
    enter.addEventListener('click', () => {
      gate.classList.add('gone');
      if (audio) audio.play().catch(() => {});
      welcome.hidden = false;
    });
    startWalk.addEventListener('click', () => {
      welcome.hidden = true;
      const letter = $('#letter');
      if (letter) letter.scrollIntoView({behavior:'smooth'});
    });
    return;
  }

  let renderer, scene, camera, clock, raf, active = false, walking = false;
  let yaw = 0, pitch = 0, targetHotspot = null, doorLeft, doorRight;
  const velocity = new THREE.Vector3(), direction = new THREE.Vector3();
  const keys = { forward: 0, side: 0 };
  const hotspots = [];
  const roomLinks = [
    ['نامه‌ی عاشقانه', '#letter', 'کتابخانه‌ی قلعه'],
    ['خاطرات و عکس‌ها', '#gallery', 'اتاق خاطرات'],
    ['رؤیاهای مشترک', '#dreams', 'تالار رؤیاها'],
    ['دنیای جادویی', '#magic', 'اتاق اسرار'],
    ['آهنگ تو', '#music', 'اتاق موسیقی'],
    ['اسم‌های آینده', '#names', 'اتاق آینده'],
    ['بازی دونفره', '#game', 'اتاق بازی'],
    ['کپسول زمان', '#capsule', 'اتاق زمان'],
    ['پایان ماجراجویی', '#final', 'تالار قلب']
  ];

  function mat(color, roughness=.78, metalness=.05, emissive=0x000000) {
    return new THREE.MeshStandardMaterial({color, roughness, metalness, emissive, emissiveIntensity: emissive ? .28 : 0});
  }
  function box(parent, w,h,d, material,x,y,z) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);
    m.position.set(x,y,z); parent.add(m); return m;
  }
  function cylinder(parent, rt,rb,h,material,x,y,z, sides=12) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,sides),material);
    m.position.set(x,y,z); parent.add(m); return m;
  }
  function makeTorch(x,z) {
    const holder = new THREE.Group(); holder.position.set(x,2.3,z); scene.add(holder);
    cylinder(holder,.08,.12,.45,mat(0x46342a),0,0,0,8);
    const flame = new THREE.Mesh(new THREE.SphereGeometry(.13,12,10),new THREE.MeshBasicMaterial({color:0xffbd62}));
    flame.scale.set(.7,1.7,.7); flame.position.y=.34; holder.add(flame);
    const light = new THREE.PointLight(0xffa94e,1.7,8,2); light.position.y=.45; holder.add(light);
    return {flame,light};
  }
  function arch(parent,x,z,width=2.2,height=3.5,material) {
    box(parent,width,height-.5,.35,material,x, height/2,z);
    cylinder(parent,width*.5,width*.5,.38,material,x,height-.2,z,24).rotation.z=Math.PI/2;
  }
  function createWorld() {
    scene = new THREE.Scene(); scene.background = new THREE.Color(0x090b18);
    scene.fog = new THREE.FogExp2(0x090b18,.027);
    camera = new THREE.PerspectiveCamera(72,innerWidth/innerHeight,.08,90);
    camera.position.set(0,1.68,7);
    renderer = new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
    renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));
    renderer.setSize(innerWidth,innerHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    world.prepend(renderer.domElement);
    scene.add(new THREE.HemisphereLight(0x9ca8e8,0x241a2b,1.05));
    const moon = new THREE.DirectionalLight(0x9ca9ff,1.25); moon.position.set(-7,12,5); scene.add(moon);

    const stone = mat(0x34313e), trim = mat(0x66566a), floor = mat(0x24212c), wood = mat(0x38251e), gold = mat(0xb58a4b,.32,.65,0x39200a);
    // کف و سقف تالار اصلی
    box(scene,15,.5,48,floor,0,-.28,-15);
    box(scene,15,.45,48,stone,0,5.4,-15);
    // دیوارهای سنگی با ستون‌بندی تکرارشونده
    box(scene,.65,5.5,48,stone,-7.35,2.45,-15);
    box(scene,.65,5.5,48,stone,7.35,2.45,-15);
    for(let z=7;z>-39;z-=6){
      for(const x of [-6.95,6.95]){
        box(scene,.55,5.2,.7,trim,x,2.45,z);
        box(scene,.9,.35,.9,trim,x,4.95,z);
        box(scene,.9,.35,.9,trim,x,.25,z);
      }
      // قوس‌های عرضی و تیرهای سقف
      box(scene,14.2,.35,.5,trim,0,5.05,z);
    }
    // پنجره‌های بلند و نور سرد
    for(let z=2;z>-34;z-=12){
      for(const x of [-7.0,7.0]){
        const pane=box(scene,.08,2.3,1.25,mat(0x53618b,.25,.1,0x293b80),x,3.25,z);
        const glow=new THREE.PointLight(0x788fff,.65,5);glow.position.set(x*.88,3.2,z);scene.add(glow);
      }
    }
    // دروازه‌ی دو لنگه‌ی ورودی
    const doorPivotL=new THREE.Group(), doorPivotR=new THREE.Group();
    doorPivotL.position.set(-2.1,0,6.55);doorPivotR.position.set(2.1,0,6.55);
    scene.add(doorPivotL,doorPivotR);
    doorLeft=box(doorPivotL,2.1,4.2,.35,wood,1.05,2.1,0);
    doorRight=box(doorPivotR,2.1,4.2,.35,wood,-1.05,2.1,0);
    [doorLeft,doorRight].forEach((d,i)=>{
      for(let y=.55;y<4;y+=.7)box(d,1.8,.07,.08,gold,0,y-2.1,.22);
      for(let x=-.7;x<=.7;x+=1.4)box(d,.09,3.8,.09,gold,x,0,.22);
      const ring=new THREE.Mesh(new THREE.TorusGeometry(.24,.045,8,20),gold);
      ring.position.set(i===0?-.65:.65,0,.25);d.add(ring);
    });
    // سنگ‌کاری و برجک‌های اطراف در
    box(scene,1,5.2,.8,trim,-3.25,2.5,6.5);box(scene,1,5.2,.8,trim,3.25,2.5,6.5);
    for(const x of [-3.25,3.25]){
      cylinder(scene,.7,.8,1.2,trim,x,5.1,6.5,10);
      const roof=new THREE.Mesh(new THREE.ConeGeometry(.85,1.7,10),mat(0x29243c));roof.position.set(x,6.55,6.5);scene.add(roof);
    }
    // مشعل‌ها و ذرات نور
    for(let z=3;z>-37;z-=6){makeTorch(-6.65,z);makeTorch(6.65,z);}
    const dustGeo=new THREE.BufferGeometry(), dust=[];
    for(let i=0;i<350;i++)dust.push((Math.random()-.5)*13,Math.random()*5,(Math.random()-.5)*43-12);
    dustGeo.setAttribute('position',new THREE.Float32BufferAttribute(dust,3));
    const dustCloud=new THREE.Points(dustGeo,new THREE.PointsMaterial({color:0xe7c98a,size:.035,transparent:true,opacity:.55}));
    scene.add(dustCloud);

    // تابلوهای مقصد؛ هر مقصد به بخش اصلی سایت وصل است.
    roomLinks.forEach(([label,href,room],i)=>{
      const z=-3-i*4.2, side=i%2===0?-1:1, x=side*5.75;
      const plaque=new THREE.Group();plaque.position.set(x,1.85,z);scene.add(plaque);
      box(plaque,.12,1.55,2.15,trim,0,0,0);
      box(plaque,.1,1.3,1.9,mat(0x171523),side*.08,0,0);
      const orb=new THREE.Mesh(new THREE.SphereGeometry(.19,14,12),new THREE.MeshStandardMaterial({color:0xffd28b,emissive:0x9a5720,emissiveIntensity:1.1}));
      orb.position.set(side*.15,.53,.12);plaque.add(orb);
      const hit=new THREE.Mesh(new THREE.BoxGeometry(2.2,2.1,2.3),new THREE.MeshBasicMaterial({transparent:true,opacity:0}));
      hit.position.set(x,1.7,z);scene.add(hit);
      hotspots.push({mesh:hit,label,href,room,position:new THREE.Vector3(x,1.7,z)});
    });
    // راهنمای بصری در انتهای راهرو
    const endGlow=new THREE.PointLight(0x9b79ff,1.4,12);endGlow.position.set(0,3,-38);scene.add(endGlow);
    return {doorPivotL,doorPivotR,dustCloud};
  }

  const worldParts=createWorld();
  clock=new THREE.Clock();
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  function render(){
    raf=requestAnimationFrame(render);
    const dt=Math.min(clock.getDelta(),.04);
    if(active){
      if(walking){
        direction.set(0,0,0);
        direction.z=-keys.forward; direction.x=keys.side;
        if(direction.lengthSq()>0)direction.normalize();
        const sin=Math.sin(yaw),cos=Math.cos(yaw);
        velocity.x+=(direction.x*cos-direction.z*sin)*18*dt;
        velocity.z+=(direction.x*sin+direction.z*cos)*18*dt;
        velocity.multiplyScalar(Math.pow(.0008,dt));
        const nx=clamp(camera.position.x+velocity.x*dt,-5.8,5.8);
        const nz=clamp(camera.position.z+velocity.z*dt,-37.5,5.2);
        camera.position.set(nx,1.68,nz);
        camera.rotation.order='YXZ';camera.rotation.y=yaw;camera.rotation.x=pitch;
        const near=hotspots.find(h=>camera.position.distanceTo(h.position)<3.1);
        targetHotspot=near||null;
        interact.hidden=!near;
        if(near)interactLabel.textContent=`${near.room} · ${near.label}`;
      }
      worldParts.dustCloud.rotation.y+=dt*.012;
      renderer.render(scene,camera);
    }
  }
  render();

  function openGate(){
    if(active)return;
    active=true;world.hidden=false;world.style.zIndex='8';gate.classList.add('gone');
    setTimeout(()=>{world.style.zIndex='10';},1300);
    $('#mb').hidden=false;
    if(audio){audio.volume=.6;audio.play().catch(()=>{$('#mb').textContent='▶ پخش آهنگ';});}
    const start=performance.now(),duration=1900;
    function animateDoor(now){
      const p=Math.min(1,(now-start)/duration),ease=1-Math.pow(1-p,3);
      worldParts.doorPivotL.rotation.y=-1.22*ease;
      worldParts.doorPivotR.rotation.y=1.22*ease;
      if(p<1)requestAnimationFrame(animateDoor);
      else setTimeout(()=>{welcome.hidden=false;},350);
      renderer.render(scene,camera);
    }
    requestAnimationFrame(animateDoor);
  }
  enter.addEventListener('click',openGate);
  startWalk.addEventListener('click',()=>{welcome.hidden=true;world.hidden=false;walking=true;active=true;});
  exit.addEventListener('click',()=>{
    walking=false;active=false;world.hidden=true;interact.hidden=true;
    document.querySelector('nav').scrollIntoView({behavior:'smooth'});
  });
  function goToHotspot(){
    if(!targetHotspot)return;
    const href=targetHotspot.href;
    walking=false;active=false;world.hidden=true;interact.hidden=true;
    const section=$(href); if(section)section.scrollIntoView({behavior:'smooth'});
  }
  useButton.addEventListener('click',goToHotspot);
  // Touch joystick
  const stick=$('#castle-stick'),knob=$('#castle-stick-knob');
  let pointer=null,origin={x:0,y:0};
  stick.addEventListener('pointerdown',e=>{pointer=e.pointerId;stick.setPointerCapture(pointer);origin={x:e.clientX,y:e.clientY};});
  stick.addEventListener('pointermove',e=>{
    if(pointer!==e.pointerId)return;
    const dx=e.clientX-origin.x,dy=e.clientY-origin.y,mag=Math.hypot(dx,dy),scale=mag>38?38/mag:1;
    const x=dx*scale,y=dy*scale;knob.style.transform=`translate(${x}px,${y}px)`;
    keys.side=x/38;keys.forward=-y/38;
  });
  const stopStick=()=>{pointer=null;keys.forward=keys.side=0;knob.style.transform='translate(0,0)';};
  stick.addEventListener('pointerup',stopStick);stick.addEventListener('pointercancel',stopStick);stick.addEventListener('lostpointercapture',stopStick);
  // Swipe to look
  let lookId=null,lastX=0,lastY=0;
  renderer.domElement.addEventListener('pointerdown',e=>{if(!walking)return;lookId=e.pointerId;lastX=e.clientX;lastY=e.clientY;renderer.domElement.setPointerCapture(lookId);});
  renderer.domElement.addEventListener('pointermove',e=>{
    if(lookId!==e.pointerId||!walking)return;
    yaw-=(e.clientX-lastX)*.004;pitch=clamp(pitch-(e.clientY-lastY)*.003,-.85,.85);
    lastX=e.clientX;lastY=e.clientY;
  });
  const stopLook=()=>lookId=null;
  renderer.domElement.addEventListener('pointerup',stopLook);renderer.domElement.addEventListener('pointercancel',stopLook);
  // Keyboard fallback for desktop preview/testing
  addEventListener('keydown',e=>{
    if(e.key==='w'||e.key==='ArrowUp')keys.forward=1;
    if(e.key==='s'||e.key==='ArrowDown')keys.forward=-1;
    if(e.key==='a'||e.key==='ArrowLeft')keys.side=-1;
    if(e.key==='d'||e.key==='ArrowRight')keys.side=1;
    if(e.key==='e'||e.key==='Enter')goToHotspot();
  });
  addEventListener('keyup',e=>{
    if(['w','s','ArrowUp','ArrowDown'].includes(e.key))keys.forward=0;
    if(['a','d','ArrowLeft','ArrowRight'].includes(e.key))keys.side=0;
  });
  addEventListener('resize',()=>{
    if(!renderer)return;
    camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.setSize(innerWidth,innerHeight);
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden)keys.forward=keys.side=0;});
  loading.hidden=true;
})();
