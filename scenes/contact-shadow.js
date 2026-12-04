import * as T from 'three';

export function contactShadowFactory(scene,opacity=.39) {
  const size=64, data=new Uint8Array(size*size*4);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const dx=(x+.5)/size*2-1, dy=(y+.5)/size*2-1;
    const radius=dx*dx+dy*dy;
    data[(y*size+x)*4+3]=Math.round(255*Math.max(0,Math.exp(-4.3*radius)-.014));
  }
  const map=new T.DataTexture(data,size,size);
  map.magFilter=map.minFilter=T.LinearFilter;
  map.needsUpdate=true;
  const material=new T.MeshBasicMaterial({map,transparent:true,opacity,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
  const floor=new T.PlaneGeometry().rotateX(-Math.PI/2);
  return (x,z,width,depth)=>{
    const mesh=new T.Mesh(floor,material);
    mesh.scale.set(width,1,depth);
    mesh.position.set(x,-.009,z);
    scene.add(mesh);
    return mesh;
  };
}
