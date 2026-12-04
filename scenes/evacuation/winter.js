import * as T from 'three';

function paintSnow(random, sidewalk = false) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');
  for (let i=0;i<2100;i++) {
    const x=random()*1024, y=random()*384;
    const wave=13*Math.sin(x*.014)+7*Math.cos(x*.039);
    const packed=Math.min(Math.abs(y-120-wave),Math.abs(y-241-wave));
    if(!sidewalk && packed<10 && random()<.91)continue;
    const r=2+random()*22;
    const opacity=sidewalk ? .28+random()*.30 : .15+random()*.30;
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(1.4+random(),.32+random()*.6);
    const fade=ctx.createRadialGradient(0,0,1,0,0,r);
    fade.addColorStop(0,'rgba(235,240,244,'+opacity+')');
    fade.addColorStop(.6,'rgba(227,235,241,'+(opacity*.78)+')');
    fade.addColorStop(1,'rgba(224,231,237,0)');
    ctx.fillStyle=fade;
    ctx.fillRect(-r,-r,r*2,r*2);
    ctx.restore();
  }
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=8;
  return new T.MeshStandardMaterial({map,transparent:true,depthWrite:false,roughness:.96});
}

export function addWinterStreet(scene) {
  let seed=807;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const snow=new T.MeshStandardMaterial({color:0xe4ebf0,roughness:.98});
  const iron=new T.MeshStandardMaterial({color:0x494445,roughness:.8,metalness:.38,flatShading:true});
  const flange=new T.MeshStandardMaterial({color:0x605952,roughness:.84,metalness:.27,flatShading:true});

  for(const [w,d,y,z,walk] of [[103,12.55,-.017,0,false],[103,4.39,.116,-8.6,true],[103,4.39,.116,8.6,true]]) {
    const cover=new T.Mesh(new T.PlaneGeometry(w,d),paintSnow(random,walk));
    cover.rotation.x=-Math.PI/2;
    cover.position.set(0,y,z);
    cover.receiveShadow=true;
    scene.add(cover);
  }
  const driftShape=new T.IcosahedronGeometry(1,2);
  const drift=new T.InstancedMesh(driftShape,snow,230);
  const stamp=new T.Object3D();
  for(let i=0;i<drift.count;i++) {
    const x=-55+110*random(), side=i%2 ? 1 : -1;
    const z=side*(6.5+random()*3.95);
    stamp.position.set(x,.108,z);
    stamp.rotation.set(0,random()*Math.PI,0);
    stamp.scale.set(.21+random()*.71,.018+random()*.08,.13+random()*.39);
    stamp.updateMatrix();
    drift.setMatrixAt(i,stamp.matrix);
  }
  drift.receiveShadow=true;
  scene.add(drift);

  const silhouette=new T.Group();
  const spar=new T.BoxGeometry();
  function piece(parent,meshMaterial,x,y,z,w,h,d) {
    const block=new T.Mesh(spar,meshMaterial);
    block.position.set(x,y,z);
    block.scale.set(w,h,d);
    block.castShadow=true;
    block.receiveShadow=true;
    parent.add(block);
  }
  for(const [yaw,roll,length] of [[.17,.83,1.94],[2.29,.91,2.12],[4.19,1.01,1.99]]) {
    const arm=new T.Group();
    arm.rotation.set(.13,yaw,roll,'YXZ');
    piece(arm,iron,0,0,0,.075,length,.112);
    piece(arm,flange,.043,0,0,.10,length,.039);
    piece(arm,iron,-.051,0,.043,.047,length,.053);
    for(let i=0;i<4;i++){
      const end=.48+i*.13;
      piece(arm,snow,-.06,end,.018,.041,.11+random()*.11,.083+random()*.027);
    }
    silhouette.add(arm);
  }
  const obstacles=[];
  for(const [x,z,yaw,scale] of [
    [-5.18,1.88,.4,1.13],[-8.38,-6.02,2.1,.90],[-4.65,-5.92,1.34,.92],
    [4.82,-6.18,-.64,1.04],[8.18,2.23,.17,1.12],[12.2,3.02,1.28,.96],
    [17.4,4.72,2.43,1.03],[14.5,-5.4,.86,.94],[23.2,-5.18,2.29,.92]
  ]) {
    const prop=silhouette.clone();
    prop.scale.setScalar(scale);
    prop.position.set(x,.72*scale,z);
    prop.rotation.y=yaw;
    scene.add(prop);
    obstacles.push(new T.Box3().setFromObject(prop).expandByScalar(.32));
  }
  return obstacles;
}
