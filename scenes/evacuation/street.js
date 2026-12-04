import * as T from 'three';
import { paving, plaster } from '../surfaces.js';
import { trackCenter, railHalfGauge, railHeadWidth, railTop } from './tracks.js';

// The models face along X. The tracks run behind the figures at Z = -3.28.
export function buildStreet(scene) {
  let seed = 377;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const matte = color => new T.MeshStandardMaterial({color, roughness:.91});
  const cement = matte(0x72695e), trim = matte(0xa39783), base = matte(0x514a42);
  const stucco = plaster(random);
  const walls = [0xa18b72,0xa16d56,0xb4a78d,0x888d80,0xa28374].map(color=>
    new T.MeshStandardMaterial({color,roughness:.96,...stucco})
  );
  const wood = matte(0x40372c), dark = matte(0x282d2c), roof = matte(0x50544d);
  const amber = matte(0x6a583c), rail = new T.MeshStandardMaterial({color:0x77766b,metalness:.58,roughness:.46});
  const glass = new T.MeshStandardMaterial({color:0x394347,roughness:.29,metalness:.32,envMapIntensity:.82});
  const trimShadow = matte(0x5b554d);
  const leaf = [0x5d492e,0x7d6036,0x473c2d].map(matte);
  const batches = new Map();
  const obstacles = [];
  const stamp = new T.Object3D();
  function box(x,y,z,w,h,d,material,turn=0,tilt=0) {
    stamp.position.set(x,y,z);
    stamp.rotation.set(0,turn,tilt);
    stamp.scale.set(w,h,d);
    stamp.updateMatrix();
    if (!batches.has(material)) batches.set(material,[]);
    batches.get(material).push(stamp.matrix.clone());
  }

  const road = new T.Mesh(new T.PlaneGeometry(206,112),paving(true,48,24,random,true));
  road.rotation.x = -Math.PI/2;
  road.position.y = -.025;
  road.receiveShadow = true;
  scene.add(road);
  const sidewalk = paving(false,13,.65,random,true);
  for (const side of [-1,1]) {
    box(0,.04,side*8.6,115,.14,4.4,sidewalk);
    box(0,.065,side*6.4,115,.18,.18,trim);
    for (let x=-56;x<58;x+=1.1)box(x,.157,side*6.4,.018,.004,.17,base);
    const streetEdge = side*10.7;
    for (let building=0; building<12; building++) {
      const x = (building-5.5)*9.5 + (side>0?1.5:0);
      const facade = building%4;
      const floors = facade===1?4:3;
      const height = 1 + floors*2.45;
      const width = 9.45, depth = 6.5 + random()*2;
      const z = streetEdge + side*.28*(building%3);
      const front = offset => z-side*offset;
      box(x,height/2,z+side*depth/2,width,height,depth,walls[(building+(side>0?2:0))%walls.length]);
      obstacles.push(new T.Box3(
        new T.Vector3(x-width/2,0,Math.min(z,z+side*depth)),
        new T.Vector3(x+width/2,height,Math.max(z,z+side*depth))
      ).expandByScalar(.35));
      box(x,.46,front(.06),width,.78,.21,base);
      box(x,height-.16,front(.09),width+.12,.29,.31,cement);
      box(x,height+.02,front(.16),width+.12,.16,.51,trim);
      box(x,height+.14,front(.13),width+.12,.10,.44,trimShadow);
      box(x,height+.18,z+side*depth/2,width+.2,.25,depth+.3,roof);
      for (const shift of [-2.8,2.3]){
        box(x+shift,height+.55,z+side*1.7,.65,.85,.8,base);
        box(x+shift,height+.99,z+side*1.7,.84,.16,1.02,roof);
      }
      for(const dx of [-width/2+.19,width/2-.19]){
        box(x+dx,height/2,front(.045),.22,height-.36,.16,cement);
        for(let y=.9;y<height-.4;y+=.33)box(x+dx,y,front(.14),.23,.025,.055,trimShadow);
      }
      const spout = x+width/2-.42;
      box(spout,height/2,front(.13),.061,height-.2,.08,dark);
      for(let y=1;y<height-.2;y+=1.6)box(spout,y,front(.15),.095,.033,.09,cement);
      for (let level=0;level<floors;level++) {
        const y = 1.65+level*2.45;
        box(x,y-1.03,front(.065),width,.13,.19,level===0?base:cement);
        if(level===0 && facade%2===0){
          box(x,y+.68,front(.021),width,.26,.065,cement);
          box(x,y+.02,front(.021),width,.21,.065,cement);
          box(x,y-.58,front(.021),width,.24,.065,cement);
        }
        for (let bay=0;bay<5;bay++) {
          const pane = x+(bay-2)*(facade===0?1.82:1.66);
          if(level===0 && bay===2) {
            box(pane,1.35,front(.07),1.38,2.5,.24,trim);
            box(pane,1.22,front(.206),1.08,2.19,.06,wood);
            box(pane,.18,front(.29),1.45,.14,.32,base);
            for(const offset of [-.26,.26])for(const row of [.66,1.44])
              box(pane+offset,row,front(.249),.34,.49,.05,trimShadow);
            box(pane+.12,1.13,front(.285),.12,.04,.055,rail);
            if(facade===1) {
              box(pane,2.62,front(.54),1.87,.12,1.12,roof);
              for(const offset of [-.73,.73])box(pane+offset,2.45,front(.42),.09,.23,.72,dark);
            }
            continue;
          }
          const width = facade===3 ? .92 : 1.08;
          box(pane,y,front(.046),width+.27,1.76,.14,trimShadow);
          box(pane,y,front(.119),width+.15,1.60,.07,wood);
          const window = random()<.09 ? amber : glass;
          for (const offset of [-1,1]) {
            box(pane+offset*width*.25,y,front(.157),width*.46,1.42,.021,window);
          }
          box(pane,y+.25,front(.177),width,.062,.068,wood);
          box(pane,y-.75,front(.164),width+.32,.12,.32,cement);
          if(facade===1 || facade===2)box(pane,y+.81,front(.18),width+.37,.15,.27,trim);
          if(level===2 && bay===2 && facade===3){
            box(pane,y-.78,front(.49),1.67,.16,1.02,cement);
            box(pane,y-.11,front(.94),1.7,.055,.061,dark);
            for(let bar=-.75;bar<=.76;bar+=.15)box(pane+bar,y-.44,front(.94),.029,.65,.029,dark);
          }
        }
      }
    }
  }
  for (const x of [-62,62]) {
    for(let bay=-2;bay<=2;bay++) {
      const z = bay*8.2;
      const height = bay%2 ? 11 : 8.8;
      box(x,height/2,z,8,height,8.1,walls[(bay+5)%walls.length]);
      box(x,height,z,8.2,.24,8.3,roof);
      for(let level=1.9;level<height-1;level+=2.5) {
        for(const offset of [-2.5,0,2.5]){
          box(x-Math.sign(x)*4.035,level,z+offset,.16,1.6,1.25,trim);
          box(x-Math.sign(x)*4.13,level,z+offset,.05,1.34,1,dark);
        }
      }
    }
  }
  // The museum closes the view down the street. Its paired towers frame the central roof.
  const museumBrick = new T.MeshStandardMaterial({color:0x7d4037,roughness:.93,...stucco});
  const towerRoof = new T.MeshStandardMaterial({color:0x42494b,roughness:.83});
  const museumX = 47.5;
  box(museumX,5.6,-.4,8.2,11.2,24,museumBrick);
  for(const band of [1.01,4.06,7.53,10.72,11.35])box(museumX-4.1,band,-.4,.48,.20,24.3,band===1.01?base:trim);
  for(let bay=-5;bay<=5;bay++){
    const z=bay*1.93;
    box(museumX-4.21,6,z+.71,.33,9.3,.19,museumBrick);
    for(const y of [2.67,5.8,8.77]){
      box(museumX-4.24,y,z,.23,1.61,.94,trim);
      box(museumX-4.38,y,z,.086,1.29,.71,glass);
      box(museumX-4.45,y,z,.04,1.29,.048,dark);
    }
  }
  const spire = new T.ConeGeometry(1,1,4).rotateY(Math.PI/4);
  for (const [z,y,height,r] of [[-8.97,16.9,7.5,2.24],[8.65,16.9,7.5,2.24],[-3.4,14.4,4.8,1.25],[3.1,14.4,4.8,1.25]]){
    box(museumX-2.85,10.81,z,3.8,5.43,r*1.55,museumBrick);
    box(museumX-2.85,13.34,z,3.95,.28,r*1.62,trim);
    const roofCone = new T.Mesh(spire,towerRoof);
    roofCone.position.set(museumX-2.85,y,z);
    roofCone.scale.set(r,height,r);
    roofCone.castShadow=true;
    scene.add(roofCone);
    box(museumX-2.85,y+height/2+.24,z,.074,.53,.074,rail);
  }

  for (const z of [trackCenter-railHalfGauge,trackCenter+railHalfGauge]) {
    box(0,-.007,z,112,.034,.157,base);
    box(0,railTop-.012,z,112,.024,railHeadWidth,rail);
  }
  for (let x=-50;x<=50;x+=12.5) {
    const z = -7.35;
    box(x,2.96,z,.12,5.9,.12,dark);
    box(x,.52,z,.25,1.04,.25,base);
    box(x,5.69,-4.94,.055,.052,4.9,dark);
    box(x,5.03,trackCenter,.025,1.32,.025,dark);
    box(x,5.3,z+.22,.23,.19,.45,amber);
  }
  const cable = new T.Mesh(new T.CylinderGeometry(.014,.014,112,6),dark);
  cable.rotation.z = Math.PI/2;
  cable.position.set(0,4.39,trackCenter);
  scene.add(cable);

  // Keep the streets behind both ends and beyond the first row of facades filled in.
  for(const side of [-1,1]) {
    for(let i=0;i<17;i++){
      const x=-73+i*9.2, z=side*(21.6+random()*5), h=9+random()*8;
      box(x,h/2,z,9.12,h,8.2,walls[(i+2)%walls.length]);
      box(x,h,z,9.3,.24,8.45,roof);
      box(x+.33,h+.73,z,1.02,1.41,1.02,base);
      const front=z-side*4.12;
      for(let y=2.2;y<h-.55;y+=2.6)for(const offset of [-3,-1,1,3]){
        box(x+offset,y,front,1.05,1.53,.14,trim);
        box(x+offset,y,front-side*.09,.83,1.30,.045,glass);
      }
    }
    for(let i=-5;i<=5;i++){
      const x=side*82, z=i*8.6, h=10+random()*9;
      box(x,h/2,z,8.2,h,8.55,walls[(i+5)%walls.length]);
      box(x,h,z,8.37,.25,8.75,roof);
      for(let y=2.3;y<h-.4;y+=2.7)for(const offset of [-2.7,0,2.7]){
        box(x-side*4.12,y,z+offset,.12,1.4,1.04,trim);
        box(x-side*4.19,y,z+offset,.045,1.17,.83,glass);
      }
    }
  }

  // Small street furniture and fallen leaves hold the view beyond the figures.
  for (const [x,z] of [[-6.6,7.8],[7.8,7.8],[-12,-7.5],[13,-7.5]]) {
    box(x,.40,z,1.5,.08,.43,wood);
    box(x,.65,z+.2,1.5,.25,.07,wood);
    for(const dx of [-.55,.55])box(x+dx,.21,z,.08,.40,.39,dark);
  }
  for(const x of [-9.7,-8.9,6.8,7.55,8.2]) {
    const z = x<0 ? -7 : 7.25;
    box(x,.45,z,.59,.68,.61,wood,.4);
    for (const y of [.18,.66])box(x,y,z,.61,.065,.63,base,.4);
  }
  for (let i=0;i<630;i++) {
    const x = (random()-.5)*73;
    const z = (3.1+random()*6.3)*(random()<.55?1:-1);
    box(x,Math.abs(z)>6.55?.119:.001,z,.045+random()*.10,.006,.035+random()*.07,leaf[i%3],random()*Math.PI);
  }
  const geometry = new T.BoxGeometry();
  for (const [material, matrices] of batches) {
    const mesh = new T.InstancedMesh(geometry,material,matrices.length);
    matrices.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));
    mesh.castShadow = material!==sidewalk && !leaf.includes(material);
    mesh.receiveShadow = true;
    scene.add(mesh);
  }
  return obstacles;
}
