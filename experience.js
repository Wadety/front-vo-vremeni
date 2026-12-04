export const CHAPTERS={
 prologue:{id:'prologue',title:'ПРОЛОГ',subtitle:'Перед битвой за Москву',dates:'22.06.1941-29.09.1941'},
 defense:{id:'defense',title:'ПЕРИОД I',subtitle:'Оборона Москвы',dates:'30.09.1941-05.12.1941'},
 advance:{id:'advance',title:'ПЕРИОД II',subtitle:'Контрнаступление и общее наступление',dates:'05.12.1941-20.04.1942'}
};
export const chapterFor=date=>date<'1941-09-30'?CHAPTERS.prologue:date<'1941-12-05'?CHAPTERS.defense:CHAPTERS.advance;
export const numericDate=date=>date.slice(8,10)+'.'+date.slice(5,7)+'.'+date.slice(0,4);
export function eventDate(event){
 if(event.id==='event-1')return 'Июль 1941';
 if(event.id==='event-39')return 'Февраль-март 1942';
 return numericDate(event.start)+(event.start===event.end?'':'-'+numericDate(event.end));
}
const aliases={
 'Калуга':['Калужское направление','Калужском направлении','Калужское'],
 'Яхрома':['Яхромское направление','Яхромском направлении'],
 'Тула':['Тульское направление','Тульском направлении'],
 'Калинин':['Калининское направление','Калининском направлении'],
 'Волоколамск':['Волоколамское направление','Волоколамском направлении'],
 'Серпухов':['Серпуховское направление','Серпуховском направлении']
};
export function eventTargets(event,cities){
 const territory=event.territory.replace(/Москва-Волга/g,'канал');
 const found=[];
 for(const city of cities){
  const names=[city.name,...aliases[city.name]||[]];
  const matches=names.map(name=>({name,index:territory.indexOf(name)})).filter(m=>m.index>=0).sort((a,b)=>a.index-b.index||b.name.length-a.name.length);
  if(matches.length)found.push({city,label:matches[0].name,index:matches[0].index});
 }
 return found.sort((a,b)=>a.index-b.index);
}
export function palette(count,random=Math.random){
 const base=random()*360,step=360/Math.max(count,1),order=Array.from({length:count},(_,i)=>i);
 for(let i=order.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[order[i],order[j]]=[order[j],order[i]];}
 return order.map(i=>`hsl(${Math.round((base+i*step)%360)} var(--event-saturation) var(--event-lightness))`);
}
