export function boundaryPath(geometry,project){
 const polygons=geometry?.type==='Polygon'?[geometry.coordinates]:geometry?.type==='MultiPolygon'?geometry.coordinates:[];
 return polygons.flatMap(polygon=>polygon.map(ring=>ring.length<4?'':ring.map((coordinate,i)=>{const [x,y]=project(coordinate[0],coordinate[1]);return (i?'L':'M')+x.toFixed(3)+','+y.toFixed(3);}).join('')+'Z')).filter(Boolean).join('');
}
