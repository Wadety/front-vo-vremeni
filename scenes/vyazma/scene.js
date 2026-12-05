import * as T from 'three';
import { wireControls, wireMapBack, travel } from '../controls.js';
import { overcastSky } from '../surfaces.js';
import { loadModels } from '../models.js';
import { plantForest } from './forest.js?v=vyazma-autumn';

const stage=document.querySelector('#stage');
const status=document.querySelector('#status');
const checkpointDate=document.querySelector('#checkpointDate');
const checkpointText=document.querySelector('#checkpointText');
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
wireMapBack();

const stops=[
  ['30 сентября 1941','Началось немецкое наступление на брянском направлении. С этой даты отсчитывают битву за Москву.'],
  ['2 октября 1941','Немецкие войска перешли в наступление на вяземском направлении.'],
  ['6–7 октября 1941','Крупные силы советских войск оказались в окружении под Вязьмой. Оборону на подходах к Москве пришлось срочно укреплять.']
];

function fallingLeaves(scene){
  const count=64, positions=new Float32Array(count*3), rates=new Float32Array(count);
  for(let i=0;i<count;i++){
    positions.set([Math.sin(i*5.1)*7,.5+(i*197%71)*.063,-10+(i*37%149)*.108],i*3);
    rates[i]=.16+((i*13)%30)/100;
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.BufferAttribute(positions,3));
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=32;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#9e6d3e';
  ctx.beginPath();
  ctx.ellipse(16,16,11,6,-.55,0,Math.PI*2);
  ctx.fill();
  const pattern=new T.CanvasTexture(canvas);
  pattern.colorSpace=T.SRGBColorSpace;
  const leaves=new T.Points(geometry,new T.PointsMaterial({map:pattern,size:.055,transparent:true,alphaTest:.25,depthWrite:false}));
  leaves.frustumCulled=false;
  scene.add(leaves);
  return (time,dt)=>{
    leaves.visible=!reducedMotion.matches;
    if(!leaves.visible)return;
    for(let i=0;i<count;i++){
      positions[i*3]+=(.32+.32*Math.sin(time*2+i))*dt;
      positions[i*3+1]-=rates[i]*dt;
      positions[i*3+2]+=.16*Math.sin(time*1.9+i*.7)*dt;
      if(positions[i*3]>12)positions[i*3]-=24;
      if(positions[i*3+1]<.1)positions[i*3+1]+=5.2;
    }
    geometry.attributes.position.needsUpdate=true;
  };
}

function lowMist(scene){
  const canvas=document.createElement('canvas');
  canvas.width=128;
  canvas.height=64;
  const ctx=canvas.getContext('2d');
  const fade=ctx.createRadialGradient(64,32,1,64,32,31);
  fade.addColorStop(0,'rgba(255,255,255,.82)');
  fade.addColorStop(.55,'rgba(255,255,255,.3)');
  fade.addColorStop(1,'rgba(255,255,255,0)');
  ctx.save();
  ctx.translate(64,0);
  ctx.scale(1.95,1);
  ctx.translate(-64,0);
  ctx.fillStyle=fade;
  ctx.fillRect(0,0,128,64);
  ctx.restore();
  const map=new T.CanvasTexture(canvas);
  const patches=[[-7,-9,16,1.55],[5,-12,19,1.9],[-6,-18,23,2.4],[10,-20,22,2.7]];
  const mist=patches.map(([x,z,width,height])=>{
    const mesh=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({
      map,color:0xb4bdaf,transparent:true,opacity:.22,depthWrite:false
    }));
    mesh.position.set(x,height*.57,z);
    scene.add(mesh);
    return {mesh,x};
  });
  return time=>{
    for(const [i,{mesh,x}] of mist.entries()){
      mesh.position.x=x+Math.sin(time*.23+i*1.6)*1.25;
    }
  };
}

const route=new T.CatmullRomCurve3([
  [-.26,1.46,6.23],[-.83,1.49,5.57],[-1.53,1.55,5.05],[-2.19,1.70,4.53],
  [-2.77,1.94,4.31],[-3.18,2.15,4.09]
].map(values=>new T.Vector3(...values)));

async function start(){
  const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(1.45,devicePixelRatio));
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.04;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.autoUpdate=false;
  renderer.shadowMap.type=T.PCFShadowMap;
  const scene=new T.Scene();
  scene.background=new T.Color(0xa6afa6);
  scene.environment=overcastSky();
  scene.environmentIntensity=.59;
  scene.fog=new T.FogExp2(0xa6afa6,.055);
  scene.add(new T.HemisphereLight(0xd2e1e9,0x5c5140,1.42));
  const sun=new T.DirectionalLight(0xffdeb0,2.52);
  sun.position.set(-5.4,6.2,2.9);
  sun.target.position.set(0,0,0);
  sun.castShadow=true;
  const shadowSize=innerWidth<640 ? 1024 : 2048;
  sun.shadow.mapSize.set(shadowSize,shadowSize);
  Object.assign(sun.shadow.camera,{left:-8,right:8,top:8,bottom:-8,near:.2,far:23});
  sun.shadow.bias=-.00018;
  sun.shadow.normalBias=.037;
  scene.add(sun,sun.target);
  const [[camp,tank],trees]=await Promise.all([
    loadModels(new URL('./',import.meta.url),['camp','tank']),
    loadModels(new URL('./trees/',import.meta.url),['birch','pine','spruce','oak'])
  ]);
  const obsolete=new Set();
  camp.traverse(object=>{
    if(/^(?:Окружение.*(?:BoxGeometry|CylinderGeometry|ShapeGeometry)|Архитектура и поверхность)/u.test(object.name.replaceAll('_',' '))){
      obsolete.add(object);
    }
    if(object.isMesh && object.material.name==='Кожа · матовая и румянец'){
      object.material.color.lerp(new T.Color(0xc29d83),.54);
    }
  });
  obsolete.forEach(object=>object.removeFromParent());
  tank.position.set(8.35,0,-3.6);
  tank.rotation.y=-.61;
  scene.add(camp,tank);
  plantForest(scene,trees,innerWidth<640);
  const obstacles=[new T.Box3().setFromObject(tank).expandByScalar(.35),
    new T.Box3(new T.Vector3(-3.1,-.15,-3.2),new T.Vector3(2.75,2.35,2.3))];
  const position=new T.Vector3(), aim=new T.Vector3();
  for(let i=0;i<=1000;i++){
    const sample=route.getPointAt(i/1000,position);
    if(sample.y<1 || obstacles.some(box=>box.containsPoint(sample))) throw new Error('Препятствие на маршруте');
  }
  const wind=fallingLeaves(scene);
  const mist=lowMist(scene);
  let weatherTime=0;
  const camera=new T.PerspectiveCamera(38,1,.12,55);
  let needsFrame=true, previousTime=0, progress=0, drawn=-1, checkpoint=-1;
  function resize(){
    camera.aspect=stage.clientWidth/Math.max(1,stage.clientHeight);
    camera.fov=T.MathUtils.clamp(2*T.MathUtils.radToDeg(Math.atan(Math.tan(.34)/Math.min(1,camera.aspect))),38,79);
    camera.updateProjectionMatrix();
    renderer.setSize(stage.clientWidth,stage.clientHeight,false);
    needsFrame=true;
  }
  renderer.domElement.addEventListener('webglcontextlost',event=>{
    event.preventDefault();
    renderer.setAnimationLoop(null);
    renderer.domElement.hidden=true;
    stage.removeAttribute('data-ready');
    status.hidden=false;
    status.textContent='Связь с 3D-графикой потеряна. Закройте сцену и откройте снова.';
  });
  window.addEventListener('resize',resize);
  reducedMotion.addEventListener('change',()=>{needsFrame=true;});
  stage.append(renderer.domElement);
  resize();
  wireControls(stage);
  renderer.shadowMap.needsUpdate=true;
  renderer.setAnimationLoop(now=>{
    const dt=Math.min(.055,(now-(previousTime||now))/1000);
    previousTime=now;
    const requested=travel();
    progress=reducedMotion.matches ? requested : T.MathUtils.damp(progress,requested,8,dt);
    const chapter=Math.min(2,Math.floor(progress*3));
    if(chapter!==checkpoint){
      checkpoint=chapter;
      [checkpointDate.textContent,checkpointText.textContent]=stops[chapter];
    }
    if(reducedMotion.matches && !needsFrame && drawn===progress)return;
    route.getPointAt(progress,camera.position);
    camera.lookAt(aim.set(-.13+3.8*T.MathUtils.smoothstep(progress,.55,1),1.04,.05-1.65*progress));
    if(!reducedMotion.matches)weatherTime+=dt;
    wind(weatherTime,dt);
    mist(weatherTime);
    renderer.render(scene,camera);
    drawn=progress;
    needsFrame=false;
  });
  stage.dataset.ready='';
  status.hidden=true;
  if(window.parent!==window)stage.focus({preventScroll:true});
}

start().catch(error=>{
  console.error(error);
  stage.querySelector('canvas')?.remove();
  status.textContent='3D-сцена недоступна в этом браузере. Вернитесь к карте, чтобы прочитать материалы события.';
});
