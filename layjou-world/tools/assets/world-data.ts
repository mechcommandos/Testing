
import fs from 'node:fs';
import {read,write} from './data.ts';

export const zones=['beach','forest','mountain','park'];
const data=(name:string,value:unknown)=>write('src/data/'+name+'.json',value);
const sound=(name:string)=>'audio.'+name+'.ogg';
const media=(id:string,effect='collect')=>({model:'model.'+id,icon:'icon.'+id,sound:sound(effect)});
export function worldData(){
  const models=read('design/world-models.json');
  const select=(kind:string)=>models.filter(m=>m.kind===kind);
  const items=read('src/data/items.json');
  for(const m of models.filter(m=>['food','tool','fish','butterfly','clothes'].includes(m.kind)))items.push({id:m.id,kind:m.kind,...media(m.id)});
  data('items',items);
  const families=Map.groupBy(select('furniture'),m=>m.family);
  data('furniture',[...families].map(([id,variants])=>({id,...media(variants[0].id),variants:variants.map(v=>({color:v.variant,...media(v.id)}))})));
  data('clothes',select('clothes').map(v=>({id:v.id,socket:v.socket,offset:v.offset,dyeAttribute:'COLOR_0',...media(v.id,'equip')})));
  data('fish',select('fish').map((v,i)=>({id:v.id,biome:v.biome,minLengthCm:8+i*2,maxLengthCm:15+i*3,...media(v.id,'catch')})));
  data('bugs',select('butterfly').map((v,i)=>({id:v.id,biome:v.biome,time:i%2?'dusk':'day',...media(v.id,'catch')})));
  const recipes=read('src/data/recipes.json');
  const foods=select('food');
  foods.slice(-10).forEach((v,i)=>recipes.push({id:'cook-'+v.id,inputs:[{item:foods[i].id,count:1},{item:foods[10+i].id,count:1}],result:v.id,...media(v.id,'recipe-ready')}));
  data('recipes',recipes);
  const npcs=read('design/characters.json').map(n=>({...n,...media(n.id,n.id+'-blip'),dialogue:n.id+'-welcome'}));
  data('npcs',npcs);
  const fr=['Tu entends les coquillages ? Avec trois, on peut fabriquer une lanterne pour le quai.','Chaque graine a son tiroir. Tu m’apportes une prune pour mon herbier ?','Les nuages passent si vite ! Une carotte pour la route et je monte les observer.','J’ai dessiné les étoiles sur une feuille. On partage une figue en attendant la nuit ?','La grande roue tourne enfin ! Une pause abricot avant le prochain tour ?'];
  const en=['Can you hear the shells? Three will make a lantern for the pier.','Every seed has a drawer. Could you bring a plum for my collection?','The clouds are racing! A carrot for the road and I can go watch them.','I drew the stars on a leaf. Shall we share a fig while we wait for night?','The wheel turns again! How about an apricot before the next ride?'];
  for(const [locale,lines] of [['fr',fr],['en',en]] as const)data('dialogues/'+locale,npcs.map((n,i)=>({id:n.dialogue,speaker:n.id,text:lines[i],...media(n.id,n.id+'-blip')})));
  data('quests',npcs.map((n,i)=>({id:i?'gift-'+n.id:'first-tide',giver:n.id,item:n.favoriteGifts[0],quantity:i?1:3,reward:i?'shell':'lantern',...media(n.favoriteGifts[0])})));
  data('events',npcs.map((n,i)=>({id:'meet-'+n.id,quest:i?'gift-'+n.id:'first-tide',dialogue:n.dialogue,...media(n.id,n.id+'-blip')})));
  const music=read('src/data/music.json');
  for(const [index,zone] of zones.entries()){
    const existing=zone==='beach'?read('src/data/zones/beach.json'):null;
    const residents=npcs.filter(n=>n.biome===zone);
    const props=models.filter(m=>m.biome===zone&&['nature','ride','bird','hare','butterfly','turtle'].includes(m.kind)&&m.state!=='restored');
    const placements=props.map((m,i)=>({...media(m.id),position:[(i%8)*2.8-10,0,Math.floor(i/8)*3+10]}));
    const poi=zone==='forest'?'mushroom-4':zone==='mountain'?'rock-6':'park-wheel-ruin';
    data('zones/'+zone,{...existing,id:zone,terrainMeters:{width:64,depth:64,height:[2,6,16,4][index]},placementHeight:'offset-from-terrain',atlas:'texture.'+zone+'-atlas',heightmap:'texture.'+zone+'-height',splat:'texture.'+zone+'-splat',splatChannels:existing?.splatChannels??['shore','soil','grass','stone'],music:music.find(t=>t.biome===zone&&t.period==='day').sound,nightMusic:music.find(t=>t.biome===zone&&t.period==='night').sound,ambience:sound(['waves','birds','wind','crickets'][index]),props:[...(existing?.props??[]),...placements],npcs:residents.map((n,i)=>({npc:n.id,position:[2+i*3,0,-4],...media(n.id,n.id+'-blip')})),pointsOfInterest:existing?.pointsOfInterest??[{id:poi,position:placements.find(p=>p.model==='model.'+poi)?.position??[0,0,0],...media(poi)}],triggers:residents.map((n,i)=>({event:'meet-'+n.id,position:[2+i*3,0,-4],radius:2}))});
  }
  data('park-restoration',select('ride').filter(m=>m.state==='ruin').map(m=>({id:m.family,ruin:media(m.id),restored:media('park-'+m.family+'-restored','success')})));
  const blueprints=[];
  for(const [id,width,depth,chimney] of [['tea-nook',1,1,false],['garden-room',2,1,false],['cloud-lodge',2,2,true],['dock-house',1,2,true],['longhouse',3,1,true],['fair-hall',3,2,false]] as const){
    const parts=[];
    const put=(part:string,x:number,y:number,z:number,yaw=0,scale=[1,1,1])=>parts.push({model:'model.cabin-'+part,position:[x,y,z],yaw,scale});
    for(let x=0;x<width;x++)for(let z=0;z<depth;z++){
      const u=x*2,v=z*2;
      put('floor',u,0,v);put('roof',u,2.1,v);
      if(z===depth-1)put('wall',u,.15,v+1);
      if(z===0&&x>0)put('wall',u,.15,v-1);
      if(x===0)put('wall',u-1,.15,v,Math.PI/2);
      if(x===width-1)put('wall',u+1,.15,v,Math.PI/2);
    }
    for(const side of [-1,1])put('wall',side*.735,.15,-1,0,[.265,1,1]);
    put('wall',0,1.95,-1,0,[.47,.10,1]);
    put('door',0,.15,-1);put('stairs',0,0,-1.6,0,[1,.15/.72,1]);
    put('window',width*2-1.0,1.05,0,Math.PI/2);
    if(chimney)put('chimney',.46,2.12,depth*2-2);
    blueprints.push({id,gridMeters:2,widthMeters:2*width,depthMeters:2*depth,...media('shell-cabin','door'),parts});
  }
  data('cabins',blueprints);
  data('interface',{panel:{texture:'ui.panel',slices:[12,12,12,12]},button:{texture:'ui.button',slices:[10,10,10,10]},joystick:'ui.joystick',thumb:'ui.thumb',bar:'ui.bar',fill:'ui.fill',cursor:'ui.cursor',inventory:'ui.inventory'});
}
export function zoneIndex(assets){
  const valid=new Map(assets.map(a=>[a.id,a]));
  // Imported models with "preload": false (the player outfits) load on demand, not with a zone.
  const importedPath='design/imported-models.json';
  const onDemand=new Set<string>(fs.existsSync(importedPath)?read(importedPath).filter(m=>m.preload===false).map(m=>m.id):[]);
  return Object.fromEntries(zones.map(zone=>{
    const ids=new Set<string>();
    const add=id=>{if(ids.has(id)||!valid.has(id))return;ids.add(id);for(const d of valid.get(id).dependencies)add(d);};
    for(const a of assets)if((a.biome===zone||a.biome==='shared')&&!onDemand.has(a.id.slice(a.id.indexOf('.')+1)))add(a.id);
    function walk(v){if(typeof v==='string')add(v);else if(v&&typeof v==='object')Object.values(v).forEach(walk);}
    walk(read('src/data/zones/'+zone+'.json'));
    return [zone,[...ids].sort()];
  }));
}
