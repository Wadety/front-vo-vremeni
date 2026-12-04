import { Color } from 'three';

// The export left the ears in the coat mesh but gave their tips unpainted vertex colors.
export function restoreEarColors(wagon) {
  wagon.traverse(mesh=>{
    if(!mesh.isMesh || !/horse coat/i.test(mesh.material.name))return;
    const position=mesh.geometry.getAttribute('position');
    const color=mesh.geometry.getAttribute('color');
    if(!color)return;
    const shade=new Color(0,0,0);
    let samples=0;
    for(let i=0;i<position.count;i++){
      if(position.getY(i)<2.13||position.getY(i)>2.29)continue;
      shade.r+=color.getX(i);
      shade.g+=color.getY(i);
      shade.b+=color.getZ(i);
      samples++;
    }
    if(!samples)return;
    shade.multiplyScalar(.77/samples);
    for(let i=0;i<position.count;i++){
      const height=position.getY(i);
      if(height<2.31)continue;
      const weight=Math.min(1,(height-2.31)/.036);
      color.setXYZ(i,
        color.getX(i)*(1-weight)+shade.r*weight,
        color.getY(i)*(1-weight)+shade.g*weight,
        color.getZ(i)*(1-weight)+shade.b*weight
      );
    }
    color.needsUpdate=true;
  });
}
