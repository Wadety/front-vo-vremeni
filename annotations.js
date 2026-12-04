import {saveStudy, study} from './study.js';

const HOLD_MS = 3500;
const distance = (a, b) => Math.hypot(a[0]-b[0], a[1]-b[1]);

export function wireAnnotations({map, atlas, el, point, announce, flush, stop}) {
  const layer = document.querySelector('#annotations');
  const controls = document.querySelector('#annotationControls');
  const stickerDialog = document.querySelector('#stickerDialog');
  let gesture = null;
  let selected = null;
  let mode = null;
  let hint = null;

  function persist(message) {
    announce(saveStudy('markings') ? message : 'Не удалось сохранить изменения в браузере');
  }

  function arrow(parent, from, to, hit = false, width = 4) {
    const d = `M${from.join(',')} L${to.join(',')}`;
    if (hit) el('path', {d, class:'study-arrow-hit'}, parent);
    el('path', {d, class:'study-map-arrow', style:`stroke-width:${width}`, 'marker-end':'url(#studyArrow)'}, parent);
  }

  function sticker(parent, item) {
    const labelGroup = el('g', {transform:`translate(${item.at.join(' ')}) scale(${item.scale || 1})`}, parent);
    const label = el('text', {x:12, y:-12}, labelGroup);
    label.textContent = item.text;
    labelGroup.prepend(el('rect', {x:4, y:-34, width:label.getComputedTextLength()+16, height:30, rx:5}));
    el('circle', {r:5}, labelGroup);
  }

  function editButton(parent, name, position, symbol, size, action) {
    const group = el('g', {
      class:'study-map-tool', transform:`translate(${position.join(' ')}) scale(${size})`,
      tabindex:0, role:'button', 'aria-label':name, 'data-action':action
    }, parent);
    el('circle', {r:18, class:'study-tool-hit'}, group);
    el('circle', {r:10}, group);
    if (symbol) el('path', {d:symbol}, group);
    el('title', {}, group).textContent = name;
  }

  function editFrame(parent, item, shape) {
    const bounds = shape.getBBox();
    const size = 1/(layer.getScreenCTM()?.a || 1);
    const pad = 6*size;
    const {x,y,width,height} = bounds;
    const right=x+width+pad, top=y-pad, bottom=y+height+pad;
    const frame=el('g', {class:'study-edit-frame'}, parent);
    el('rect', {x:x-pad,y:top,width:width+pad*2,height:height+pad*2,rx:3*size}, frame);
    editButton(frame,'Удалить отметку',[right+23*size,top-22*size],'m-4-4 8 8m0-8-8 8',size,'remove');
    if(item.type==='arrow'){
      editButton(frame,'Изменить ширину стрелки',[right, bottom+23*size],'M-4 4 4-4M0-4h4v4M0 4h-4V0',size,'width');
      const length=distance(item.from,item.to);
      const gap=Math.max(0,(38*size-length)/2);
      const axis=item.to.map((value,index)=>(value-item.from[index])/length);
      editButton(frame,'Начало стрелки',item.from.map((value,index)=>value-axis[index]*gap),'',size,'from');
      editButton(frame,'Конец стрелки',item.to.map((value,index)=>value+axis[index]*gap),'',size,'to');
    } else {
      editButton(frame,'Изменить размер стикера',[right,top],'M-4 4 4-4M0-4h4v4M0 4h-4V0',size,'scale');
      editButton(frame,'Изменить текст стикера',[right+13*size,bottom+13*size],'m-4 4 2-1 6-6-3-3-6 6Z',size,'text');
    }
  }

  function draw() {
    const focused = layer.contains(document.activeElement) ? document.activeElement : null;
    const focusAction = focused?.dataset.action;
    const focusIndex = focused?.closest('[data-mark-index]')?.dataset.markIndex;
    layer.replaceChildren();
    if (!study.enabled) return;
    study.markings.forEach((item,index)=>{
      const label=item.type==='arrow'?'Стрелка':`Стикер: ${item.text}`;
      const mark=el('g', {'data-mark-index':index}, layer);
      const shape=el('g', {
        class:item.type==='arrow'?'study-mark':'study-mark study-map-sticker',
        tabindex:0, role:'button', 'aria-label':label+' · редактировать'
      }, mark);
      if(item.type==='arrow') arrow(shape,item.from,item.to,true,item.width);
      else sticker(shape,item);
      if(item===selected) editFrame(mark,item,shape);
    });
    if (mode==='arrow' && gesture?.end) arrow(layer,gesture.start,gesture.end);
    if (focused && !gesture) {
      const mark=layer.querySelector(`[data-mark-index="${focusIndex}"]`);
      (focusAction && mark?.querySelector(`[data-action="${focusAction}"]`) || mark?.querySelector('.study-mark'))?.focus({preventScroll:true});
    }
  }

  function stopGesture() {
    if (!gesture) return;
    clearTimeout(gesture.timer);
    gesture.shape?.classList.remove('study-holding');
    const id=gesture.id;
    gesture=null;
    if (map.hasPointerCapture(id)) map.releasePointerCapture(id);
  }

  function cancel() {
    stopGesture();
    mode=hint=selected=null;
    map.classList.remove('is-annotating');
    controls.hidden=true;
    draw();
  }

  function openSticker(item) {
    const form=stickerDialog.querySelector('form');
    const input=form.querySelector('input');
    form.querySelector('[type=submit]').textContent=item?'Сохранить текст':'Выбрать место на карте';
    stickerDialog.querySelector('#stickerTitle').textContent=item?'Изменить стикер':'Создать стикер';
    input.value=item?.text || '';
    form.onsubmit=event=>{
      event.preventDefault();
      const text=input.value.trim();
      if (!text) return;
      stickerDialog.close();
      if (item) {
        item.text=text;
        draw();
        persist('Текст стикера сохранён');
      } else {
        hint=text;
        pick('sticker');
      }
    };
    stickerDialog.querySelector('.dossier-close').onclick=()=>stickerDialog.close();
    stickerDialog.showModal();
  }

  function pick(kind) {
    mode=kind;
    map.classList.add('is-annotating');
    controls.querySelector('span').textContent=kind==='arrow'
      ? 'Проведите стрелку по карте от начала до конца'
      : 'Нажмите на карту там, где будет стикер';
    controls.hidden=false;
    controls.querySelector('button').focus({preventScroll:true});
  }

  function begin(kind) {
    cancel();
    stop();
    flush();
    if(kind==='sticker') openSticker();
    else pick(kind);
  }

  function select(item) {
    selected=item;
    stop();
    flush();
    draw();
  }

  function act(item, action) {
    if(action==='remove'){
      study.markings=study.markings.filter(mark=>mark!==item);
      selected=null;
      draw();
      persist('Отметка удалена');
      map.focus({preventScroll:true});
    } else if(action==='text') openSticker(item);
  }

  function grab(event) {
    if (!study.enabled || event.button>0 || gesture) return;
    const mark=event.target.closest('[data-mark-index]');
    const item=study.markings[mark?.dataset.markIndex];
    const action=event.target.closest('[data-action]')?.dataset.action;
    if (!mode && !item) {
      if (selected) {selected=null;draw();}
      return;
    }
    event.preventDefault();
    event.stopImmediatePropagation();
    const start=point(event);
    const dragAction=!action && item===selected && !mode?'move':action;
    gesture={
      id:event.pointerId,start,item,action:dragAction,endpoint:item?.[action],
      client:[event.clientX,event.clientY],scale:item?.scale||1,width:item?.width||4,
      origin:item===selected&&item?(item.type==='arrow'?{from:item.from,to:item.to}:{at:item.at}):null
    };
    map.setPointerCapture(event.pointerId);
    if(mode || action || item===selected) return;
    const shape=mark.querySelector('.study-mark');
    shape.classList.add('study-holding');
    gesture.shape=shape;
    gesture.timer=setTimeout(()=>{
      shape.classList.remove('study-holding');
      select(item);
    },HOLD_MS);
  }

  function move(event) {
    if (gesture?.id!==event.pointerId) return;
    event.stopImmediatePropagation();
    const {item,action,start}=gesture;
    const end=point(event);
    if (gesture.shape && distance(gesture.client,[event.clientX,event.clientY])>9) {
      clearTimeout(gesture.timer);
      gesture.shape.classList.remove('study-holding');
    }
    if(mode==='arrow'){
      gesture.end=end;
      draw();
    } else if(action==='from'||action==='to'){
      const other=item[action==='from'?'to':'from'];
      const endpoint=gesture.endpoint.map((coordinate,index)=>coordinate+end[index]-start[index]);
      if(distance(endpoint,other)<9) return;
      item[action]=endpoint;
      gesture.changed=true;
      draw();
    } else if(action==='move' && distance(gesture.client,[event.clientX,event.clientY])>3){
      for(const [key,original] of Object.entries(gesture.origin)){
        item[key]=original.map((coordinate,index)=>coordinate+end[index]-start[index]);
      }
      gesture.changed=true;
      draw();
    } else if(action==='width'){
      item.width=Math.max(2,Math.min(14,gesture.width+(gesture.client[1]-event.clientY)/7));
      gesture.changed=true;
      draw();
    } else if(action==='scale'){
      const ratio=distance(end,item.at)/Math.max(1,distance(start,item.at));
      item.scale=Math.max(.45,Math.min(4,gesture.scale*ratio));
      gesture.changed=true;
      draw();
    }
  }

  function finish(event) {
    if (gesture?.id!==event.pointerId) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    const {item,action,start,changed,client}=gesture;
    stopGesture();
    if(mode){
      const end=point(event);
      if(mode==='arrow' && distance(start,end)<9){draw();return;}
      const created=mode==='arrow'?{type:mode,from:start,to:end}:{type:mode,at:end,text:hint};
      study.markings.push(created);
      cancel();
      persist('Отметка сохранена в этом браузере');
    } else if(changed) persist('Размер и положение сохранены');
    else if(action && distance(client,[event.clientX,event.clientY])<10) act(item,action);
  }

  function activate(event){
    const mark=event.target.closest('[data-mark-index]');
    if(!mark || !['Enter',' '].includes(event.key)) return;
    event.preventDefault();
    event.stopPropagation();
    const item=study.markings[mark.dataset.markIndex];
    const action=event.target.closest('[data-action]')?.dataset.action;
    if(action) act(item,action);
    else select(item);
  }

  map.addEventListener('pointerdown',grab,true);
  map.addEventListener('pointermove',move,true);
  map.addEventListener('pointerup',finish,true);
  map.addEventListener('pointercancel',event=>{
    if(gesture?.id!==event.pointerId)return;
    const changed=gesture.changed;
    stopGesture();
    draw();
    if(changed) persist('Изменения сохранены');
  },true);
  map.addEventListener('lostpointercapture',event=>{
    if(gesture?.id!==event.pointerId)return;
    const changed=gesture.changed;
    stopGesture();
    draw();
    if(changed)persist('Изменения сохранены');
  });
  layer.addEventListener('keydown',activate);
  atlas.addEventListener('contextmenu',event=>{if(gesture || event.target.closest('[data-mark-index]'))event.preventDefault();});
  controls.querySelector('button').onclick=cancel;
  draw();
  return {begin,draw,cancel,redrawSelection:()=>{if(selected && !gesture)draw();}};
}
