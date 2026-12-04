import * as T from 'three';

function canvas2d(width, height = width) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return [canvas,canvas.getContext('2d')];
}

function tiled(canvas, x, y, isColor = false) {
  const texture = new T.CanvasTexture(canvas);
  if (isColor) texture.colorSpace = T.SRGBColorSpace;
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.repeat.set(x,y);
  texture.anisotropy = 8;
  return texture;
}

export function paving(stones, repeatX, repeatY, random, frost = false) {
  const size = 512;
  const [color,paint] = canvas2d(size);
  const [height,relief] = canvas2d(size);
  const [roughness,rough] = canvas2d(size);
  for (const [ctx,fill] of [[paint,'#4a4945'],[relief,'#252525'],[rough,'#dddddd']]) {
    ctx.fillStyle = fill;
    ctx.fillRect(0,0,size,size);
  }
  const span = stones ? 32 : 64;
  for(let row=0;row<16;row++) {
    const y = row*32;
    for(let column=-1;column<size/span;column++) {
      const x = column*span+((row%2)*span/2);
      const tone = Math.floor((frost ? 120 : stones ? 79 : 115)+random()*41);
      const round = stones ? 2+random()*5 : 1.4;
      const gap = .9+random()*1.85;
      const light = paint.createLinearGradient(x,y,x+span,y+32);
      light.addColorStop(0,`rgb(${tone+13} ${tone+10} ${tone+5})`);
      light.addColorStop(.55,`rgb(${tone+4} ${tone+3} ${tone})`);
      light.addColorStop(1,`rgb(${tone-14} ${tone-14} ${tone-16})`);
      for (const [ctx,fill] of [[paint,light],[relief,'#9f9f9f'],[rough,random()<.34?'#757575':'#c4c4c4']]) {
        ctx.fillStyle = fill;
        ctx.beginPath();
        ctx.roundRect(x+gap,y+gap,span-2*gap,32-2*gap,round);
        ctx.fill();
      }
    }
  }
  for(let i=0;i<25000;i++) {
    const x = random()*size, y = random()*size, w = .5+random()*4, h = .6+random()*2.5;
    paint.fillStyle = i%2?'#eee5d51e':'#12151525';
    paint.fillRect(x,y,w,h);
    relief.fillStyle = i%2?'#eeeeee25':'#15151531';
    relief.fillRect(x,y,w,h);
  }
  if(frost) {
    for(let i=0;i<680;i++) {
      const x=random()*size, y=random()*size, radius=3+random()*16;
      const veil = paint.createRadialGradient(x,y,0,x,y,radius);
      veil.addColorStop(0,'#e1e8ed71');
      veil.addColorStop(1,'#dce6ec00');
      paint.fillStyle=veil;
      paint.fillRect(x-radius,y-radius,radius*2,radius*2);
    }
  }
  return new T.MeshStandardMaterial({
    map:tiled(color,repeatX,repeatY,true),
    bumpMap:tiled(height,repeatX,repeatY), bumpScale:stones?.042:.023,
    roughnessMap:tiled(roughness,repeatX,repeatY), roughness:.82,
    metalness:stones?.11:0, envMapIntensity:stones?.65:.42
  });
}

export function plaster(random) {
  const [canvas,ctx] = canvas2d(512);
  ctx.fillStyle='#dedbd4';
  ctx.fillRect(0,0,512,512);
  for(let i=0;i<230;i++) {
    const x=random()*512, y=random()*512, radius=3+random()*52;
    const blot = ctx.createRadialGradient(x,y,0,x,y,radius);
    blot.addColorStop(0,i%2?'#57483523':'#fffffc55');
    blot.addColorStop(1,'#99999900');
    ctx.fillStyle = blot;
    ctx.fillRect(x-radius,y-radius,2*radius,2*radius);
  }
  for(let i=0;i<14500;i++) {
    ctx.fillStyle=i%2?'#f8f2e345':'#322a2633';
    ctx.fillRect(random()*512,random()*512,.6+random()*2.4,.7+random()*2);
  }
  return {map:tiled(canvas,1,1,true),bumpMap:tiled(canvas,1,1),bumpScale:.038};
}

export function dampPaving(random) {
  const [canvas,ctx] = canvas2d(1024,256);
  for(let i=0;i<105;i++) {
    const x=random()*1024, y=15+random()*230, radius=6+random()*38;
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(.88+random()*.8,.32+random()*.55);
    const stain = ctx.createRadialGradient(0,0,1,0,0,radius);
    stain.addColorStop(0,'#252d3280');
    stain.addColorStop(.4,'#272f343d');
    stain.addColorStop(1,'#272f3400');
    ctx.fillStyle = stain;
    ctx.fillRect(-radius,-radius,radius*2,radius*2);
    ctx.restore();
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return new T.MeshStandardMaterial({
    map,transparent:true,depthWrite:false,roughness:.39,metalness:.17,envMapIntensity:1.18
  });
}

export function overcastSky(winter = false) {
  const [canvas,ctx] = canvas2d(1024,512);
  const sky = ctx.createLinearGradient(0,0,0,512);
  const stops = winter
    ? [[0,'#708198'],[.27,'#9baabb'],[.5,'#c1cbd2'],[.64,'#97a0a8'],[1,'#52595f']]
    : [[0,'#758394'],[.27,'#96a2ab'],[.5,'#c9c4b7'],[.64,'#a29a8c'],[1,'#494740']];
  for (const [stop,color] of stops) sky.addColorStop(stop,color);
  ctx.fillStyle = sky;
  ctx.fillRect(0,0,1024,512);
  for(let i=0;i<25;i++) {
    const x = (i*139)%1024, y = 47+(i*71)%204;
    for(const offset of [-1024,0,1024]){
      ctx.save();
      ctx.translate(x+offset,y);
      ctx.scale(3.6,1);
      const fade = ctx.createRadialGradient(0,0,0,0,0,19+i%9);
      fade.addColorStop(0,i%3?'#e0e0d94a':'#535e6c2b');
      fade.addColorStop(1,'#eeeeee00');
      ctx.fillStyle = fade;
      ctx.fillRect(-32,-32,64,64);
      ctx.restore();
    }
  }
  const texture = new T.CanvasTexture(canvas);
  texture.mapping = T.EquirectangularReflectionMapping;
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}
