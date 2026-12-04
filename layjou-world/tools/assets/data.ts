import {worldData, zones, zoneIndex} from './world-data.ts';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

export const read = (p: string) => JSON.parse(fs.readFileSync(p, 'utf8'));
export function write(p: string, value: unknown) {
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, JSON.stringify(value, null, 2) + '\n');
}
export const hash = (p: string) => createHash('sha256').update(fs.readFileSync(p)).digest('hex');
export function generateData() {
  const catalog = read('design/beach-models.json');
  const media = (id: string, sound = 'collect') => ({ model: 'model.' + id, icon: 'icon.' + id, sound: 'audio.' + sound + '.ogg' });
  const item = (id: string) => ({ id, ...media(id) });
  const data = (name: string, value: unknown) => write('src/data/' + name + '.json', value);
  data('items', ['shell','starfish','bucket','lantern','crate','pebbles'].map(item));
  data('furniture', ['bench','stool','lantern','parasol','crate'].map(item));
  data('recipes', [{ id:'shell-lantern', inputs:[{item:'shell',count:3},{item:'pebbles',count:1}], result:'lantern', ...media('lantern') }]);
  data('npcs', read('design/characters.json').map(n => ({...n,...media(n.id,'melo-blip'),dialogue:'melo-welcome'})));
  data('quests', [{id:'first-tide',giver:'melo',item:'shell',quantity:3,reward:'lantern',...media('shell')}]);
  data('dialogues/fr', [{id:'melo-welcome',speaker:'melo',text:'Tu entends les coquillages ? Avec trois, on peut fabriquer une lanterne pour le quai.',...media('melo','melo-blip')}]);
  data('dialogues/en', [{id:'melo-welcome',speaker:'melo',text:'Can you hear the shells? Three will make a lantern for the pier.',...media('melo','melo-blip')}]);
  data('events', [{id:'meet-melo',quest:'first-tide',dialogue:'melo-welcome',...media('melo','melo-blip')}]);
  const positions = [[-6,0,-3],[4,0,7],[1,0,4],[-1,0,5],[-5,0,-1],[6,0,6],[1,0,-3],[3,0,2],[4,0,-1],[-3,0,2],[2,0,2],[3,0,-2],[-2,0,-3],[5,0,3],[-4,0,4],[4,0,-6]];
  data('zones/beach',{id:'beach',atlas:'texture.beach-atlas',heightmap:'texture.beach-height',splat:'texture.beach-splat',splatChannels:['shore','sand','grass','stone'],music:'audio.tide-melody.ogg',step:'audio.sand-step.ogg',water:'audio.splash.ogg',props:catalog.filter(n=>n.id!=='melo').map((n,i)=>({...media(n.id,n.id==='shell-cabin'?'door':'collect'),position:positions[i]})),npcs:[{npc:'melo',position:[2,0,-4],...media('melo','melo-blip')}],pointsOfInterest:[{id:'workshop',position:[4,0,-6],...media('shell-cabin','door')}],triggers:[{event:'meet-melo',position:[2,0,-4],radius:2}]});
  worldData();
}
/**
 * Model catalog: what Blender exports (design/world-models.json, rewritten by each build) plus the
 * models made outside the pipeline (design/imported-models.json, kept by hand: the player outfits
 * and the robot residents). An imported entry replaces the pipeline entry with the same id.
 * `atlas` names the texture a model uses when it differs from its biome (outfits are loaded in every
 * zone, biome "shared", but painted on the beach atlas).
 */
export function modelCatalog() {
  const imported = fs.existsSync('design/imported-models.json') ? read('design/imported-models.json') : [];
  const ids = new Set(imported.map(m => m.id));
  return [...read('design/world-models.json').filter(m => !ids.has(m.id)), ...imported];
}
export function entries() {
  const catalog = modelCatalog();
  const music=read('src/data/music.json');
  const residents=read('design/characters.json');
  const result = [];
  for (const [dir,kind] of Object.entries({models:'model',textures:'texture',audio:'audio',ui:'icon',sprites:'ui'})) {
    for (const file of fs.readdirSync('public/assets/' + dir).sort()) {
      const stem = path.parse(file).name;
      const p = dir + '/' + file;
      const model=catalog.find(n=>n.id===stem);
      const category=model?.category;
      let biome='shared';
      if(kind==='model'||kind==='icon')biome=model?.biome??'shared';
      if(kind==='texture')biome=zones.find(z=>stem.startsWith(z+'-'))??'shared';
      if(kind==='audio')biome=music.find(m=>m.id===stem)?.biome??residents.find(n=>stem===n.id+'-blip')?.biome??({waves:'beach',wind:'mountain',birds:'forest',crickets:'park'}[stem]??'shared');
      result.push({id:kind+'.'+(kind==='audio'?file:stem),path:p,type:kind,bytes:fs.statSync('public/assets/'+p).size,sha256:hash('public/assets/'+p),biome,triangleBudget:kind==='model'?({prop:800,character:6000,fauna:800,building:2000}[category]):0,dependencies:kind==='model'?['texture.'+(model?.atlas??biome)+'-atlas']:[]});
    }
  }
  return result;
}
export function manifest() {
  const assets=entries();
  write('public/assets/manifest.json',{version:1,base:'/assets/',initialZone:'beach',zones:zoneIndex(assets),assets});
}
