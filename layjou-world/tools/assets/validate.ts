import {zoneIndex} from './world-data.ts';
import fs from 'node:fs';
import path from 'node:path';
import { entries, modelCatalog, read, write } from './data.ts';
import { readGLB } from './glb.ts';

const errors: string[]=[];
function check(condition: unknown,message: string){if(!condition) errors.push(message);}
const manifest=read('public/assets/manifest.json');
const assets=entries();
const ids=new Set(assets.map(a=>a.id));
check(ids.size===assets.length,'Duplicate asset IDs');
// Compared by id: hand-added entries may sit at the end of the manifest, the order carries no meaning.
const byId=(list)=>JSON.stringify([...list].sort((a,b)=>a.id.localeCompare(b.id)));
check(byId(assets)===byId(manifest.assets),'Manifest differs from disk');
const sortedZones=(z)=>JSON.stringify(Object.fromEntries(Object.entries(z).map(([k,v])=>[k,[...v].sort()])));
check(sortedZones(manifest.zones)===sortedZones(zoneIndex(assets)),'Zone index differs from disk');
const assetsById=new Map(assets.map(a=>[a.id,a]));
// A sound id (audio.dig.ogg) is the name of a recipe of the sound engine (src/data/sound.json), not a file;
// the old .aac twin of an id is read as its .ogg name.
const soundRules=read('src/data/sound.json');
const soundNames=new Set([...Object.keys(soundRules.remap),...Object.keys(soundRules.scores),...Object.keys(soundRules.beds)]);
const known=(id:string)=>id.startsWith('audio.')?soundNames.has(id.replace(/\.aac$/,'.ogg')):assetsById.has(id);
// Pipeline models (rebuilt by Blender) plus imported ones (the player outfits), kept by hand.
const catalog=modelCatalog();
const results=[];
function transform(p: number[],n) {
  const [x,y,z,w]=n.rotation??[0,0,0,1];
  const [a,b,c]=p.map((v,i)=>v*(n.scale?.[i]??1));
  const u=2*(y*c-z*b),v=2*(z*a-x*c),t=2*(x*b-y*a);
  return [a+w*u+y*t-z*v,b+w*v+z*u-x*t,c+w*t+x*v-y*u].map((e,i)=>e+(n.translation?.[i]??0));
}
for(const a of assets){
  for(const id of a.dependencies)check(ids.has(id),a.id+' unresolved '+id);
  if(a.type!=='model')continue;
  const {doc:j,binary}=readGLB('public/assets/'+a.path);
  const name=a.id.slice(6);
  const entry=catalog.find(m=>m.id===name);
  if(!entry){check(false,a.id+' has no catalog entry (design/world-models.json or design/imported-models.json)');continue;}
  const imported=entry.source==='imported';
  check(a.bytes<=1_000_000,a.id+' > 1 MB');
  const atlas=(entry?.atlas??a.biome)+'-atlas';
  check(j.materials?.length===1&&j.materials[0].name===atlas,a.id+' shared material');
  check(j.images?.length===1&&j.images[0].uri==='../textures/'+atlas+'.png',a.id+' atlas URI');
  check(j.bufferViews.every(v=>(v.byteOffset??0)+v.byteLength<=binary.length),a.id+' invalid buffer view');
  const roots=j.scenes[j.scene??0].nodes;
  check(roots.length===1&&j.nodes[roots[0]].name===name+'-root',a.id+' incorrect root');
  const root=j.nodes[roots[0]];
  check(!root.matrix&&!root.translation&&!root.scale&&!root.rotation,a.id+' nonidentity pivot');
  const names=j.nodes.map(n=>n.name);
  check(names.every(n=>n?.startsWith(name+'-')&&/^[a-z][a-z0-9-]+$/.test(n))&&new Set(names).size===names.length,a.id+' node names');
  let triangles=0;
  const low=[Infinity,Infinity,Infinity],high=low.map(()=>-Infinity);
  function visit(index:number,parents:number[]){
    const chain=[index,...parents], node=j.nodes[index];
    check(!node.matrix,a.id+' unexpected node matrix');
    for(const prim of j.meshes?.[node.mesh]?.primitives??[]){
      check((prim.mode??4)===4&&prim.material===0,a.id+' primitive/material');
      // Imported models may ship uncompressed (their size is still capped above).
      check(imported||Boolean(prim.extensions?.KHR_draco_mesh_compression),a.id+' missing Draco');
      triangles+=j.accessors[prim.indices].count/3;
      const pos=j.accessors[prim.attributes.POSITION];
      for(let bits=0;bits<8;bits++){
        let xyz=low.map((_,i)=>((bits>>i)&1?pos.max:pos.min)[i]);
        for(const k of chain) xyz=transform(xyz,j.nodes[k]);
        xyz.forEach((v,i)=>{low[i]=Math.min(low[i],v);high[i]=Math.max(high[i],v);});
      }
    }
    for(const child of node.children??[])visit(child,chain);
  }
  visit(roots[0],[]);
  const height=high[1]-low[1];
  check(triangles>0&&Number.isInteger(triangles)&&triangles<=a.triangleBudget,a.id+' triangle limit');
  check(Math.abs(low[1])<.003,a.id+' ground offset '+low[1]);
  check(height>.035&&height<(entry.family==='wheel'?10:4)&&high.every((v,i)=>v-low[i]<(entry.family==='wheel'?10:4.5)),a.id+' meter scale');
  if(entry.category==='character'){
    check(height>1.3&&height<2.1,'melo chibi scale');
    const clips=j.animations?.map(c=>c.name)??[];
    check(['idle','walk','run','jump','glide','swim','dive','fish','cook'].every(k=>clips.includes(k)),'Missing character clips');
  }
  if(entry.category==='fauna')check(j.animations?.some(c=>c.name==='swim'||c.name==='idle'),name+' animation');
  if(entry.kind==='clothes')check(j.meshes.every(m=>m.primitives.every(p=>Number.isInteger(p.attributes.COLOR_0))),name+' dye channel');
  results.push({model:name,triangles,budget:a.triangleBudget,bytes:a.bytes,materials:j.materials.length,heightM:+height.toFixed(3)});
}
function files(dir:string):string[]{return fs.readdirSync(dir,{withFileTypes:true}).flatMap(f=>f.isDirectory()?files(path.join(dir,f.name)):[path.join(dir,f.name)]);}
const entities={item:read('src/data/items.json'),result:read('src/data/items.json'),reward:read('src/data/items.json'),npc:read('src/data/npcs.json'),giver:read('src/data/npcs.json'),speaker:read('src/data/npcs.json'),quest:read('src/data/quests.json'),event:read('src/data/events.json'),dialogue:read('src/data/dialogues/fr.json')};
const mediaKeys=new Set('model icon sound atlas heightmap splat music step water fallback nightMusic ambience texture joystick thumb bar fill cursor inventory'.split(' '));
function refs(value,source:string){
  if(!value||typeof value!=='object')return;
  for(const [k,v] of Object.entries(value)){
    // Game data reuses some of these words for settings (key bindings, volumes, step sizes): only strings are references.
    if(mediaKeys.has(k)&&typeof v==='string')check(known(v),source+' unknown '+k+' '+v);
    if(typeof v==='string'&&/^(model|texture|ui|icon|audio)\./.test(v))check(known(v),source+' missing '+v);
    if(k in entities&&typeof v==='string')check(entities[k].some(x=>x.id===v),source+' unknown '+k+' '+v);
    if(k==='favoriteGifts')check(Array.isArray(v)&&v.every(id=>entities.item.some(x=>x.id===id)),source+' unknown gift');
    refs(v,source);
  }
}
for(const f of files('src/data').filter(f=>f.endsWith('.json')))refs(read(f),f);
check(JSON.stringify(entities.dialogue.map(x=>x.id))===JSON.stringify(read('src/data/dialogues/en.json').map(x=>x.id)),'Dialogue locale mismatch');
const zoneNames=Object.keys(manifest.zones);
for(const zone of zoneNames){
  const prefix='public/assets/textures/'+zone;
  for(const [suffix,depth,colorType] of [['-atlas.png',8,2],['-height.png',16,0],['-splat.png',8,6]]){
    const header=fs.readFileSync(prefix+suffix);
    check(header.readUInt32BE(16)<=1024&&header.readUInt32BE(20)<=1024&&header[24]===depth&&header[25]===colorType,zone+' terrain format '+suffix);
  }
  for(const id of manifest.zones[zone]){
    const asset=assetsById.get(id);
    check(asset&&asset.dependencies.every(d=>manifest.zones[zone].includes(d)),zone+' incomplete stream dependency '+id);
  }
}
for(const m of catalog){
  check(ids.has('model.'+m.id)&&ids.has('icon.'+m.id),'Missing media for '+m.id);
  const icon=fs.readFileSync('public/assets/ui/'+m.id+'.png');
  check(icon.readUInt32BE(16)===128&&icon.readUInt32BE(20)===128,'Icon dimensions '+m.id);
}
const garments=read('src/data/clothes.json');
for(const c of catalog.filter(m=>m.category==='character')){
  const {doc}=readGLB('public/assets/models/'+c.id+'.glb');
  for(const g of garments)check(doc.nodes.some(n=>n.name===c.id+'-'+g.socket),c.id+' missing socket '+g.socket);
}
const music=read('src/data/music.json');
check(music.length===8&&music.every(a=>a.seconds>=60&&a.seconds<=90&&Math.abs(a.masterLUFS+16)<.1),'Music count, duration or loudness');
for(const track of music){
  check(known(track.sound)&&known(track.fallback)&&track.loopSamples[1]===Math.round(track.seconds*48000),track.id+' invalid audio reference or loop');
}
const sounds=read('src/data/soundscape.json');
check(sounds.effects.length===40&&sounds.ambiences.length===5,'Audio inventory');
check(catalog.length===results.length&&results.length===new Set(catalog.map(m=>m.id)).size,'Model catalog mismatch');
check(assets.filter(a=>a.type==='icon').length>=120,'UI icon count');
const furniture=read('src/data/furniture.json');
check(furniture.length===60&&furniture.every(f=>new Set(f.variants.map(v=>v.color)).size===3),'Furniture variants');
for(const [kind,count] of [['food',40],['clothes',30],['tool',9],['module',7],['ride',14]])check(catalog.filter(m=>m.kind===kind).length===count,'Inventory '+kind);
check(catalog.filter(m=>m.category==='fauna').length===20&&entities.npc.length===5,'Fauna and NPC counts');
const cabins=read('src/data/cabins.json');
// The six pipeline blueprints; the game may add its own (layjou-home, 0.9.4).
for(const id of ['tea-nook','garden-room','cloud-lodge','dock-house','longhouse','fair-hall'])check(cabins.some(c=>c.id===id),'Missing cabin blueprint '+id);
for(const cabin of cabins){
  check(cabin.gridMeters===2&&cabin.widthMeters%2===0&&cabin.depthMeters%2===0,cabin.id+' grid');
  for(const piece of cabin.parts){
    check(piece.position?.length===3&&piece.position.every(Number.isFinite)&&piece.position[1]>=0,cabin.id+' placement');
    check(piece.scale?.length===3&&piece.scale.every(n=>Number.isFinite(n)&&n>0),cabin.id+' module scale');
  }
}
const manifestBytes=fs.statSync('public/assets/manifest.json').size;
const packBytes=assets.reduce((sum,a)=>sum+a.bytes,0)+manifestBytes;
const zoneBytes=Object.fromEntries(Object.entries(manifest.zones).map(([z,ids])=>[z,ids.reduce((sum,id)=>sum+assetsById.get(id).bytes,0)+manifestBytes]));
check(zoneBytes.beach<25_000_000,'Initial pack exceeds 25 MB');
const report={models:results.length,triangles:results.reduce((n,r)=>n+r.triangles,0),packBytes,zoneBytes,assets:assets.length,errors,results};
write('design/validation-world.json',report);

console.log(JSON.stringify({...report,results:undefined},null,2));
if(errors.length)process.exitCode=1;
