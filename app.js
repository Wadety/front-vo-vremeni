import {cities,latitudes,snapshots,routes} from './map-data.js';
import {chapterFor,eventDate,eventTargets,palette} from './experience.js';
import {project,constrainCamera,zoomCamera,limitZoom,zoomLimits,MAP_BOUNDS} from './camera.js';
import {boundaryPath} from './boundaries.js';
import {extendFront,sampleFront} from './front-geometry.js';
import {dossierPhotos,eventPhotoIds} from './dossier-photos.js';
import {applyTheme, study, saveStudy, loadLocalEvents, openEditor, deleteLocalEvent} from './study.js';
import {wireAnnotations} from './annotations.js';
import {occupationStories} from './occupation-stories.js?v=local-images';
import {cityStories} from './city-stories.js';
import {createArticles, researchSources, distinctSources} from './articles.js?v=local-images';

applyTheme();
const phone=document.documentElement.dataset.device==='phone';
let mobilePoints=null,mobileFrame=0,panelReturn=null;
const important=e=>study.importance[e.id] ?? (e.kind==='main');
const eventTitle=e=>`<span data-title-id="${e.id}" class="event-name${important(e)?' is-important':''}">${important(e)?'<i class="importance-mark" aria-label="Главное событие">!</i>':''}<span class="event-name-text">${escape(e.title)}</span></span>`;
const $=s=>document.querySelector(s);
const NS='http://www.w3.org/2000/svg';
const el=(tag,attrs={},parent)=>{const n=document.createElementNS(NS,tag);for(const [k,v]of Object.entries(attrs))n.setAttribute(k,v);if(parent)parent.append(n);return n;};
const escape=s=>String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const path=points=>points.map((p,i)=>(i?'L':'M')+p.map(n=>n.toFixed(1)).join(',')).join(' ');
const dateMs=d=>Date.parse(d+'T12:00:00Z');
const iso=d=>new Date(d).toISOString().slice(0,10);
const DAY=86400000,START=dateMs('1941-06-22'),END=dateMs('1942-04-20'),BATTLE=dateMs('1941-09-30'),PX=80;
const shortDate=d=>new Date(dateMs(d)).toLocaleDateString('ru-RU',{day:'2-digit',month:'2-digit',year:'numeric',timeZone:'UTC'});
const longDate=d=>new Date(dateMs(d)).toLocaleDateString('ru-RU',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
const compactEventDate=eventDate;
const fmtDate=d=>new Date(d).toLocaleDateString('ru-RU',{day:'numeric',month:'long',timeZone:'UTC'});
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const map=$('#map'),atlas=$('#atlas'),world=$('#world'),consoleEl=$('#console'),timeline=$('#timeline'),track=$('#track');
let data,events,dates,current='1941-06-22',selected=null,panelType=null,playing=false,playTimer,toastTimer,scrollTimer,scrollFrame,programmatic=false,lastSnapshot='',militaryLayer=null,mouseDrag=null,ignoreClickUntil=0;
let eventColors=[],chapterTimer,typingTimer,chapterEndTimer,chapterActive=false,chapterToken=0,lastChapter=null,chapterPending=null;
let cityBoundaries=new Map();
let camera={x:0,y:0,z:innerWidth<600?.68:.77};
let pointers=new Map(),gesture=null,viewport={width:innerWidth,height:innerHeight};
let activeCity=null;
let annotations, timelineMarkers=[];
const dayPlural = new Intl.PluralRules('ru');
const dayNouns = {one:'день',few:'дня',many:'дней',other:'дня'};
const mainKnown=new Set(['Москва','Калинин','Клин','Волоколамск','Истра','Можайск','Наро-Фоминск','Калуга','Тула','Серпухов','Дмитров','Яхрома','Перемилово','Красная Поляна','Малоярославец','Брянск','Елец']);
const findCity=name=>cities.find(c=>c.name===name);
function announce(message){clearTimeout(toastTimer);$('#toast').textContent=message;$('#toast').classList.add('show');toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),3500);}
function reveal(){consoleEl.dataset.state=panelType?'3':'1';$('#closeInfo').hidden=!panelType;consoleEl.inert=chapterActive;$('#restorePanel').classList.remove('visible');$('#restorePanel').setAttribute('aria-hidden','true');$('#restorePanel').tabIndex=-1;}
function hideInterface(){consoleEl.dataset.state='0';consoleEl.inert=true;$('#restorePanel').classList.add('visible');$('#restorePanel').setAttribute('aria-hidden','false');$('#restorePanel').tabIndex=0;}
function updateCamera(){clampCamera();const transform=`translate(${camera.x} ${camera.y}) scale(${camera.z})`;world.setAttribute('transform',transform);$('#annotations').setAttribute('transform',transform);annotations?.redrawSelection();for(const c of cities){if(!c.node)continue;const prominent=c.name==='Перемилово'||c.name==='Яхрома'||eventColors.some(t=>t.city===c);c.node.style.display=c.rank===3&&camera.z<1.35&&!prominent?'none':c.rank===2&&camera.z<.59&&!prominent?'none':'';const offset=c.name==='Перемилово'?[9,-5]:[0,0];c.screenPoint=[camera.x+c.point[0]*camera.z+offset[0],camera.y+c.point[1]*camera.z+offset[1]];c.node.setAttribute('transform',`translate(${c.point[0]+offset[0]/camera.z} ${c.point[1]+offset[1]/camera.z})`);c.dot.setAttribute('r',(c.rank===0?6:c.name==='Перемилово'?3:4)/camera.z);c.dot.setAttribute('stroke-width',2/camera.z);c.accent.setAttribute('r',10/camera.z);c.accent.setAttribute('stroke-width',1.5/camera.z);c.ring.setAttribute('r',(c.rank===0?20:11)/camera.z);c.ring.setAttribute('stroke-width',1/camera.z);}layoutLabels();}
function layoutLabels(){
 const heading=$('.map-heading').getBoundingClientRect(),north=$('.north').getBoundingClientRect();
 const blocked=[{left:heading.left-8,right:heading.right+8,top:heading.top-8,bottom:heading.bottom+8},{left:north.left-8,right:north.right+8,top:north.top-8,bottom:north.bottom+8}],placed=[];
 const intersects=(a,b,gap=5)=>a.left<b.right+gap&&a.right>b.left-gap&&a.top<b.bottom+gap&&a.bottom>b.top-gap;
 const priority=c=>c.rank===0?-10:c.name==='Перемилово'?-9:c.name==='Дмитров'?-8:c.name==='Яхрома'?-7:eventColors.some(t=>t.city===c)?-5:c.rank;
 const visible=cities.filter(c=>c.node&&c.node.style.display!=='none'&&c.screenPoint[0]>-12&&c.screenPoint[0]<innerWidth+12&&c.screenPoint[1]>-12&&c.screenPoint[1]<innerHeight+12);
 const markers=visible.map(c=>({city:c,left:c.screenPoint[0]-6,right:c.screenPoint[0]+6,top:c.screenPoint[1]-6,bottom:c.screenPoint[1]+6}));
 for(const c of cities){c.labelNode.style.display='none';c.labelLeader.style.display='none';}
 for(const c of visible.toSorted((a,b)=>priority(a)-priority(b))){
  const [sx,sy]=c.screenPoint,font=c.rank===0?(innerWidth<600?26:30):Math.min(c.rank===1?19:17,Math.max(c.rank===1?14:13,15+Math.log2(camera.z)*1.6));
  c.labelNode.style.display='';c.labelText.setAttribute('font-size',font);const w=c.labelText.getComputedTextLength()||c.name.length*font*.57,h=font+6;
  const preferred=c.name==='Перемилово'?[24,-5,'start']:c.name==='Дмитров'?[18,-23,'start']:c.name==='Яхрома'?[20,31,'start']:c.anchor==='end'?[-16,c.dy??-10,'end']:[c.rank===0?29:16,c.dy??-10,'start'];
  const candidates=[preferred,[18,-10,'start'],[18,23,'start'],[-18,-10,'end'],[-18,23,'end'],[0,-29,'middle'],[0,43,'middle']];
  for(const distance of [50,75,100,135])candidates.push([distance,-20,'start'],[-distance,-20,'end'],[distance,35,'start'],[-distance,35,'end'],[0,-distance,'middle'],[0,distance,'middle']);
  let chosen=null;
  for(const [dx,dy,anchor]of candidates){const x=sx+dx-(anchor==='end'?w:anchor==='middle'?w/2:0),y=sy+dy;const rect={left:x-5,right:x+w+5,top:y-font-2,bottom:y+5};if(rect.left<8||rect.right>innerWidth-8||rect.top<8||rect.bottom>innerHeight-8)continue;if(blocked.some(b=>intersects(rect,b))||placed.some(b=>intersects(rect,b))||markers.some(b=>b.city!==c&&intersects(rect,b,2)))continue;chosen={x,y,rect};break;}
  if(!chosen){c.labelNode.style.display='none';continue;}
  const {x,y,rect}=chosen;c.labelNode.style.display='';c.labelLeader.style.display='';c.labelText.setAttribute('x',x);c.labelText.setAttribute('y',y);c.labelBox.setAttribute('x',rect.left);c.labelBox.setAttribute('y',rect.top);c.labelBox.setAttribute('width',rect.right-rect.left);c.labelBox.setAttribute('height',h+3);const ex=Math.max(rect.left,Math.min(rect.right,sx)),ey=Math.max(rect.top,Math.min(rect.bottom,sy));c.labelLeader.setAttribute('d',`M${sx},${sy}L${ex},${ey}`);c.labelLeader.style.opacity=Math.hypot(ex-sx,ey-sy)>22?'.55':'0';placed.push(rect);
 }
 for(const t of $('#geolabels').children){const bbox=t.getBoundingClientRect();t.style.opacity=placed.some(r=>intersects(bbox,r))||blocked.some(r=>intersects(bbox,r))?'0':'';}
}
function resetCamera(){const p=project(innerWidth<600?37.43:innerWidth<1000?36.85:36.15,55.76);camera.z=innerWidth<600?.88:innerWidth<1000?.75:.86;camera.x=innerWidth*.5-p[0]*camera.z;camera.y=innerHeight*.36-p[1]*camera.z;updateCamera();}
function zoomAt(factor,x=innerWidth/2,y=innerHeight*.4){camera=zoomCamera(camera,factor,{x,y},{width:innerWidth,height:innerHeight});updateCamera();}
function clampCamera(){camera=constrainCamera(camera,{width:innerWidth,height:innerHeight});}
function drawGeography(rivers){
 for(const r of rivers){el('path',{d:path(r.coords.map(p=>project(...p))),class:'river'},$('#rivers'));}
 for(const names of routes){const points=names.map(findCity).filter(Boolean).map(c=>project(c.lon,c.lat));el('path',{d:path(points),class:'route'},$('#routes'));}
 for(const [name,lon,lat,angle]of [['В О Л Г А',35.2,56.92,-15],['О К А',37.7,54.96,15],['Москва-река',37.15,55.69,25],['Д Н Е П Р',32.0,54.95,-40]]){const [x,y]=project(lon,lat);el('text',{x,y,class:'geo-label',transform:`rotate(${angle} ${x} ${y})`},$('#geolabels')).textContent=name;}
 for(const c of cities){
  const [x,y]=project(c.lon,c.lat);c.point=[x,y];const g=el('g',{transform:`translate(${x} ${y})`,class:`city ${c.rank===0?'capital':c.rank===1?'major':''}`,'aria-hidden':'true','data-city':c.name},$('#cities'));
  c.ring=el('circle',{r:20,class:'city-ring'},g);c.accent=el('circle',{r:12,class:'event-accent',fill:'none',stroke:'var(--city-neutral)'},g);c.dot=el('circle',{r:5,class:'city-dot',fill:'var(--city-neutral)'},g);const t=el('title',{},g);t.textContent=c.name;c.titleNode=t;c.node=g;
  c.labelNode=el('g',{class:`city-label${c.rank===0?' capital':''}`,tabindex:'0',role:'button','aria-label':c.name,'data-city':c.name},$('#mapLabels'));c.labelLeader=el('path',{class:'label-leader'},$('#labelLeaders'));c.labelBox=el('rect',{rx:4,class:'label-backdrop'},c.labelNode);c.labelText=el('text',{'text-anchor':'start'},c.labelNode);c.labelText.textContent=c.name;
  c.labelNode.addEventListener('click',()=>{if(Date.now()>ignoreClickUntil)openCity(c);});c.labelNode.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();openCity(c);}});
 }
}
function cityStatus(c){
 if(c.freedEnd&&current>=c.freed&&current<=c.freedEnd)return{fill:'url(#splitCity)',text:'Освобождение 4-5 января: дата требует сверки'};
 if(c.freed&&current>=c.freed)return{fill:'var(--red)',text:'Под контролем советских войск'};
 if(c.partial&&current>=c.partial)return{fill:'url(#splitCity)',text:'Немецкими войсками занята западная часть города'};
 if(c.takenEnd&&current>=c.taken&&current<c.takenEnd)return{fill:'url(#splitCity)',text:'Занятие города датируется 25-27 ноября; точный день не установлен'};
 if(c.taken&&current>=c.taken)return{fill:'var(--blue)',text:'Под контролем немецких войск'};
 if(c.always||mainKnown.has(c.name)&&(c.taken||c.partial))return{fill:'var(--red)',text:'Под контролем советских войск'};
 return{fill:'var(--city-neutral)',text:'Географический ориентир; статус на эту дату не уточнён'};
}
function updateCities(){for(const c of cities){const s=cityStatus(c);c.dot.setAttribute('fill',s.fill);c.titleNode.textContent=c.name+(c.modern?' (ныне '+c.modern+')':'')+' · '+s.text;c.labelNode.setAttribute('aria-label',c.titleNode.textContent);}}
function setMapNote(message){const link=document.createElement('a');link.href='https://www.openstreetmap.org/copyright';link.target='_blank';link.rel='noopener noreferrer';link.textContent='© OpenStreetMap';link.style.cssText='color:inherit;font:inherit;pointer-events:auto;text-underline-offset:2px';$('#mapNote').replaceChildren(document.createTextNode(message+' · '),link);}
function snapshotFor(d){return snapshots.filter(s=>s[0]<=d).at(-1);}
function clearEventColors(){eventColors=[];$('#eventRegions').classList.remove('active');$('#world').classList.remove('event-selected');for(const c of cities){c.labelNode.classList.remove('is-event');c.labelNode.style.removeProperty('--event-color');c.accent.style.opacity='0';}updateCamera();}
function focusEvent(e){
 const targets=eventTargets(e,cities),colors=palette(targets.length);eventColors=targets.map((target,i)=>({...target,color:colors[i]}));
 const layer=$('#eventRegions');for(const old of layer.children){old.classList.add('region-leave');setTimeout(()=>old.remove(),reduced?0:650);}
 const group=el('g',{class:'region-enter','data-event-id':e.id},layer);let boundaryCount=0;for(const t of eventColors){const feature=cityBoundaries.get(t.city.name);if(!feature)continue;const d=boundaryPath(feature.geometry,project);if(!d)continue;el('path',{d,fill:t.color,class:'event-region','fill-rule':'evenodd','data-city':t.city.name,'data-boundary-source':feature.properties.source},group);boundaryCount++;}
 layer.classList.toggle('active',boundaryCount>0);$('#world').classList.toggle('event-selected',boundaryCount>0);$('#selection').replaceChildren();
 for(const c of cities){const target=eventColors.find(t=>t.city===c);c.labelNode.classList.toggle('is-event',!!target);if(target){c.labelNode.style.setProperty('--event-color',target.color);c.accent.setAttribute('stroke',target.color);c.accent.style.opacity='1';}else{c.labelNode.style.removeProperty('--event-color');c.accent.style.opacity='0';}}
 updateCamera();return eventColors;
}
function drawMilitary(force=false){
 const snap=snapshotFor(current),snapDate=snap?.[0]||'prologue',phase=current<'1941-12-05'?'defense':'advance',key=snapDate+'-'+phase;
 if(!force&&key===lastSnapshot){setMapNote(snap?'Обобщённая схема · опорная дата '+shortDate(snapDate):'Пролог · положение фронта не показано');return;}
 lastSnapshot=key;
 if(phone){cancelAnimationFrame(mobileFrame);$('#military').replaceChildren();$('#territories').replaceChildren();militaryLayer=null;}
 if(militaryLayer){const old=militaryLayer;old.classList.add('military-leave');setTimeout(()=>old.remove(),reduced?0:800);}
 for(const old of $('#territories').children){old.classList.add('military-leave');setTimeout(()=>old.remove(),reduced?0:800);}
 const territory=el('g',{class:'military-enter'},$('#territories'));militaryLayer=el('g',{class:'military-enter'},$('#military'));
 if(!snap){mobilePoints=null;$('#sovietControlPath').setAttribute('d','M0 0H3640V4900H0Z');setMapNote('Пролог · положение фронта не показано');return;}
 let points=latitudes.map((lat,i)=>project(snap[1][i],lat));
 if(snapDate>='1941-11-28'&&snapDate<='1941-12-05')points.splice(17,0,project(37.48,54.25),project(37.43,54.18));
 points=extendFront(points,MAP_BOUNDS);
 const targetPoints=phone?sampleFront(points):points;
 if(phone)points=mobilePoints||targetPoints;
 const first=points[0],last=points.at(-1),front=path(points);
 el('path',{d:`M0 ${first[1]} L${first[0]} ${first[1]} ${front.replace(/^M[^ ]+ /,'')} L0 ${last[1]} Z`,fill:'var(--blue)','fill-opacity':'.043'},territory);
 el('path',{d:`M0 ${first[1]} L${first[0]} ${first[1]} ${front.replace(/^M[^ ]+ /,'')} L0 ${last[1]} Z`,fill:'url(#hatch)'},territory);
 const sovietArea=`${front} L3640 ${last[1]} L3640 ${first[1]} Z`;$('#sovietControlPath').setAttribute('d',sovietArea);
 el('path',{d:sovietArea,fill:'var(--red)','fill-opacity':'.035',class:'soviet-area'},territory);
 el('path',{d:front,class:'front',stroke:'var(--blue)',transform:'translate(-2 0)'},militaryLayer);
 el('path',{d:front,class:'front',stroke:'var(--red)',transform:'translate(2 0)'},militaryLayer);
 if(!reduced&&!phone){for(let i=0;i<48;i++){const a=points[Math.floor(i/48*points.length)],n=el('circle',{cx:a[0]+Math.sin(i*13)*10,cy:a[1]+Math.cos(i*7)*20,r:1+Math.abs(Math.sin(i))*1.6,fill:i%2?'var(--red)':'var(--blue)',class:'particle',style:`--dx:${Math.sin(i*19)*75}px;--dy:${Math.cos(i*31)*65}px;animation-delay:${i%7*.025}s`},militaryLayer);setTimeout(()=>n.remove(),1300);}}
 let axes=[];
 if(phase==='defense'){
  if(current<'1941-10-12')axes=[[[32.8,55.8],[33.5,55.5],[34.3,55.2]],[[33.7,53.8],[34.9,53.2],[36.1,53.05]]];
  else if(current<'1941-11-16')axes=[[[35.1,56.05],[35.6,56.05],[36.2,56.05]],[[35.6,55.6],[36.05,55.55],[36.5,55.5]],[[36.7,53.7],[37.1,54],[37.4,54.12]]];
  else axes=[[[36.3,56.55],[36.75,56.4],[37.25,56.28]],[[36.4,55.98],[36.9,55.96],[37.25,55.94]],[[37.55,53.95],[38.3,54.35],[38.2,54.65]]];
 }else if(current<'1942-01-08')axes=[[[37.3,56.3],[36.85,56.45],[36.3,56.43]],[[37.05,56.02],[36.5,56.02],[36.0,56.02]],[[37.85,54.4],[37.1,54.5],[36.4,54.5]]];
 else axes=[[[33.3,56.85],[33.1,56.4],[33.7,55.9]],[[35.75,55.5],[35.2,55.4],[34.65,55.2]],[[35.8,54.45],[35.1,54.7],[34.65,54.95]]];
 const color=phase==='defense'?'var(--blue)':'var(--red)',marker=phase==='defense'?'arrowBlue':'arrowRed';
 for(const axis of axes){const p=axis.map(c=>project(...c));const d=`M${p[0]} Q${p[1]} ${p[2]}`;el('path',{d,class:'attack',stroke:color,'marker-end':`url(#${marker})`},militaryLayer);el('path',{d,class:'attack-flow',stroke:color},militaryLayer);}
 let zones=[];
 if(current<'1941-10-12')zones=[[34.3,55.2,.48,.28],[34.4,53.4,.45,.32]];
 else if(current<'1941-11-15')zones=[[35.85,56.0,.28,.14],[36.65,55.39,.24,.12],[37.5,54.19,.25,.14]];
 else if(current<'1941-12-08')zones=[[37.43,56.29,.25,.12],[36.7,55.4,.28,.16],[37.62,54.2,.32,.18]];
 else if(current<'1942-01-08')zones=[[36.1,56.05,.4,.16],[36.4,54.6,.35,.18]];
 else zones=[[34.45,55.22,.4,.3],[34.4,56.25,.3,.23]];
 for(const [lon,lat,rx,ry]of zones){const [cx,cy]=project(lon,lat);el('ellipse',{cx,cy,rx:rx*280,ry:ry*280/Math.cos(lat*Math.PI/180),class:'battle-zone',stroke:color,color},militaryLayer);}
 if(current>='1942-02-03'){const [cx,cy]=project(34.7,54.95);el('ellipse',{cx,cy,rx:65,ry:84,fill:'#bc41410c',stroke:'var(--red)','stroke-dasharray':'3 5','stroke-width':1.5},militaryLayer);el('text',{x:cx,y:cy+108,fill:'var(--red)','font-size':14,'text-anchor':'middle'},militaryLayer).textContent='Западная группировка 33-й армии';}
 const [ax,ay]=project(33.7,56.75);el('text',{x:ax,y:ay,class:'army-label',fill:'var(--blue)','text-anchor':'middle'},militaryLayer).textContent='ГРУППА АРМИЙ «ЦЕНТР»';
 const [bx,by]=project(current<'1942-01-08'?38.25:36.7,55.12);el('text',{x:bx,y:by,class:'army-label',fill:'var(--red)','text-anchor':'middle'},militaryLayer).textContent='ЗАПАДНЫЙ ФРОНТ';
 if(phone){
  const from=points.map(p=>[...p]),started=performance.now(),areaPaths=[...territory.querySelectorAll('path')],frontPaths=[...militaryLayer.querySelectorAll('.front')];
  const render=now=>{const t=reduced?1:Math.min(1,(now-started)/600),ease=t*t*(3-2*t);mobilePoints=targetPoints.map((p,i)=>[from[i][0]+(p[0]-from[i][0])*ease,p[1]]);const d=path(mobilePoints),first=mobilePoints[0],last=mobilePoints.at(-1);const west=`M0 ${first[1]} L${first[0]} ${first[1]} ${d.replace(/^M[^ ]+ /,'')} L0 ${last[1]} Z`,east=`${d} L3640 ${last[1]} L3640 ${first[1]} Z`;areaPaths[0].setAttribute('d',west);areaPaths[1].setAttribute('d',west);areaPaths[2].setAttribute('d',east);$('#sovietControlPath').setAttribute('d',east);for(const n of frontPaths)n.setAttribute('d',d);if(t<1)mobileFrame=requestAnimationFrame(render);};render(started);
 }
 setMapNote('Обобщённая схема · опорная дата '+shortDate(snapDate));
}
function setDate(d,{align=false,chapterIntro=true}={}){
 const value=Math.max(START,Math.min(END,dateMs(d)));current=iso(value);
 $('#date').setAttribute('datetime',current);$('#date').innerHTML=escape(fmtDate(value))+' <span>'+new Date(value).getUTCFullYear()+'</span>';
 const day=Math.round((value-BATTLE)/DAY)+1;
 $('#period').textContent=current<'1941-09-30'?'Пролог · Перед битвой за Москву':current<'1941-12-05'?'Период I · Оборона Москвы':current<'1942-01-08'?'Период II · Контрнаступление':'Период II · Общее наступление';
 if(day>0)$('#period').textContent+=' · '+day+' '+dayNouns[dayPlural.select(day)]+' битвы';
 timeline.setAttribute('aria-valuenow',Math.round((value-START)/DAY));timeline.setAttribute('aria-valuetext',longDate(current));
 $('#prev').disabled=current<=dates[0];$('#next').disabled=current>=dates.at(-1);
 updateCities();drawMilitary();
 if(align)alignTimeline();
 if(panelType==='city'&&playing)updateCityCard(activeCity);
 else if(panelType==='city'||panelType==='event'&&selected&&(current<selected.start||current>selected.end))closePanel();
 for(const b of track.querySelectorAll('.event-marker'))b.classList.toggle('selected',b.dataset.date===current);
 if(chapterIntro)queueChapter();else skipPendingChapter();
}
function alignTimeline(){programmatic=true;timeline.scrollLeft=Math.round((dateMs(current)-START)/DAY)*PX;requestAnimationFrame(()=>programmatic=false);updateTimelineRows();}
function makeTimeline(){
 track.replaceChildren();const pad=timeline.clientWidth/2;track.style.width=((END-START)/DAY*PX+pad*2)+'px';
 for(let day=0;day<=(END-START)/DAY;day++){const dt=new Date(START+day*DAY),n=dt.getUTCDate(),month=n===1;const tick=document.createElement('span');tick.className='tick'+(month?' major':n%5===0?' medium':'');tick.style.left=(pad+day*PX)+'px';track.append(tick);if(day<(END-START)/DAY){for(let j=1;j<4;j++){const sub=document.createElement('span');sub.className='tick subdivision';sub.style.left=(pad+(day+j/4)*PX)+'px';track.append(sub);}}if(month||n!==2&&n<28||n>=28&&n!==31&&dt.getUTCMonth()!==1){const label=document.createElement('span');label.className='tick-label'+(month?' month':'');label.style.left=(pad+day*PX)+'px';label.textContent=month?dt.toLocaleDateString('ru-RU',{month:'long',timeZone:'UTC'})+' '+dt.getUTCFullYear():String(n).padStart(2,'0');track.append(label);}}
 const batches=new Map();
 for(const event of events){
   if(!batches.has(event.start))batches.set(event.start,[]);
   batches.get(event.start).push(event);
 }
 const ends=[-Infinity,-Infinity];
 timelineMarkers=[];
 for(const [date,list] of batches){
   const x=pad+(dateMs(date)-START)/DAY*PX;
   const groups=[list.slice(0,1),list.slice(1)].filter(group=>group.length);
   for(const group of groups){
     const primary=group[0];
     const lane=ends[0]<=x?0:ends[1]<=x?1:ends[0]<=ends[1]?0:1;
     const width=151;
     if(ends[lane]>x){
       const previous=timelineMarkers.findLast(marker=>marker.lane===lane);
       const available=x-previous.x-5;
       if(available>=46){previous.button.style.width=available+'px';}
       else{
         previous.events=previous.events.concat(group);
         fillTimelineMarker(previous);
         continue;
       }
     }
     const button=document.createElement('button');
     const marker={button,lane,x,events:group,date};
     timelineMarkers.push(marker);
     button.type='button';
     button.className='event-marker'+(lane?' alternate':'');
     button.style.left=x+'px';button.style.width=width+'px';button.dataset.date=date;
     fillTimelineMarker(marker);
     button.addEventListener('click',()=>{
       if(Date.now()<ignoreClickUntil)return;
       stopPlay();setDate(date,{align:true,chapterIntro:false});
       if(marker.events.length===1)openEvent(primary);
       else openTimelineGroup(marker.events);
     });
     track.append(button);ends[lane]=x+width;
   }
 }
 timeline.setAttribute('aria-valuemax',Math.round((END-START)/DAY));alignTimeline();
}
function fillTimelineMarker(marker){
 const {button,events:list,date}=marker;
 const main=list.some(important);
 button.classList.toggle('is-important',main);
 button.classList.toggle('selected',date===current);
 button.title=list.map(event=>event.title).join(' · ');
 button.setAttribute('aria-label',button.title);
 const title=list[0].title.replace('Начало операции «Тайфун» и Вяземское окружение','Операция «Тайфун»')
   .replace('Вход немецких войск в западную часть Наро-Фоминска','Наро-Фоминск: западная часть')
   .replace('Остановка немецкого наступления и начало контрнаступления','Начало контрнаступления');
 button.innerHTML=(main?'<i class="importance-mark" aria-label="Главное событие">!</i>':'')
   +'<span class="event-name-text">'+escape(title)+'</span>'+(list.length>1?' <b class="marker-count">+'+(list.length-1)+'</b>':'');
}
function updateTimelineRows(){
 const left=timeline.scrollLeft,right=left+timeline.clientWidth;
 const visible=timelineMarkers.filter(marker=>marker.x>=left-5&&marker.x<right-4);
 const occupied=[0,1].filter(lane=>visible.some(marker=>marker.lane===lane));
 timeline.closest('.timeline-shell').dataset.rows=String(occupied.length);
 for(const marker of timelineMarkers){
   const inView=visible.includes(marker);
   marker.button.inert=!inView;
   marker.button.classList.toggle('row-first',occupied.length===1);
 }
}
function openTimelineGroup(group){
 const content='<div class="event-list">'+group.map(e=>`<button data-event="${e.id}"><time>${compactEventDate(e)}</time>${eventTitle(e)}</button>`).join('')+'</div>';
 showPanel('timelineGroup',panelShell('События на ленте',escape(longDate(group[0].start)),content));
 bindEventButtons();
}
function panelShell(title,kicker,body){
 return `<div class="panel-inner"><div class="panel-top"><div><span class="panel-kicker">${kicker}</span><h2>${title}</h2></div><button id="eventBack" class="event-back" type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m11 5-7 7 7 7M4 12h16"/></svg><span>Назад</span></button></div>${body}</div>`;
}
function panelState(){
 $('#panel').inert=!panelType;
 $('#panel').setAttribute('aria-hidden',String(!panelType));
 $('#legendBtn').setAttribute('aria-expanded',String(panelType==='legend'));
 $('#sourcesBtn').setAttribute('aria-expanded',String(panelType==='sources'));
 reveal();
}
function takePanel(){
 if(!panelType)return null;
 const panel=$('#panel');
 const state={nodes:document.createDocumentFragment(),type:panelType,event:selected,city:activeCity,date:current,scroll:panel.querySelector('.panel-inner').scrollTop,back:panelReturn,backAction:$('#eventBack').onclick,learning:study.enabled};
 state.nodes.append(...panel.childNodes);
 return state;
}
function restorePanel(state){
 if(!state || state.event && !events.includes(state.event)){
   closePanel();timeline.focus({preventScroll:true});return;
 }
 panelType=null;
 setDate(state.date,{align:true,chapterIntro:false});
 $('#panel').replaceChildren(state.nodes);
 panelType=state.type;
 panelReturn=state.back;
 selected=state.event;
 activeCity=state.city;
 panelState();
 if(selected && state.learning!==study.enabled){
   openEvent(selected,{callback:state.backAction});return;
 }
 if(selected)focusEvent(selected);else clearEventColors();
 if(panelType==='overview' && state.learning!==study.enabled){
   const query=$('#search').value;
   panelType=null;
   openOverview(false,state.back);
   $('#search').value=query;
   renderEventList(query);
 }
 for(const button of $('#panel').querySelectorAll('[data-event]')){
   if(!events.some(event=>event.id===button.dataset.event))button.remove();
 }
 if(panelType==='sources' && $('#panel [data-tab].active')?.dataset.tab!=='about') {
   openSources($('#panel [data-tab].active').dataset.tab);
 }
 $('#panel .panel-inner').scrollTop=state.scroll;
 $('#eventBack').focus({preventScroll:true});
}
function showPanel(type,html,back=null){
 panelType=type;
 panelReturn=typeof back==='function'?null:back;
 if(type!=='city')activeCity=null;
 if(type!=='event'){selected=null;clearEventColors();}
 $('#panel').innerHTML=html;
 panelState();
 $('#eventBack').onclick=typeof back==='function'?back:()=>restorePanel(back);
}
function closePanel(){
 panelType=null;selected=null;activeCity=null;panelReturn=null;
 panelState();
 $('#selection').replaceChildren();
 clearEventColors();
}
function renderDossierPhoto(photo) {
  const labels = {related: 'Архивное фото', context: 'Снимок военных лет', place: 'Современное фото'};
  const licence = photo.licenceUrl
    ? `<a href="${escape(photo.licenceUrl)}" target="_blank" rel="noopener noreferrer">${escape(photo.licence)}</a>`
    : escape(photo.licence);
  return `
    <figure class="dossier-photo">
      <a class="dossier-photo-frame" href="${escape(photo.src)}" target="_blank" rel="noopener noreferrer" aria-label="Открыть фото крупнее">
        <img src="${escape(photo.src)}" alt="${escape(photo.caption)}" width="${photo.width}" height="${photo.height}">
      </a>
      <figcaption>
        <span class="dossier-photo-label">${labels[photo.kind]}</span>
        <span>${escape(photo.caption)}</span>
        <span class="dossier-photo-credit">${escape(photo.credit)} · <a href="${escape(photo.source)}" target="_blank" rel="noopener noreferrer">Wikimedia Commons</a> · ${licence}</span>
      </figcaption>
    </figure>`;
}

function renderDossierSources(sources) {
  return `
    <aside class="dossier-sources" aria-labelledby="dossierSourcesTitle">
      <h3 id="dossierSourcesTitle">Источники и материалы</h3>
      <ul>
        ${sources.map(source => `
          <li><a href="${escape(source.url)}" target="_blank" rel="noopener noreferrer">
            ${source.preview ? `<img class="dossier-source-preview" src="${escape(source.preview)}" alt="${escape(source.previewAlt)}" width="700" height="869">` : ""}
            <span>${escape(source.kind)}</span>
            <strong>${escape(source.title)}</strong>
          </a></li>`).join("")}
      </ul>
    </aside>`;
}

const {articleView,catalogueFiles}=createArticles({
 escape,longDate,renderPhoto:renderDossierPhoto,renderSources:renderDossierSources,photos:dossierPhotos,photoIds:eventPhotoIds
});
function openEventDossier(event) {
 const dialog=$('#eventDossier');
 const scene=eventScenes[event.id];
 dialog.innerHTML=articleView(event,Boolean(scene));
 dialog.querySelector('#articleScene')?.addEventListener('click',()=>openScene(scene));
 skipPendingChapter();
 dialog.showModal();
 dialog.scrollTop=0;
}
const eventScenes = {
  'event-3': {url:'scenes/vyazma/index.html?v=vyazma-autumn',title:'Под Вязьмой, октябрь 1941 года · 3D'},
  'event-12': {url:'scenes/evacuation/index.html?v=tram-wheelsets-4',title:'Москва в дни эвакуации · 3D'},
  'event-14': {url:'scenes/parade/index.html',title:'Парад на Красной площади · 3D'}
};

function openScene(entry) {
  const dialog = $('#eventScene');
  const frame = document.createElement('iframe');
  frame.title = entry.title;
  frame.src = entry.url;
  dialog.querySelector('.scene-frame').replaceChildren(frame);
  dialog.showModal();
}

function wireScene() {
  const dialog = $('#eventScene');
  dialog.addEventListener('close',()=>dialog.querySelector('.scene-frame').replaceChildren());
  window.addEventListener('message',event=>{
    const frame = dialog.querySelector('iframe');
    if(dialog.open && frame && event.origin===location.origin &&
       event.source===frame.contentWindow && event.data==='close-atlas-scene'){
      dialog.close();
    }
  });
}

function refreshImportance(event){
 const titleMarkup=eventTitle(event);
 const update=root=>root?.querySelectorAll('[data-title-id="'+event.id+'"]').forEach(node=>node.outerHTML=titleMarkup);
 update(document);
 timelineMarkers.filter(marker=>marker.events.includes(event)).forEach(fillTimelineMarker);
}
function openEvent(e,origin=null){
 selected=e;const targets=focusEvent(e);
 const returnTo=origin||(targets.length===1?{type:'city',city:targets[0].city.name,date:current,scrollTop:0}:{type:'overview',date:current,query:'',scrollTop:0});
 const note=e.id==='event-41'?'Рабочая дата: 19 апреля. В отдельных материалах встречается 18 апреля.':e.id==='event-33'||e.title.includes('Боровска:')?'Начало операции: 18 или 24 декабря. Освобождение Боровска: 4-5 января; даты требуют сверки.':e.id==='event-19'?'Занятие Истры датируется 25-27 ноября; точный день не установлен.':'';
 const details=e.keyDates||e.consequences?`<details class="event-details"><summary>Даты и развитие события</summary>${e.keyDates?`<p>${escape(e.keyDates)}</p>`:''}${e.consequences?`<p>${escape(e.consequences)}</p>`:''}</details>`:'';
 const chips=targets.map(t=>`<span class="territory-chip" style="--territory-color:${t.color}" data-city="${escape(t.city.name)}"><i></i>${escape(t.label)}</span>`).join('');
 const missingBoundaries=targets.filter(t=>!cityBoundaries.has(t.city.name)).map(t=>t.city.name),boundaryCaption=missingBoundaries.length?'Современные справочные контуры. Без полигона: '+missingBoundaries.join(', ')+'.':'Современные справочные контуры городов';
 const residual=e.territory.split(/[,;]/).map(s=>s.trim().replace(/\.$/,'')).filter(part=>!targets.some(t=>part.includes(t.label)||part.includes(t.city.name))).join(', ');
 const body=`<div class="event-body"><div><p>${escape(e.description)}</p>${note?`<p class="precision-note">${escape(note)}</p>`:''}${details}<div class="event-links"><button class="stub-button has-materials" id="dossier" aria-haspopup="dialog">Открыть материалы события</button></div></div><aside class="event-aside"><strong>Где происходило</strong><div class="territory-chips">${chips||escape(e.territory)}</div>${chips&&residual?`<p class="territory-context">${escape(residual)}</p>`:''}${targets.length?'<span class="territory-caption">'+escape(boundaryCaption)+'</span>':''}${e.participants?`<div class="participants"><br><strong>Участники</strong>${escape(e.participants)}</div>`:''}</aside></div>`;
 const toggle=study.enabled?`<button id="toggleImportance" class="importance-toggle" type="button" aria-label="Главное событие" aria-pressed="${important(e)}" title="Изменить важность">!</button>`:'';
 const own=study.enabled&&isOwnEvent(e);
 const trash=own?'<button id="deleteEvent" class="importance-toggle" type="button" title="Удалить своё событие" aria-label="Удалить своё событие"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 10v7m4-7v7"/></svg></button>':'';
 const back=()=>{
   stopPlay();
   if(returnTo.callback){returnTo.callback();return;}
   if(returnTo.nodes){restorePanel(returnTo);return;}
   closePanel();
   const city=returnTo.type==='city'?findCity(returnTo.city):null;
   if(city)openCity(city);
   else openOverview();
   $('#eventBack').focus({preventScroll:true});
 };
 const actions=toggle?`<span class="event-heading-actions">${toggle}${trash}</span>`:'';
 const kicker=escape(compactEventDate(e))+(isOwnEvent(e)?' · Своё событие':'');
 showPanel('event',panelShell(eventTitle(e)+actions,kicker,body),back);
 $('#deleteEvent')?.addEventListener('click',()=>confirmEventDeletion(e,back));
 $('#toggleImportance')?.addEventListener('click',event=>{
   study.importance[e.id]=!important(e);
   const saved=saveStudy('importance');
   event.currentTarget.setAttribute('aria-pressed',String(important(e)));
   refreshImportance(e);
   if(!saved)announce('Не удалось сохранить важность в браузере');
 });
 $('#dossier').addEventListener('click',()=>openEventDossier(e));
}
const isOwnEvent=event=>event.id.startsWith('local-') && Boolean(event.article);
function confirmEventDeletion(event,back){
 if(!study.enabled||!isOwnEvent(event)||!events.includes(event))return;
 const dialog=$('#deleteEventDialog');
 const form=dialog.querySelector('form');
 const confirm=form.querySelector('[type=submit]');
 const cancel=form.querySelector('[data-cancel-delete]');
 const error=form.querySelector('.study-error');
 dialog.querySelector('[data-event-to-delete]').textContent=event.title;
 error.hidden=true;
 cancel.onclick=()=>dialog.close();
 dialog.oncancel=action=>{if(confirm.disabled)action.preventDefault();};
 form.onsubmit=async action=>{
   action.preventDefault();
   if(confirm.disabled)return;
   confirm.disabled=cancel.disabled=true;
   try{
     await deleteLocalEvent(event.id);
     events=events.filter(item=>item!==event);
     dates=[...new Set(events.map(item=>item.start))];
     delete study.importance[event.id];
     saveStudy('importance');
     dialog.close();
     closePanel();
     makeTimeline();
     setDate(current,{align:true,chapterIntro:false});
     back();
     announce('Событие удалено');
   }catch{
     error.textContent='Не удалось удалить событие. Попробуйте ещё раз.';
     error.hidden=false;
   }finally{confirm.disabled=cancel.disabled=false;}
 };
 dialog.showModal();
}
function updateCityCard(city){
 const status=cityStatus(city);
 const side=status.fill==='var(--red)'?'soviet':status.fill==='var(--blue)'?'german':'';
 $('#panel .panel-kicker').textContent='Город на карте · '+longDate(current);
 $('#panel .city-control').textContent=status.text+'.'+(city.modern?' Современное название: '+city.modern+'.':'');
 for(const selector of ['.city-title','.city-status-row']){
   const classes=$('#panel '+selector).classList;
   classes.toggle('city-control-soviet',side==='soviet');
   classes.toggle('city-control-german',side==='german');
 }
 const partition=$('#cityPartition');
 if(partition)partition.hidden=current<'1941-10-22'||current>='1941-12-26';
}
function openCity(c){
 const previous=takePanel();
 reveal();const relevant=events.filter(e=>e.territory.includes(c.name)||e.title.includes(c.name));const active=relevant.filter(e=>e.start<=current&&e.end>=current).at(-1)||relevant.filter(e=>e.start<=current).at(-1)||relevant[0];
 const story=occupationStories[c.name];
 let body='<div class="city-status-row"><p class="note-text city-control"></p>';
 if(story)body+='<button type="button" class="city-story-link" id="cityOccupation">Узнать подробнее о жизни города до оккупации и после</button>';
 body+='</div>';
 if(c.name==='Наро-Фоминск')body+='<p class="precision-note" id="cityPartition" hidden>С 22 октября противник удерживал западную часть города. Полное освобождение состоялось 26 декабря 1941 года.</p>';
 body+=`<div class="event-list">${relevant.slice(0,8).map(e=>`<button data-event="${e.id}"><time>${compactEventDate(e)}</time>${eventTitle(e)}</button>`).join('')}</div>`;
 if(!relevant.length)body+='<p class="note-text">Населённый пункт показан для ориентации на карте.</p>';
 showPanel('city',panelShell('<span class="city-title">'+escape(c.name)+'</span>','Город на карте · '+escape(longDate(current)),body),previous);activeCity=c;updateCityCard(c);bindEventButtons();
 $('#cityOccupation')?.addEventListener('click',()=>openEventDossier({cityArticle:story,title:c.name+' до и после оккупации',territory:c.name}));
}
const createButton='<button type="button" data-create-event class="study-primary">Создать своё событие</button>';
function startLocalEvent(){
 openEditor(current,cities.map(city=>city.name),event=>{
   events=[...events,event].sort((a,b)=>a.start.localeCompare(b.start));
   dates=[...new Set(events.map(item=>item.start))];
   makeTimeline();
   setDate(event.start,{align:true,chapterIntro:false});
   openEvent(event);
   announce('Событие сохранено в этом браузере');
 });
}
function settingsContent(){
 const themeNames={light:'Светлая',night:'Тёмная',dark:'Чёрная'};
 return `<section class="atlas-settings">
   <h3 id="atlasThemeLabel">Тема карты</h3>
   <div class="atlas-settings-row"><div class="theme-picks" role="group" aria-labelledby="atlasThemeLabel">${Object.entries(themeNames).map(([theme,label])=>`<button type="button" data-theme-choice="${theme}" aria-pressed="${study.theme===theme}">${label}</button>`).join('')}</div>
   <button id="studyMode" class="study-primary" type="button" aria-haspopup="dialog">Режим обучения</button></div>
   ${study.enabled?'<div class="study-tools"><button type="button" data-mark="sticker">Создать стикер</button><button type="button" data-mark="arrow">Создать стрелку</button>'+createButton+'</div>':''}
 </section>`;
}
function showLearning(){
 const dialog=$('#studyDialog');
 dialog.innerHTML=`
 <header class="dossier-bar"><span>Режим обучения</span><form method="dialog"><button class="dossier-close" aria-label="Закрыть">×</button></form></header>
 <div class="study-form learning-info">
   <h2 id="studyTitle">Режим обучения</h2>
   <p>Для учеников, студентов, учителей и всех, кто хочет подробнее разобраться в Битве за Москву. Сверяйте хронологию с архивными документами и картами. Свои находки можно добавить к событиям.</p>
   <ul><li>Ставьте на карте стикеры и рисуйте стрелки. Чтобы изменить отметку, удерживайте её 3,5 секунды. Затем перетащите отметку целиком или потяните за ручку рамки.</li><li>Меняйте важность событий. Знак «!» выделяет главные события в карточках и хронологии.</li><li>Добавляйте свои события и статьи к ним. Файлы из статей появятся в разделе «История и её источники».</li></ul>
   <p>Ваши отметки, события и файлы сохраняются в этом браузере.</p>
   <button id="activateStudy" class="study-primary" type="button">${study.enabled?'Выключить режим обучения':'Включить режим обучения'}</button>
 </div>`;
 dialog.oncancel=null;
 $('#activateStudy').onclick=()=>{
   study.enabled=!study.enabled;
   saveStudy('enabled');annotations.cancel();annotations.draw();
   dialog.close();
   openLegend(true);
   $('#studyMode').focus({preventScroll:true});
 };
 dialog.showModal();
}
function wireSettings(){
 for(const button of $('#panel').querySelectorAll('[data-theme-choice]'))button.onclick=()=>{
   applyTheme(button.dataset.themeChoice);
   saveStudy('theme');
   for(const choice of $('#panel').querySelectorAll('[data-theme-choice]'))choice.setAttribute('aria-pressed',String(choice===button));
 };
 $('#studyMode').onclick=showLearning;
 $('#panel [data-create-event]')?.addEventListener('click',startLocalEvent);
 for(const button of $('#panel').querySelectorAll('[data-mark]'))button.onclick=()=>annotations.begin(button.dataset.mark);
}
function openLegend(force=false){if(panelType==='legend'&&force!==true){closePanel();return;}const previous=force===true?panelReturn:takePanel();panelReturn=previous;stopPlay();showPanel('legend',panelShell('Как читать карту','Условные обозначения',settingsContent()+`<div class="legend-grid"><div class="legend-item"><span class="legend-symbol"><span class="legend-line"></span></span><span><b>Линия фронта</b>Обобщённое положение</span></div><div class="legend-item"><span class="legend-symbol"><span class="legend-soviet"></span></span><span><b>Советские войска</b>Красный цвет</span></div><div class="legend-item"><span class="legend-symbol"><span class="legend-area"></span></span><span><b>Немецкие войска</b>Синий цвет и штриховка</span></div><div class="legend-item"><span class="legend-symbol"><svg width="35" height="24" viewBox="0 0 35 24"><path d="M2 20Q14 1 31 9M25 3l6 6-8 3" fill="none" stroke="var(--red)" stroke-width="2"/></svg></span><span><b>Направление удара</b>Условная ось движения</span></div><div class="legend-item"><span class="legend-symbol"><span class="legend-battle"></span></span><span><b>Участок боёв</b>Приблизительный район</span></div><div class="legend-item"><span class="legend-symbol"><span class="legend-city"></span></span><span><b>Двухцветный знак города</b>Частичное занятие или спорный день</span></div><div class="legend-item"><span class="legend-symbol legend-important">!</span><span><b>Главное событие</b>Выделено в хронологии</span></div></div><p class="note-text">Перемещайте карту мышью или одним пальцем. Колесо и жест двумя пальцами меняют масштаб. Чтобы свернуть ленту, нажмите значок карты вверху. Кнопка в левом нижнем углу возвращает ленту. На ленте работают клавиши влево и вправо, Home и End.</p><p class="note-text">При выборе события цветом выделяются контуры его населённых пунктов из OpenStreetMap. Их цвета совпадают с подписями в карточке и меняются при новом выборе. Контуры современные, справочные. Для Красной Поляны в используемом наборе нет полигона, поэтому сохраняется её точечный знак. Красные и синие точки продолжают обозначать военный контроль. Серая точка: статус города на выбранный день не уточнён. Пунктирные связи между городами служат для ориентации и не воспроизводят точную трассу дорог.</p>`),previous);wireSettings();}
function openSources(tab='about'){
 if(panelType==='sources'&&tab==='toggle'){closePanel();return;}
 const previous=panelType==='sources'?panelReturn:takePanel();panelReturn=previous;stopPlay();
 let content='';
 if(tab==='about'||tab==='toggle'){tab='about';content=`<p class="note-text">В центре проекта города, которые приняли на себя удар противника: Волоколамск, Дмитров, Клин, Истра, Можайск, Наро-Фоминск, Серпухов и Тула. «Фронт во времени» позволяет проследить их судьбу в ходе Московской битвы с 30 сентября 1941 года по 20 апреля 1942 года. В прологе собраны события, которые предшествовали ей. За основу взята предоставленная хронология: 24 основных события, территориальные эпизоды и даты освобождения городов.</p><p class="note-text">Географическая основа использует координаты городов и реки Natural Earth. Замкнутые контуры населённых пунктов получены из OpenStreetMap: 42 географических объекта, включая отдельные участки и внутренние исключения. Это современные справочные контуры; архивная реконструкция городских границ 1941-1942 годов в них не заявляется. Для Красной Поляны доступен только точечный объект, её полигон не выдумывается. Линии фронта, заливки контроля, направления ударов и районы боёв в этой версии нарисованы как авторская обобщённая схема. Они не оцифрованы с архивных карт. Опорная дата схемы указана на поле карты; между ней и выбранным днём ежедневное положение фронта не восстанавливается. Рассеивание обозначает смену схем, а не скорость реального движения войск.</p><p class="note-text">Статусы основных городов взяты из исходной хронологии. Спорные даты сохраняются с пояснениями. Ссылки из её библиотеки приведены отдельно; их наличие не означает, что все документы уже проверены. В материалах событий собраны фотографии, пояснения и ссылки на источники. Современные фотографии и снимки соседних эпизодов отмечены в подписях.</p><div class="event-links"><a class="source-link" href="chronology.md" download>Скачать исходную хронологию</a><a class="source-link" href="https://www.prlib.ru/node/400106" target="_blank" rel="noopener noreferrer">Карта Московской битвы, 1981</a><a class="source-link" href="city-boundaries.geojson" download>Контуры городов (GeoJSON, ODbL)</a><a class="source-link" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors</a><a class="source-link" href="https://www.naturalearthdata.com/about/terms-of-use/" target="_blank" rel="noopener noreferrer">Геоданные Natural Earth</a></div>`;}
 else if(tab==='operations'){content=`<p class="note-text">Операции перекрываются по времени. Январское общее наступление является внутренней фазой второго периода.</p><div class="source-list">${data.operations.map(o=>`<div class="source-entry">${escape(o.title)}<span>${escape(o.dates)} · ${escape(o.territory)}</span></div>`).join('')}</div>`;}
 else{const storySources=Object.values(cityStories).flatMap(story=>story.sources);
 const occupationSources=Object.values(occupationStories).flatMap(story=>[
   ...story.sources.map(([title,url])=>({title,url,kind:'История города'})),
   ...story.media.map(({title,record})=>({title,url:record,kind:'Медиаматериал'}))
 ]);
 const eventSources=data.events.filter(event=>event.dossier.research).flatMap(event=>event.dossier.sources);
 const sourceEntries=[...storySources,...occupationSources,...eventSources].map(source=>({id:'S',...source}));
 const items=distinctSources([...data.catalogue,...researchSources,...sourceEntries]).filter(s=>s.id.startsWith(tab==='maps'?'M':'S'));content=`<div class="source-list">${items.map(s=>`<div class="source-entry"><a href="${escape(s.url)}" target="_blank" rel="noopener noreferrer">${escape(s.title)}</a><span>${escape(s.description)}</span></div>`).join('')}</div>`+catalogueFiles(events,tab);}
 const tabs=`<div class="source-tabs">${[['about','О проекте'],['documents','Документы'],['maps','Карты'],['operations','Операции']].map(([id,title])=>`<button data-tab="${id}" class="${tab===id?'active':''}">${title}</button>`).join('')}</div>`;
 showPanel('sources',panelShell('История и её источники','Источники проекта',tabs+content),previous);for(const b of $('#panel').querySelectorAll('[data-tab]'))b.addEventListener('click',()=>openSources(b.dataset.tab));
}
function bindEventButtons(){
 for(const button of $('#panel').querySelectorAll('[data-event]'))button.onclick=()=>{
   const event=events.find(item=>item.id===button.dataset.event);
   if(!event)return;
   const previous=takePanel();
   panelType=null;
   setDate(event.start,{align:true,chapterIntro:false});
   openEvent(event,previous);
 };
}
function renderEventList(query=''){const results=events.filter(e=>(e.title+' '+e.territory+' '+shortDate(e.start)+' '+shortDate(e.end)+' '+compactEventDate(e)).toLocaleLowerCase('ru').includes(query.toLocaleLowerCase('ru')));$('#eventList').innerHTML=results.length?results.map(e=>`<button data-event="${e.id}"><time>${compactEventDate(e)}</time>${eventTitle(e)}</button>`).join(''):'<p class="empty">События не найдены. Попробуйте другое название или город.</p>';bindEventButtons();}
function openOverview(capture=false,origin=null){
 stopPlay();if(panelType==='overview'){ $('#search').focus();return; }
 const previous=capture?takePanel():origin;
 showPanel('overview',panelShell('Хронология событий','Июнь 1941 - апрель 1942',`<input id="search" class="search-input" placeholder="Найти событие, город или дату" aria-label="Поиск событий">${study.enabled?`<div class="search-study">${createButton}</div>`:''}<div id="eventList" class="event-list"></div>`),previous);
 renderEventList();$('#panel [data-create-event]')?.addEventListener('click',startLocalEvent);$('#search').addEventListener('input',e=>renderEventList(e.target.value));
}
function step(direction){stopPlay();const target=direction>0?dates.find(d=>d>current):dates.toReversed().find(d=>d<current);if(target)setDate(target,{align:true});}
function stopPlay(){playing=false;clearTimeout(playTimer);$('#play').setAttribute('aria-label','Начать воспроизведение');$('#play').setAttribute('title','Воспроизвести хронологию');$('#play').innerHTML='<svg viewBox="0 0 24 24"><path d="m9 6 9 6-9 6Z"/></svg>';}
function play(){if(playing){stopPlay();return;}closePanel();reveal();if(current>=dates.at(-1))setDate('1941-06-22',{align:true});playing=true;$('#play').setAttribute('aria-label','Остановить воспроизведение');$('#play').setAttribute('title','Пауза');$('#play').innerHTML='<svg viewBox="0 0 24 24"><path d="M8 6v12m8-12v12" fill="none" stroke-width="3"/></svg>';const advance=()=>{if(!playing)return;if(chapterActive||chapterPending){playTimer=setTimeout(advance,300);return;}const next=dates.find(d=>d>current);if(!next){stopPlay();return;}setDate(next,{align:true});playTimer=setTimeout(advance,2000);};playTimer=setTimeout(advance,2000);}
function skipPendingChapter(){
  clearTimeout(chapterTimer);
  chapterPending=null;
  lastChapter=chapterFor(current).id;
 }
function queueChapter(){
 if(lastChapter===null)return;
 const chapter=chapterFor(current);clearTimeout(chapterTimer);
 if(chapter.id===lastChapter){chapterPending=null;return;}
 chapterPending=chapter.id;chapterTimer=setTimeout(()=>{chapterPending=null;showChapter(chapterFor(current));},380);
}
function showChapter(chapter){
 clearTimeout(chapterTimer);clearTimeout(typingTimer);clearTimeout(chapterEndTimer);chapterPending=null;lastChapter=chapter.id;chapterActive=true;const token=++chapterToken;
 const overlay=$('#chapterOverlay');overlay.inert=false;overlay.setAttribute('aria-hidden','false');overlay.setAttribute('aria-label',chapter.title+'. '+chapter.subtitle);overlay.dataset.chapter=chapter.id;overlay.classList.remove('closing','typed');overlay.classList.add('visible');
 $('#chapterLetters').textContent='';$('#chapterTitle').setAttribute('aria-label',chapter.title);$('#chapterSubtitle').textContent=chapter.subtitle;$('#chapterDates').textContent=chapter.dates;map.inert=true;consoleEl.inert=true;$('#restorePanel').inert=true;mouseDrag=null;$('#skipChapter').focus({preventScroll:true});
 const letters=Array.from(chapter.title);let count=0;
 const type=()=>{if(token!==chapterToken)return;$('#chapterLetters').textContent=letters.slice(0,++count).join('');if(count<letters.length){typingTimer=setTimeout(type,165);}else{overlay.classList.add('typed');chapterEndTimer=setTimeout(finishChapter,reduced?650:1250);}};
 if(reduced){$('#chapterLetters').textContent=chapter.title;overlay.classList.add('typed');chapterEndTimer=setTimeout(finishChapter,1100);}else typingTimer=setTimeout(type,300);
}
function finishChapter(){
 if(!chapterActive||$('#chapterOverlay').classList.contains('closing'))return;
 clearTimeout(typingTimer);clearTimeout(chapterEndTimer);chapterToken++;const overlay=$('#chapterOverlay');overlay.classList.add('closing');
 chapterEndTimer=setTimeout(()=>{overlay.classList.remove('visible','closing');overlay.inert=true;overlay.setAttribute('aria-hidden','true');chapterActive=false;map.inert=false;$('#restorePanel').inert=false;consoleEl.inert=consoleEl.dataset.state==='0';timeline.focus({preventScroll:true});},reduced?0:550);
}
function wireInteractions(){
 wireScene();
 annotations=wireAnnotations({map,atlas,el,announce,flush:()=>{closePanel();hideInterface();},stop:stopPlay,
   point:event=>[(event.clientX-camera.x)/camera.z,(event.clientY-camera.y)/camera.z]});
 map.addEventListener('selectstart',e=>e.preventDefault());timeline.addEventListener('selectstart',e=>e.preventDefault());map.addEventListener('dragstart',e=>e.preventDefault());
 map.addEventListener('pointerdown',e=>{if(e.button&&e.pointerType==='mouse')return;e.preventDefault();window.getSelection()?.removeAllRanges();pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});map.setPointerCapture(e.pointerId);const values=[...pointers.values()];gesture={camera:{...camera},points:values.map(p=>({...p})),moved:false};hideInterface();});
 map.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId)||!gesture)return;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});const p=[...pointers.values()],g=gesture;if(p.length===1&&g.points.length===1){const dx=p[0].x-g.points[0].x,dy=p[0].y-g.points[0].y;camera.x=g.camera.x+dx;camera.y=g.camera.y+dy;if(Math.hypot(dx,dy)>5)g.moved=true;}else if(p.length>=2&&g.points.length>=2){const d0=Math.hypot(g.points[0].x-g.points[1].x,g.points[0].y-g.points[1].y),d1=Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);const ox=(g.points[0].x+g.points[1].x)/2,oy=(g.points[0].y+g.points[1].y)/2,nx=(p[0].x+p[1].x)/2,ny=(p[0].y+p[1].y)/2;camera.z=limitZoom(g.camera.z*(d0>0?d1/d0:1),{width:innerWidth,height:innerHeight});camera.x=nx-(ox-g.camera.x)*camera.z/g.camera.z;camera.y=ny-(oy-g.camera.y)*camera.z/g.camera.z;g.moved=true;}updateCamera();if(g.moved){g.camera={...camera};g.points=p.map(point=>({...point}));}});
 const endPointer=e=>{if(!pointers.has(e.pointerId))return;const wasMoved=gesture?.moved;const point=pointers.get(e.pointerId);pointers.delete(e.pointerId);if(wasMoved)ignoreClickUntil=Date.now()+350;if(pointers.size){gesture={camera:{...camera},points:[...pointers.values()].map(p=>({...p})),moved:false};}else{gesture=null;if(!wasMoved&&point){const hit=document.elementFromPoint(e.clientX,e.clientY)?.closest('.city,.city-label');if(hit){const c=cities.find(c=>c.name===hit.dataset.city);if(c){ignoreClickUntil=Date.now()+350;openCity(c);}}}}};
 map.addEventListener('pointerup',endPointer);map.addEventListener('pointercancel',e=>{pointers.delete(e.pointerId);gesture=null;});map.addEventListener('lostpointercapture',e=>{if(pointers.has(e.pointerId)){pointers.delete(e.pointerId);gesture=null;}});
 map.addEventListener('wheel',e=>{e.preventDefault();hideInterface();zoomAt(Math.exp(-e.deltaY*.0014),e.clientX,e.clientY);},{passive:false});
 map.addEventListener('dblclick',e=>{zoomAt(1.4,e.clientX,e.clientY);hideInterface();});
 map.addEventListener('keydown',e=>{const changes={ArrowLeft:[40,0],ArrowRight:[-40,0],ArrowUp:[0,40],ArrowDown:[0,-40]};if(changes[e.key]){e.preventDefault();camera.x+=changes[e.key][0];camera.y+=changes[e.key][1];clampCamera();updateCamera();hideInterface();}if(['+','=','-','_'].includes(e.key)){e.preventDefault();zoomAt(e.key==='-'||e.key==='_'?1/1.2:1.2);hideInterface();}});
 timeline.addEventListener('scroll',()=>{updateTimelineRows();if(programmatic)return;cancelAnimationFrame(scrollFrame);scrollFrame=requestAnimationFrame(()=>{const day=Math.round(timeline.scrollLeft/PX);const d=iso(START+day*DAY);if(d!==current){stopPlay();setDate(d);}clearTimeout(scrollTimer);scrollTimer=setTimeout(()=>{programmatic=true;timeline.scrollTo({left:Math.round(timeline.scrollLeft/PX)*PX,behavior:reduced?'instant':'smooth'});setTimeout(()=>programmatic=false,350);},140);});});
 timeline.addEventListener('wheel',e=>{e.preventDefault();stopPlay();timeline.scrollLeft+=e.deltaX||e.deltaY;},{passive:false});
 timeline.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'||e.button!==0)return;e.preventDefault();window.getSelection()?.removeAllRanges();timeline.focus({preventScroll:true});mouseDrag={x:e.clientX,scroll:timeline.scrollLeft,moved:false,id:e.pointerId};});
 window.addEventListener('pointermove',e=>{if(!mouseDrag)return;const dx=e.clientX-mouseDrag.x;if(Math.abs(dx)>5){mouseDrag.moved=true;timeline.setPointerCapture(mouseDrag.id);timeline.scrollLeft=mouseDrag.scroll-dx;}});
 window.addEventListener('pointerup',()=>{if(mouseDrag?.moved)ignoreClickUntil=Date.now()+250;mouseDrag=null;});
 window.addEventListener('pointercancel',()=>{mouseDrag=null;});
 timeline.addEventListener('keydown',e=>{let d;if(e.key==='ArrowLeft')d=dateMs(current)-DAY;if(e.key==='ArrowRight')d=dateMs(current)+DAY;if(e.key==='PageUp')d=dateMs(current)-DAY*7;if(e.key==='PageDown')d=dateMs(current)+DAY*7;if(e.key==='Home')d=START;if(e.key==='End')d=END;if(d!==undefined){e.preventDefault();stopPlay();setDate(iso(d),{align:true});}});
 $('#legendBtn').addEventListener('click',openLegend);$('#sourcesBtn').addEventListener('click',()=>openSources('toggle'));$('#overview').addEventListener('click',()=>openOverview(true));$('#prev').addEventListener('click',()=>step(-1));$('#next').addEventListener('click',()=>step(1));$('#play').addEventListener('click',play);consoleEl.addEventListener('focusin',reveal);
 $('#closeInfo').addEventListener('click',()=>{closePanel();timeline.focus({preventScroll:true});});
 $('#closeTimeline').addEventListener('click',()=>{hideInterface();$('#restorePanel').focus({preventScroll:true});});$('#restorePanel').addEventListener('click',()=>{reveal();timeline.focus({preventScroll:true});});$('#skipChapter').addEventListener('click',finishChapter);
 document.addEventListener('keydown',e=>{if(document.querySelector('dialog[open]'))return;if(chapterActive){if(e.key==='Escape'||e.code==='Space'){e.preventDefault();finishChapter();}if(e.key==='Tab'){e.preventDefault();$('#skipChapter').focus();}return;}if(e.key==='Escape'){annotations.cancel();reveal();closePanel();stopPlay();}if(e.code==='Space'&&!['INPUT','BUTTON','A'].includes(document.activeElement.tagName)&&document.activeElement!==map){e.preventDefault();play();}});
 window.addEventListener('resize',()=>{const dx=innerWidth-viewport.width,dy=innerHeight-viewport.height;camera.x+=dx/2;camera.y+=dy*.39;viewport={width:innerWidth,height:innerHeight};updateCamera();makeTimeline();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stopPlay();});
}
async function init(){
 try{const results=await Promise.all([fetch('history.json'),fetch('rivers.json'),fetch('city-boundaries.geojson')]);if(results.some(r=>!r.ok))throw Error('Не удалось загрузить данные');[data]=await Promise.all([results[0].json()]);const rivers=await results[1].json();const boundaryData=await results[2].json();cityBoundaries=new Map(boundaryData.features.map(feature=>[feature.properties.city,feature]));events=[...data.events,...await loadLocalEvents().catch(error=>{console.warn('Локальные события недоступны',error);return[];})].sort((a,b)=>a.start.localeCompare(b.start));dates=[...new Set(events.map(e=>e.start))].sort();drawGeography(rivers);resetCamera();makeTimeline();wireInteractions();setDate(current,{align:true,chapterIntro:false});$('#loading').classList.add('hidden');setTimeout(()=>$('#loading').remove(),400);document.fonts.ready.then(()=>{layoutLabels();annotations.draw();});}catch(error){$('#loading').innerHTML='<span>Не удалось открыть атлас. Обновите страницу или <a href="chronology.md">скачайте хронологию</a>.</span>';console.error(error);}
}
init();
