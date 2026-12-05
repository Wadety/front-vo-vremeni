import * as T from 'three';
import { loadModels } from '../models.js';
import { contactShadowFactory } from '../contact-shadow.js';
import { wireControls, wireMapBack, travel } from '../controls.js';
import { buildStreet } from './street.js';
import { overcastSky } from '../surfaces.js';
import { driftingSnow } from '../parade/square.js';
import { addWinterStreet } from './winter.js';
import { trackCenter, railHalfGauge, railHeadWidth, railTop, axleHalfSpacing } from './tracks.js';

const stage = document.querySelector('#stage');
const status = document.querySelector('#status');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
wireMapBack();

const route = new T.CatmullRomCurve3([
  [-10.4,2.40,4.55], [-7.7,2.43,4.30], [-4.7,2.52,4.15],
  [-1.6,2.68,4.20], [1.5,2.83,4.59], [4.25,3.02,4.86], [7.2,3.19,4.94]
].map(point=>new T.Vector3(...point)));
const gaze = new T.CatmullRomCurve3([
  [-3.8,1.23,.35], [-2.08,1.30,.60], [-.65,1.38,.28], [.75,1.48,-.15],
  [1.8,1.60,-.42], [2.15,1.62,-.76]
].map(point=>new T.Vector3(...point)));

function rebuildTramRunningGear(tram) {
  tram.traverse(mesh=>{
    if(!mesh.isMesh)return;
    const geometry=mesh.geometry;
    const vertices=geometry.attributes.position;
    if(mesh.material.name.includes('black oxide')||mesh.material.name.includes('blackened nickel')){
      const indices=geometry.index;
      const isOldRunningGear=index=>vertices.getY(index)<.70 &&
        Math.abs(Math.abs(vertices.getZ(index))-1.466)<.64;
      const kept=[];
      for(let i=0;i<indices.count;i+=3){
        const a=indices.getX(i), b=indices.getX(i+1), c=indices.getX(i+2);
        if(!isOldRunningGear(a)&&!isOldRunningGear(b)&&!isOldRunningGear(c))kept.push(a,b,c);
      }
      geometry.setIndex(kept);
    }
    for(let i=0;i<vertices.count;i++){
      const height=vertices.getY(i);
      const body=T.MathUtils.smoothstep(height,.36,.95);
      const belowWire=1-T.MathUtils.smoothstep(height,3.32,4.32);
      vertices.setY(i,height-.18*body*belowWire);
    }
    vertices.needsUpdate=true;
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
  });

  // Wheel profiles use the same height and gauge as the actual rail geometry.
  const treadRadius=.365;
  const axleHeight=railTop+treadRadius-.004;
  const iron=new T.MeshStandardMaterial({color:0x282c2d,roughness:.72,metalness:.48});
  const hub=new T.MeshStandardMaterial({color:0x494e4e,roughness:.67,metalness:.42});
  const profile=[
    [0,-.091],[.345,-.091],[.382,-.084],[.382,-.059],
    [treadRadius,-.038],[treadRadius,0],[treadRadius,.072],[.357,.087],[.305,.098],[0,.098]
  ];
  const wheelShape=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),48).rotateZ(-Math.PI/2);
  const axleShape=new T.CylinderGeometry(.076,.076,railHalfGauge*2,16).rotateZ(-Math.PI/2);
  const hubShape=new T.CylinderGeometry(.119,.145,.055,24).rotateZ(-Math.PI/2);
  function mount(geometry,material,x,y,z){
    const part=new T.Mesh(geometry,material);
    part.position.set(x,y,z);
    part.castShadow=part.receiveShadow=true;
    tram.add(part);
    return part;
  }
  for(const z of [-axleHalfSpacing,axleHalfSpacing]){
    mount(axleShape,iron,0,axleHeight,z);
    mount(new T.BoxGeometry(1.47,.31,.52),iron,0,axleHeight+.18,z);
    for(const side of [-1,1]){
      const x=side*railHalfGauge;
      mount(wheelShape,iron,x,axleHeight,z).rotation.y=side<0?Math.PI:0;
      mount(hubShape,hub,x+side*.112,axleHeight,z).rotation.y=side<0?Math.PI:0;
    }
  }
  for(const x of [-.61,.61]){
    mount(new T.BoxGeometry(.18,.22,7.3),iron,x,.65,0);
  }
}

async function start() {
  const renderer = new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(1.4,devicePixelRatio));
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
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
  scene.environmentIntensity = .79;
  scene.fog = new T.FogExp2(0xb6c4d2,.017);
  scene.add(new T.HemisphereLight(0xd3e3f5,0x666970,1.65));
  const sun = new T.DirectionalLight(0xfff0df,2.1);
  sun.position.set(-14,22,11);
  sun.castShadow = true;
  const shadowSize = window.innerWidth<640 ? 1024 : 2048;
  sun.shadow.mapSize.set(shadowSize,shadowSize);
  Object.assign(sun.shadow.camera,{left:-21,right:21,top:20,bottom:-20,near:1,far:58});
  sun.shadow.normalBias=.037;
  scene.add(sun);
  const street = [...buildStreet(scene),...addWinterStreet(scene)];
  const updateSnow = driftingSnow(scene,innerWidth<640 ? 1750 : 3300);
  const placements = [
    ['reader',-2.95,1.47,-.36],['walking-soldier',-1.74,1.21,-.30],
    ['sentry',-.53,1.13,-.50],['car',2.45,.98,.89],['tram',.27,trackCenter,-Math.PI/2]
  ];
  const models = await loadModels(new URL('./models/',import.meta.url),placements.map(([name])=>name));
  rebuildTramRunningGear(models[4]);
  for (const [index,model] of models.entries()) {
    const [,x,z,yaw]=placements[index];
    model.position.set(x,0,z);
    model.rotation.y=yaw;
    scene.add(model);
    street.push(new T.Box3().setFromObject(model).expandByScalar(.50));
  }
  const people=models.slice(0,3);
  const streetcar={group:models[4],start:placements[4][1]};
  const contact=contactShadowFactory(scene,.58);
  const tramShadow=contactShadowFactory(scene,.88)(streetcar.start,trackCenter,12.7,4.05);
  const underbodyShadow=contactShadowFactory(scene,.74)(streetcar.start,trackCenter,11.4,2.7);
  underbodyShadow.position.y+=.001;
  const wheelContact=contactShadowFactory(scene,.86);
  const wheelShadows=[];
  for(const offset of [-axleHalfSpacing,axleHalfSpacing]){
    for(const z of [trackCenter-railHalfGauge,trackCenter+railHalfGauge]){
      const ground=wheelContact(streetcar.start+offset,z,.68,.44);
      const rail=wheelContact(streetcar.start+offset,z,.38,railHeadWidth);
      rail.position.y=railTop+.001;
      wheelShadows.push({offset,ground,rail});
    }
  }
  contact(2.45,.98,4.35,3.8);
  const point = new T.Vector3();
  for(let i=0;i<=1400;i++) {
    route.getPointAt(i/1400,point);
    if(street.some(box=>box.containsPoint(point))) throw new Error('Камера пересекает объект');
  }
  const camera = new T.PerspectiveCamera(49,1,.14,105);
  let needsFrame = true;
  const resize = () => {
    camera.aspect = stage.clientWidth/Math.max(1,stage.clientHeight);
    camera.fov = T.MathUtils.clamp(2*T.MathUtils.radToDeg(Math.atan(Math.tan(.405)/Math.min(1,camera.aspect))),48,74);
    camera.updateProjectionMatrix();
    renderer.setSize(stage.clientWidth,stage.clientHeight,false);
    needsFrame = true;
  };
  window.addEventListener('resize',resize);
  reducedMotion.addEventListener('change',()=>{needsFrame = true;});
  resize();
  wireControls(stage);
  let previousTime = 0, snowTime = 0, progress = 0, lastFrame = -1;
  const aim = new T.Vector3();
  let lastShadowX=Infinity;
  renderer.setAnimationLoop(now=>{
    const dt = Math.min(.045,(now-(previousTime||now))/1000);
    previousTime = now;
    progress = reducedMotion.matches ? travel() : T.MathUtils.damp(progress,travel(),8,dt);
    if (reducedMotion.matches && !needsFrame && progress===lastFrame) return;
    route.getPointAt(progress,camera.position);
    camera.lookAt(gaze.getPoint(progress,aim));
    people.forEach((person,i)=>{
      person.scale.y = reducedMotion.matches ? 1 : 1+.004*Math.sin(now*.0017+i*1.7);
    });
    if(!reducedMotion.matches) {
      snowTime += dt;
      updateSnow(snowTime,dt);
    }
    streetcar.group.position.x = streetcar.start - (reducedMotion.matches ? 0 : progress*8.15);
    tramShadow.position.x = underbodyShadow.position.x = streetcar.group.position.x;
    for(const {offset,ground,rail} of wheelShadows)ground.position.x=rail.position.x=streetcar.group.position.x+offset;
    if(Math.abs(streetcar.group.position.x-lastShadowX)>.12){
      renderer.shadowMap.needsUpdate=true;
      lastShadowX=streetcar.group.position.x;
    }
    renderer.render(scene,camera);
    needsFrame = false;
    lastFrame = progress;
  });
  stage.dataset.ready = '';
  status.hidden = true;
  if(window.parent!==window) stage.focus({preventScroll:true});
}

start().catch(error=>{
  console.error(error);
  stage.querySelector('canvas')?.remove();
  status.textContent = '3D-сцена недоступна в этом браузере. Вернитесь к карте, чтобы прочитать материалы события.';
});
