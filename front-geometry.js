export function extendFront(points,bounds){
 const result=points.map(p=>[...p]);
 const atY=(a,b,y)=>[Math.max(bounds.left,Math.min(bounds.right,a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]))),y];
 result.unshift(atY(points[0],points[1],bounds.top));
 result.push(atY(points.at(-1),points.at(-2),bounds.bottom));
 return result;
}
export function sampleFront(points,count=80){
 const first=points[0][1],last=points.at(-1)[1];let segment=0;
 return Array.from({length:count},(_,i)=>{const y=first+(last-first)*i/(count-1);while(segment<points.length-2&&points[segment+1][1]<y)segment++;const a=points[segment],b=points[segment+1],t=(y-a[1])/(b[1]-a[1]);return [a[0]+(b[0]-a[0])*t,y];});
}
