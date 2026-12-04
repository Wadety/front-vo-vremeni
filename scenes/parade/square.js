import * as T from 'three';
import { paving, plaster as weatheredPlaster } from '../surfaces.js';

const material = (color, roughness = .88) => new T.MeshStandardMaterial({color, roughness});

export function buildSquare(scene) {
  const surface = weatheredPlaster(seeded(112));
  const plaster = new T.MeshStandardMaterial({color:0xa59886,roughness:.94,...surface});
  const trim = material(0xb3a99b), recess = material(0x59534d);
  const glass = new T.MeshStandardMaterial({color:0x343d46,roughness:.34,metalness:.26,envMapIntensity:.9});
  const snow = material(0xc8d2d8);
  const zinc = material(0x4d6265,.61);
  const stone = material(0x8b877e);
  const facadeX = -19.5;
  const blocks = new Map();
  function mesh(shape, surface, x, y, z, rz = 0) {
    const object = new T.Mesh(shape, surface);
    object.position.set(x, y, z);
    object.rotation.z = rz;
    scene.add(object);
    return object;
  }
  function box(x,y,z,sx,sy,sz,surface) {
    if(Array.isArray(surface)) return mesh(new T.BoxGeometry(sx,sy,sz),surface,x,y,z);
    const object = new T.Object3D();
    object.position.set(x,y,z);
    object.scale.set(sx,sy,sz);
    if(!blocks.has(surface)) blocks.set(surface,[]);
    blocks.get(surface).push(object);
    return object;
  }
  const cylinder = (x,y,z,r1,r2,h,surface,segments=12) => mesh(new T.CylinderGeometry(r1,r2,h,segments),surface,x,y,z);
  function roof(x,y,z,r,height,surface) {
    const top = cylinder(x,y,z,0.06,r,height,surface,4);
    top.rotation.y = Math.PI / 4;
    return top;
  }
  function seeded(seed) {
    return () => ((seed = Math.imul(1664525,seed)+1013904223 >>> 0) / 4294967296);
  }

  const ground = mesh(new T.PlaneGeometry(260,240), paving(true,52,48,seeded(1941),true),0,-.025,-32);
  ground.rotation.x = -Math.PI/2;
  ground.receiveShadow = true;

  // East-side trading rows, expressed in bays so the facade reads from ground level.
  box(facadeX-4,4.9,-12,8,9.8,94,plaster);
  box(facadeX+.05,.28,-12,.33,.53,94,stone);
  for (const y of [1.0,3.25,6.35,8.85,9.72]) {
    box(facadeX+.08,y,-12,.48,.16,94,trim);
    box(facadeX+.30,y+.10,-12,.25,.055,94,snow);
  }
  const pane = new T.BoxGeometry(.09,1.42,.86);
  const panes = new T.InstancedMesh(pane,glass,34*2);
  const matrix = new T.Matrix4();
  const arched = new T.Shape();
  arched.moveTo(-.62,-.83);
  arched.lineTo(.62,-.83);
  arched.lineTo(.62,.26);
  arched.absarc(0,.26,.62,0,Math.PI);
  arched.lineTo(-.62,-.83);
  const archShape = new T.ShapeGeometry(arched,14).rotateY(Math.PI / 2);
  let windowIndex=0;
  for(let bay=0;bay<34;bay++){
    const z=-56+bay*2.68;
    box(facadeX+.06,4.8,z-1.18,.28,9.2,.28,trim);
    const frame = mesh(archShape,trim,facadeX+.068,2.03,z);
    frame.scale.set(1,1.11,1.17);
    mesh(archShape,recess,facadeX+.092,2.03,z);
    const arch = mesh(archShape,glass,facadeX+.112,2.04,z);
    arch.scale.set(1,.88,.81);
    box(facadeX+.16,2.03,z,.09,1.49,.046,trim);
    box(facadeX+.16,2.24,z,.09,.05,1.01,trim);
    box(facadeX+.18,1.18,z,.32,.12,1.54,stone);
    for(const y of [4.8,7.57]){
      box(facadeX+.073,y,z,.055,1.51,1.02,recess);
      panes.setMatrixAt(windowIndex++, matrix.makeTranslation(facadeX+.10,y,z));
      box(facadeX+.15,y-.75,z,.31,.13,1.1,trim);
      box(facadeX+.15,y+.78,z,.25,.12,1.0,trim);
      box(facadeX+.17,y,z,.075,1.40,.045,trim);
      box(facadeX+.17,y+.23,z,.075,.045,.83,trim);
    }
    if(bay%2===0){
      roof(facadeX-2,10.35,z,2.3,1.55,zinc);
      box(facadeX+.21,9.98,z,1.1,.27,.84,trim);
      box(facadeX+.35,7.55,z-1.18,.26,.38,.46,stone);
    }
  }
  scene.add(panes);
  for(const z of [-41,-12,16]){
    box(facadeX-2.45,5.7,z,5.95,11.4,6.1,trim);
    for(const y of [3,6.05,9.05]){
      for(const dz of [-1.72,0,1.72]){
        box(facadeX+.55,y,z+dz,.17,1.64,.93,glass);
        box(facadeX+.68,y-.83,z+dz,.30,.14,1.19,stone);
      }
    }
    roof(facadeX-2.3,13.85,z,4.45,5.9,zinc);
    cylinder(facadeX-2.3,17,z,.09,.12,1.8,stone,8);
  }
  // The gaps between the foreground landmarks look onto the far side of the square.
  for(const [x,height] of [[-18,8],[-11,10],[-4,8],[4,7],[-25,10]]){
    box(x,height/2,-62,7,height,7,plaster);
    box(x,height,-62,7.18,.18,7.22,trim);
    roof(x,height+.7,-62,4.95,1.65,zinc);
    for (let y=1.65;y<height-.4;y+=2.55){
      for (const shift of [-2,0,2]){
        box(x+shift,y,-58.455,1.21,1.55,.14,trim);
        box(x+shift,y,-58.369,.93,1.28,.05,glass);
      }
    }
  }
  const distance=seeded(77);
  const masonry=[0x86847c,0x927c72,0x9a8b7b].map(color=>material(color));
  for(let i=0;i<19;i++){
    const x=-63+i*7.2, z=-79-distance()*7, height=6+distance()*8;
    box(x,height/2,z,7.65,height,8,masonry[i%3]);
    roof(x,height+.8,z,5.1,2.1,zinc);
    for(let y=2;y<height-.4;y+=2.35)for(const offset of [-2.4,0,2.4]){
      box(x+offset,y,z+4.03,1.10,1.43,.18,trim);
      box(x+offset,y,z+4.14,.86,1.18,.06,recess);
    }
  }
  for(let i=0;i<10;i++){
    const x=44+distance()*7, z=-60+i*11, height=8+distance()*8;
    box(x,height/2,z,8,height,11.5,masonry[i%3]);
    roof(x,height+.72,z,5.5,2.1,zinc);
    for(let y=2;y<height-.4;y+=2.5)for(const offset of [-3.6,0,3.6]){
      box(x-4.03,y,z+offset,.18,1.38,1.18,trim);
      box(x-4.14,y,z+offset,.06,1.1,.92,recess);
    }
  }

  const unitBlock = new T.BoxGeometry();
  for(const [surface,objects] of blocks) {
    const batch = new T.InstancedMesh(unitBlock,surface,objects.length);
    objects.forEach((object,i)=>{
      object.updateMatrix();
      batch.setMatrixAt(i,object.matrix);
    });
    scene.add(batch);
  }

  return [
    new T.Box3(new T.Vector3(-27,0,-60),new T.Vector3(-16.5,19,38))
  ].map(box => box.expandByScalar(.65));
}

export function driftingSnow(scene, count) {
  const positions = new Float32Array(count * 3);
  const speeds = new Float32Array(count);
  const rand = () => Math.random();
  for(let i=0;i<count;i++){
    positions[i*3] = rand()*72-36;
    positions[i*3+1] = rand()*20;
    positions[i*3+2] = rand()*84-47;
    speeds[i] = .26+rand()*.57;
  }
  const mesh = new T.BufferGeometry();
  mesh.setAttribute('position',new T.BufferAttribute(positions,3));
  const pixels = document.createElement('canvas');
  pixels.width=pixels.height=32;
  const ctx=pixels.getContext('2d');
  const fade=ctx.createRadialGradient(16,16,0,16,16,15);
  fade.addColorStop(0,'#fff');fade.addColorStop(1,'#ffffff00');
  ctx.fillStyle=fade;ctx.fillRect(0,0,32,32);
  scene.add(new T.Points(mesh,new T.PointsMaterial({color:0xf7f9fd,map:new T.CanvasTexture(pixels),size:.14,transparent:true,opacity:.62,depthWrite:false})));
  return (time,delta)=>{
    for(let i=0;i<count;i++){
      const j=i*3;
      positions[j]+=.48*delta;
      positions[j+1]-=speeds[i]*delta;
      positions[j+2]+=(.2+Math.sin(i+time*.7)*.22)*delta;
      if(positions[j]>36)positions[j]-=72;
      if(positions[j+1]<.03)positions[j+1]+=20;
      if(positions[j+2]>37)positions[j+2]-=84;
    }
    mesh.attributes.position.needsUpdate=true;
  };
}

