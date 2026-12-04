import { MathUtils } from 'three';

const range = document.querySelector('#route');
const previous = document.querySelector('#previous');
const next = document.querySelector('#next');
let requested = 0;
let pointer = null;

function setTravel(value) {
  requested = MathUtils.clamp(value,0,1);
  range.value = Math.round(requested*1000);
  range.setAttribute('aria-valuetext', Math.round(requested*100)+'% маршрута');
  previous.disabled = requested <= 0;
  next.disabled = requested >= 1;
}

export function wireControls(stage) {
  for (const control of [range,previous,next]) control.disabled = false;
  setTravel(0);
  range.addEventListener('input',()=>setTravel(Number(range.value)/1000));
  previous.addEventListener('click',()=>setTravel(requested-.09));
  next.addEventListener('click',()=>setTravel(requested+.09));
  stage.addEventListener('wheel',event=>{
    event.preventDefault();
    const delta = (event.deltaMode===1 ? 32 : event.deltaMode===2 ? stage.clientHeight : 1)*event.deltaY;
    setTravel(requested-MathUtils.clamp(delta,-280,280)/2750);
  },{passive:false});
  stage.addEventListener('pointerdown',event=>{
    if(event.pointerType==='mouse'||!event.isPrimary)return;
    pointer = {id:event.pointerId,y:event.clientY};
    stage.setPointerCapture(event.pointerId);
  });
  stage.addEventListener('pointermove',event=>{
    if(pointer?.id!==event.pointerId)return;
    const distance = pointer.y-event.clientY;
    pointer.y = event.clientY;
    setTravel(requested+distance/1150);
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture']){
    stage.addEventListener(type,event=>{if(pointer?.id===event.pointerId)pointer=null;});
  }
  stage.addEventListener('keydown',event=>{
    const steps={ArrowUp:.04,ArrowDown:-.04,PageUp:.15,PageDown:-.15};
    if(event.key==='Home'||event.key==='End'){
      event.preventDefault();
      setTravel(event.key==='Home'?0:1);
    }else if(steps[event.key]){
      event.preventDefault();
      setTravel(requested+steps[event.key]);
    }
  });
}

export function wireMapBack() {
  function returnToMap(event) {
    if(window.parent===window)return;
    event.preventDefault();
    window.parent.postMessage('close-atlas-scene',location.origin);
  }

  document.querySelector('#mapBack').addEventListener('click',returnToMap);
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape')returnToMap(event);
  });
}

export const travel = () => requested;
