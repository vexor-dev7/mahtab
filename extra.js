// موسیقی پس‌زمینه: تلاش برای پخش خودکار؛ اگر مرورگر اجازه ندهد، با اولین تعامل شروع می‌شود.
const audio=$('#song'),musicButton=$('#mb');
audio.volume=.55;
const playMusic=()=>audio.play().catch(()=>{});
const syncMusicButton=()=>{
  const playing=!audio.paused;
  musicButton.textContent=playing?'Ⅱ':'▶';
  musicButton.setAttribute('aria-label',playing?'توقف موسیقی':'پخش موسیقی');
};
musicButton.addEventListener('click',()=>audio.paused?playMusic():audio.pause());
audio.addEventListener('play',syncMusicButton);
audio.addEventListener('pause',syncMusicButton);
playMusic();
['pointerdown','keydown','touchstart'].forEach(type=>addEventListener(type,()=>{
  if(audio.paused)playMusic();
},{once:true,passive:true}));

// صحنه‌های سه‌بعدی تزئینی، بدون راهرو، کنترل بازیکن، مأموریت یا امتیاز.
function createStage(selector,height,cameraDistance,build){
  const host=$(selector);
  if(!host||!window.THREE)return null;
  try{
    const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.7));
    renderer.outputEncoding=THREE.sRGBEncoding;
    renderer.toneMapping=THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure=1.15;
    const scene=new THREE.Scene();
    const camera=new THREE.PerspectiveCamera(36,1,.1,100);
    camera.position.set(0,0,cameraDistance);
    scene.add(new THREE.HemisphereLight(0xded4ff,0x171024,1.15));
    const key=new THREE.DirectionalLight(0xffe3bd,2.4);key.position.set(4,5,7);scene.add(key);
    const rim=new THREE.PointLight(0xf28cba,2.2,30);rim.position.set(-4,1,3);scene.add(rim);
    const fill=new THREE.PointLight(0x9585ff,1.5,30);fill.position.set(4,-3,2);scene.add(fill);
    const group=new THREE.Group();scene.add(group);
    const animate=build(group,scene)||(()=>{});
    host.replaceChildren(renderer.domElement);
    const resize=()=>{
      const width=Math.max(1,host.clientWidth),actualHeight=Math.max(1,host.clientHeight||height);
      renderer.setSize(width,actualHeight,false);
      camera.aspect=width/actualHeight;camera.updateProjectionMatrix();
    };
    resize();
    const observer=new ResizeObserver(resize);observer.observe(host);
    let visible=true;
    const intersection=new IntersectionObserver(([entry])=>visible=entry.isIntersecting,{rootMargin:'100px'});
    intersection.observe(host);
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    let frame=0;
    const render=time=>{
      frame=requestAnimationFrame(render);
      if(!visible)return;
      if(!reduced)animate(time*.001);
      renderer.render(scene,camera);
    };
    frame=requestAnimationFrame(render);
    return {group,scene,camera,renderer,resize,dispose:()=>{cancelAnimationFrame(frame);observer.disconnect();intersection.disconnect();renderer.dispose();}};
  }catch(error){console.warn('3D scene unavailable:',error);return null;}
}
const standard=(color,metalness=.55,roughness=.25)=>new THREE.MeshStandardMaterial({color,metalness,roughness,emissive:color,emissiveIntensity:.1});
function makeHeart(){
  const shape=new THREE.Shape();
  shape.moveTo(0,1.1);shape.bezierCurveTo(0,2.1,-2.1,2.4,-2.1,.5);shape.bezierCurveTo(-2.1,-.8,-.7,-1.8,0,-2.35);shape.bezierCurveTo(.7,-1.8,2.1,-.8,2.1,.5);shape.bezierCurveTo(2.1,2.4,0,2.1,0,1.1);
  const geometry=new THREE.ExtrudeGeometry(shape,{depth:.72,bevelEnabled:true,bevelSegments:10,steps:1,bevelSize:.2,bevelThickness:.2,curveSegments:48});
  geometry.center();return geometry;
}
const heartGeometry=makeHeart();

createStage('#hero3d',560,11,(group)=>{
  const heart=new THREE.Mesh(heartGeometry,new THREE.MeshPhysicalMaterial({color:0xe77da9,metalness:.32,roughness:.16,clearcoat:1,clearcoatRoughness:.08,emissive:0x4a102c,emissiveIntensity:.42}));
  heart.scale.setScalar(1.3);group.add(heart);
  const ringGold=standard(0xe8c58d,.85,.18),ringLilac=standard(0xb9a2ed,.8,.22);
  const rings=[];
  for(let i=0;i<4;i++){
    const ring=new THREE.Mesh(new THREE.TorusGeometry(3.15+i*.32,.018+(i%2)*.009,10,160),i%2?ringLilac:ringGold);
    ring.rotation.set(.75+i*.42,.35+i*.61,.2+i*.3);group.add(ring);rings.push(ring);
  }
  const halo=new THREE.Mesh(new THREE.SphereGeometry(2.45,48,48),new THREE.MeshBasicMaterial({color:0xd58bbd,transparent:true,opacity:.045}));group.add(halo);
  const dust=new THREE.Group();
  for(let i=0;i<125;i++){
    const radius=2.7+Math.random()*3.3,angle=Math.random()*Math.PI*2;
    const dot=new THREE.Mesh(new THREE.SphereGeometry(.012+Math.random()*.018,8,8),new THREE.MeshBasicMaterial({color:i%5===0?0xffd99b:0xd9c9ff,transparent:true,opacity:.65+Math.random()*.3}));
    dot.position.set(Math.cos(angle)*radius,(Math.random()-.5)*6,Math.sin(angle)*radius*.55);dust.add(dot);
  }
  group.add(dust);
  return time=>{
    heart.rotation.y=Math.sin(time*.42)*.22;heart.rotation.x=Math.sin(time*.34)*.07;
    rings.forEach((ring,index)=>{ring.rotation.z=time*(.055+index*.018);ring.rotation.x+=Math.sin(time*.18+index)*.0005;});
    dust.rotation.y=time*.018;halo.scale.setScalar(1+Math.sin(time*.8)*.025);
  };
});

const dreamStage=createStage('#dream3d',330,9,(group)=>{
  const halo=new THREE.Mesh(new THREE.TorusGeometry(2.55,.025,12,160),standard(0xcbb9ff,.8,.2));halo.rotation.x=1.08;group.add(halo);
  const orb=new THREE.Mesh(new THREE.IcosahedronGeometry(1.45,4),new THREE.MeshPhysicalMaterial({color:0xa78bdf,metalness:.42,roughness:.13,transmission:.16,thickness:.6,clearcoat:1,emissive:0x271b50,emissiveIntensity:.2}));group.add(orb);
  const inner=new THREE.Mesh(new THREE.IcosahedronGeometry(.72,2),new THREE.MeshBasicMaterial({color:0xf4c9e3,wireframe:true,transparent:true,opacity:.22}));group.add(inner);
  const satellites=[];
  for(let i=0;i<11;i++){
    const bead=new THREE.Mesh(new THREE.SphereGeometry(.065+(i%3)*.018,16,16),standard(i%2?0xffd99b:0xff9ecb,.65,.2));
    const angle=i/11*Math.PI*2;bead.position.set(Math.cos(angle)*3.1,Math.sin(angle)*1.5,Math.sin(angle*2)*.65);group.add(bead);satellites.push({bead,angle});
  }
  const starGeometry=new THREE.BufferGeometry();
  const points=[];for(let i=0;i<55;i++){points.push((Math.random()-.5)*8,(Math.random()-.5)*5,(Math.random()-.5)*3)}
  starGeometry.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  group.add(new THREE.Points(starGeometry,new THREE.PointsMaterial({color:0xf4d8ad,size:.025,transparent:true,opacity:.6})));
  return time=>{
    orb.rotation.y=time*.12;orb.rotation.x=time*.07;inner.rotation.y=-time*.18;inner.rotation.x=time*.1;halo.rotation.z=time*.09;
    satellites.forEach(({bead,angle},index)=>{bead.position.y=Math.sin(time*.45+angle)*1.5;bead.position.x=Math.cos(angle+time*.04)*3.1;});
  };
});
window.showDream3D=index=>{
  if(!dreamStage)return;
  const palette=[0x6fa9d8,0xffc17a,0xff9fba,0xd6b5ff,0x8bc9b2,0xe7c58e,0x9c8be8,0xf28db0,0x8cb9dc,0xa6c88a];
  const orb=dreamStage.group.children.find(item=>item.geometry?.type==='IcosahedronGeometry'&&item.geometry.parameters?.detail===4);
  if(orb){orb.material.color.setHex(palette[index%palette.length]);orb.material.emissive.setHex(palette[index%palette.length]).multiplyScalar(.12);}
};

createStage('#heart',300,10,(group)=>{
  const heart=new THREE.Mesh(heartGeometry,new THREE.MeshPhysicalMaterial({color:0xff83ae,metalness:.36,roughness:.14,clearcoat:1,clearcoatRoughness:.08,emissive:0x4c102d,emissiveIntensity:.45}));
  heart.scale.setScalar(1.24);group.add(heart);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(3,.018,8,140),standard(0xd8b982,.85,.2));ring.rotation.x=1.2;group.add(ring);
  return time=>{heart.rotation.y=Math.sin(time*.38)*.23;heart.rotation.z=Math.sin(time*.3)*.035;ring.rotation.z=time*.07;};
});
