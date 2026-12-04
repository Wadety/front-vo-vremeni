import { CatmullRomCurve3, MathUtils, Vector3 } from 'three';

// Start behind the column, climb as the square opens up, then face the cathedral.
export const route = new CatmullRomCurve3([
  [3.7,2.55,20.2],[8.65,2.75,16.3],[11.3,3.55,10.5],
  [13.1,4.85,3.7],[15,6.15,-4.8],[14.5,8.3,-13.6],
  [13.2,9.95,-18.7],[10.45,8.55,-22.4]
].map(point=>new Vector3(...point)));
route.arcLengthDivisions=400;
route.updateArcLengths();

const gaze = new CatmullRomCurve3([
  [-.4,2.55,1.4],[-.65,2.1,-6.5],[.55,2.7,-13.5],
  [2.4,4.7,-22.6],[5.3,9.1,-40.7],[6.5,14.4,-55.5]
].map(point=>new Vector3(...point)));

export function lookAlongColumn(progress,target) {
  return gaze.getPoint(MathUtils.clamp(progress,0,1),target);
}

export function clearRail(obstacles, margin = .62) {
  const point = new Vector3();
  for (let step = 0; step <= 1400; step++) {
    route.getPointAt(step / 1400, point);
    if (point.y < margin || obstacles.some(box => box.containsPoint(point))) return false;
  }
  return true;
}
