export const MAP_EXTENT={west:30.5,east:40.5,north:58.2,south:51.8};
const merc=lat=>180/Math.PI*Math.log(Math.tan(Math.PI/4+lat*Math.PI/360));
export const project=(lon,lat)=>[(lon-29)*280,(merc(59)-merc(lat))*280];
const northwest=project(MAP_EXTENT.west,MAP_EXTENT.north),southeast=project(MAP_EXTENT.east,MAP_EXTENT.south);
export const MAP_BOUNDS={left:northwest[0],top:northwest[1],right:southeast[0],bottom:southeast[1]};
export function zoomLimits(viewport,bounds=MAP_BOUNDS){
 const min=Math.max(.29,viewport.width/(bounds.right-bounds.left),viewport.height/(bounds.bottom-bounds.top));
 return {min,max:Math.max(4.3,min)};
}
export function limitZoom(value,viewport,bounds=MAP_BOUNDS){
 const {min,max}=zoomLimits(viewport,bounds);
 return Math.max(min,Math.min(max,typeof value==='number'&&!Number.isNaN(value)?value:min));
}
export function constrainCamera(camera,viewport,bounds=MAP_BOUNDS){
 const originalZoom=Number.isFinite(camera.z)&&camera.z>0?camera.z:1,z=limitZoom(camera.z,viewport,bounds),ratio=z/originalZoom;
 const cx=viewport.width/2,cy=viewport.height/2;
 const x=cx-(cx-(Number.isFinite(camera.x)?camera.x:0))*ratio,y=cy-(cy-(Number.isFinite(camera.y)?camera.y:0))*ratio;
 return {x:Math.max(viewport.width-bounds.right*z,Math.min(-bounds.left*z,x)),y:Math.max(viewport.height-bounds.bottom*z,Math.min(-bounds.top*z,y)),z};
}
export function zoomCamera(camera,factor,origin,viewport,bounds=MAP_BOUNDS){
 const z=limitZoom(camera.z*factor,viewport,bounds),ratio=z/camera.z;
 return constrainCamera({x:origin.x-(origin.x-camera.x)*ratio,y:origin.y-(origin.y-camera.y)*ratio,z},viewport,bounds);
}
