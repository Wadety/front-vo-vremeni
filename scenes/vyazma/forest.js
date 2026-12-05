import * as T from 'three';

export function plantForest(scene,trees,mobile) {
  let seed=38341;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const placements=[
    [[-4,-3],[-1.95,-3.3],[2.5,-4],[5.3,-6.8],[11.3,-4.8],[-6.3,-9],[2,-10],[11.5,-13]],
    [[-6.1,-3.5],[.6,-6.5],[5,-9.6],[13,-7.2],[-9,-13],[1.3,-16]],
    [[-4.9,-6.3],[4,-5.7],[14.5,-10],[-3.4,-12],[7.8,-13.1]],
    [[-7.5,-5.2],[1.4,-7.8],[6.9,-8.7],[15.1,-3.7],[-2.8,-16.2]]
  ];
  // Smaller, staggered trunks break the horizon past the clearing on both sides.
  for(let i=0;i<38;i++){
    const row=Math.floor(i/19), x=(i%19-9)*3.1+(random()-.5)*2;
    const z=-19.5-row*8-random()*4;
    placements[i%4===0 ? 1 : 0].push([x,z,.56+random()*.23]);
  }
  for(let i=0;i<12;i++){
    const side=i%2 ? 1 : -1;
    placements[i%3===0 ? 3 : 0].push([side*(16.5+random()*11),-17+random()*18,.52+random()*.35]);
  }
  const stamp=new T.Object3D();
  const transform=new T.Matrix4();
  trees.forEach((tree,index)=>{
    tree.updateMatrixWorld(true);
    const matrices=placements[index].filter(([, , scale],i)=> !mobile||!scale||i%3!==0).map(([x,z,scale])=>{
      stamp.position.set(x,-.033,z);
      stamp.rotation.set(0,random()*2*Math.PI,0);
      stamp.scale.setScalar(scale??(.64+random()*.28));
      stamp.updateMatrix();
      return stamp.matrix.clone();
    });
    tree.traverse(mesh=>{
      if(!mesh.isMesh)return;
      const batch=new T.InstancedMesh(mesh.geometry,mesh.material,matrices.length);
      matrices.forEach((matrix,i)=>batch.setMatrixAt(i,transform.multiplyMatrices(matrix,mesh.matrixWorld)));
      batch.castShadow=index===0||index===1;
      batch.receiveShadow=true;
      scene.add(batch);
    });
  });

  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=512;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#645642';
  ctx.fillRect(0,0,512,512);
  const litter=['#a17a4c','#885d39','#7a6846','#60513e','#504632','#39372b'];
  for(let i=0;i<23500;i++){
    const x=random()*512,y=random()*512, scale=1+random()*4;
    ctx.fillStyle=litter[i%litter.length];
    ctx.beginPath();
    ctx.ellipse(x,y,scale,scale*(.18+random()*.43),random()*Math.PI,0,2*Math.PI);
    ctx.fill();
  }
  for(let i=0;i<2400;i++){
    ctx.fillStyle=i%2?'#bba58977':'#29282066';
    ctx.fillRect(random()*512,random()*512,1+random()*5,1);
  }
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  texture.wrapS=texture.wrapT=T.RepeatWrapping;
  texture.repeat.set(28,28);
  texture.anisotropy=8;
  const ground=new T.PlaneGeometry(90,90,90,90).rotateX(-Math.PI/2);
  const points=ground.attributes.position;
  const tones=new Float32Array(points.count*3);
  const shade=new T.Color();
  for(let i=0;i<points.count;i++){
    const x=points.getX(i), z=points.getZ(i)-12;
    const patch=Math.sin(x*.72+z*.31)*Math.cos(z*.92)+.48*Math.sin(x*1.53-z*1.2);
    shade.setRGB(.78+patch*.094,.79+patch*.104,.72+patch*.12);
    tones.set([shade.r,shade.g,shade.b],i*3);
  }
  ground.setAttribute('color',new T.BufferAttribute(tones,3));
  const floor=new T.Mesh(ground,
    new T.MeshStandardMaterial({map:texture,bumpMap:texture,bumpScale:.035,roughness:.92,vertexColors:true}));
  floor.position.set(0,-.013,-12);
  floor.receiveShadow=true;
  scene.add(floor);

  const tuft=new T.BufferGeometry();
  const blades=[];
  for(let blade=0;blade<5;blade++){
    const angle=blade*2.399, x=Math.cos(angle), z=Math.sin(angle);
    const height=.15+random()*.23;
    blades.push(-z*.018,0,x*.018,z*.018,0,-x*.018,x*.1,height,z*.1);
  }
  tuft.setAttribute('position',new T.Float32BufferAttribute(blades,3));
  tuft.computeVertexNormals();
  const count=mobile?410:790;
  const grass=new T.InstancedMesh(tuft,new T.MeshStandardMaterial({side:T.DoubleSide,roughness:1}),count);
  const colors=[new T.Color(0x54583b),new T.Color(0x68603c),new T.Color(0x7d6943),new T.Color(0x454c39)];
  for(let i=0;i<count;i++){
    const x=(random()-.5)*34, z=5.5-random()*25;
    const edge=Math.abs(x)>3.5||z<-3.2;
    const scale=(edge?.85:.33)*(.52+random()*.88);
    stamp.position.set(x,-.011,z);
    stamp.rotation.set(0,random()*Math.PI*2,0);
    stamp.scale.setScalar(scale);
    stamp.updateMatrix();
    grass.setMatrixAt(i,stamp.matrix);
    grass.setColorAt(i,colors[i%colors.length]);
  }
  grass.receiveShadow=true;
  scene.add(grass);
}
