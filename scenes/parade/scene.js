import * as T from 'three';
import { loadModels } from '../models.js';
import { restoreEarColors } from './horse-colors.js';
import { contactShadowFactory } from '../contact-shadow.js';
import { buildSquare, driftingSnow } from './square.js';
import { overcastSky } from '../surfaces.js';
import { wireControls, wireMapBack, travel } from '../controls.js';
import { route, clearRail, lookAlongColumn } from './route.js';

const stage = document.querySelector('#stage');
const status = document.querySelector('#status');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let progress = 0;
wireMapBack();

async function start() {
  const renderer = new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(1.45,window.devicePixelRatio));
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  renderer.shadowMap.autoUpdate=false;
  stage.append(renderer.domElement);
  renderer.domElement.addEventListener('webglcontextlost',event=>{
    event.preventDefault();
    renderer.setAnimationLoop(null);
    renderer.domElement.hidden=true;
    stage.removeAttribute('data-ready');
    status.hidden=false;
    status.textContent='Связь с 3D-графикой потеряна. Закройте сцену и откройте снова.';
  });
  const scene = new T.Scene();
  const sky = overcastSky(true);
  scene.background = sky;
  scene.environment = sky;
  scene.environmentIntensity = .76;
  scene.fog = new T.FogExp2(0xb6c5d1,.0105);
  scene.add(new T.HemisphereLight(0xd8e9fa,0x6b6661,1.75));
  const sun = new T.DirectionalLight(0xf2eee4,2.1);
  sun.position.set(-16,29,14);
  sun.target.position.set(0,0,-12);
  scene.add(sun.target);
  sun.castShadow=true;
  const shadowSize = innerWidth < 640 ? 1024 : 2048;
  sun.shadow.mapSize.set(shadowSize,shadowSize);
  Object.assign(sun.shadow.camera,{left:-26,right:26,top:24,bottom:-24,near:2,far:79});
  sun.shadow.bias=-.00038;
  sun.shadow.normalBias=.051;
  sun.shadow.radius=3;
  scene.add(sun);
  const obstacles = buildSquare(scene);
  const updateSnow = driftingSnow(scene,innerWidth<640 ? 2450 : 4400);
  const camera = new T.PerspectiveCamera(46,1,.1,165);
  let needsFrame = true;
  const resize = ()=>{
    camera.aspect = stage.clientWidth/Math.max(1,stage.clientHeight);
    camera.fov = T.MathUtils.clamp(2*T.MathUtils.radToDeg(Math.atan(Math.tan(T.MathUtils.degToRad(24))/Math.min(1,camera.aspect))),48,79);
    camera.updateProjectionMatrix();
    renderer.setSize(stage.clientWidth,stage.clientHeight,false);
    needsFrame = true;
  };
  window.addEventListener('resize',resize);
  reducedMotion.addEventListener('change',()=>{needsFrame = true;});
  resize();
  const wagonNames=['parade-detail','escort-pair','light-courier','supply-column','rear-guard'];
  const modelDir=new URL('./models/',import.meta.url);
  const [wagons,architecture]=await Promise.all([
    loadModels(modelDir,wagonNames),
    loadModels(modelDir,['cathedral','kremlin'],{castShadow:false})
  ]);
  const [cathedral,kremlin]=architecture;
  cathedral.scale.setScalar(.43);
  cathedral.position.set(6.5,0,-56);
  cathedral.rotation.y=2.93;
  kremlin.scale.setScalar(.5);
  kremlin.position.set(29,0,-20);
  kremlin.rotation.y=-Math.PI/2;
  scene.add(cathedral,kremlin);
  const column = new T.Group();
  const placements=wagons.map(()=>[]);
  const stamp=new T.Object3D();
  const contact=contactShadowFactory(scene,.40);
  for(let row=0;row<5;row++){
    for(let lane=0;lane<5;lane++){
      const x=(lane-2)*3.04+Math.sin(row)*.19;
      const z=7.7-row*8.15+Math.cos(lane)*.4;
      stamp.position.set(x,0,z);
      stamp.rotation.y=lane%2 ? -.018 : .019;
      stamp.updateMatrix();
      placements[(lane+row*2)%wagons.length].push(stamp.matrix.clone());
      contact(x,z,2.7,7.8);
    }
  }
  const composed=new T.Matrix4();
  wagons.forEach((wagon,index)=>{
    restoreEarColors(wagon);
    wagon.updateMatrixWorld(true);
    wagon.traverse(mesh=>{
      if(!mesh.isMesh)return;
      const copies=new T.InstancedMesh(mesh.geometry,mesh.material,placements[index].length);
      placements[index].forEach((transform,copy)=>{
        copies.setMatrixAt(copy,composed.multiplyMatrices(transform,mesh.matrixWorld));
      });
      copies.castShadow=mesh.castShadow;
      copies.receiveShadow=mesh.receiveShadow;
      column.add(copies);
    });
  });
  scene.add(column);
  const modelBounds = new T.Box3().setFromObject(column);
  for(const landmark of architecture)obstacles.push(new T.Box3().setFromObject(landmark).expandByScalar(.7));
  if(modelBounds.isEmpty()||!clearRail([...obstacles,modelBounds.expandByScalar(.65)])){
    throw new Error('Маршрут камеры пересекается с объектами сцены');
  }
  const aim = new T.Vector3();
  const clock = {last:0,time:0};
  renderer.shadowMap.needsUpdate=true;
  let lastProgress=-1;
  renderer.setAnimationLoop(now=>{
    const delta = Math.min((now-(clock.last||now))/1000,.05);
    clock.last=now;
    clock.time+=delta;
    const requested = travel();
    progress = reducedMotion.matches ? requested : T.MathUtils.damp(progress,requested,8,delta);
    if(Math.abs(progress-requested)<.0002)progress=requested;
    if(needsFrame||lastProgress!==progress||!reducedMotion.matches){
      route.getPointAt(progress,camera.position);
      camera.lookAt(lookAlongColumn(progress,aim));
      if(!reducedMotion.matches)updateSnow(clock.time,delta);
      renderer.render(scene,camera);
      lastProgress=progress;
      needsFrame = false;
    }
  });
  stage.dataset.ready='';
  status.hidden=true;
  wireControls(stage);
  if(window.parent!==window)stage.focus({preventScroll:true});
}

start().catch(error=>{
  console.error(error);
  stage.querySelector('canvas')?.remove();
  status.textContent='3D-сцена недоступна в этом браузере. Здесь можно посмотреть архивную фотографию.';
});
