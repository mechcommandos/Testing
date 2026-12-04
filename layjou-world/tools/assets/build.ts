import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { generateData, manifest } from './data.ts';
import { optimize } from './optimize.ts';
import { addDive } from './dive.ts';

process.chdir(fileURLToPath(new URL('../..', import.meta.url)));
const cache = path.resolve('.cache');
fs.mkdirSync(cache, {recursive:true});
function blenderPath() {
  const candidates = [process.env.BLENDER_BIN, 'blender', path.resolve('.tools/Blender/blender.exe')];
  const found=candidates.find(p=>p && spawnSync(p,['--version'],{stdio:'ignore'}).status===0);
  if (!found) throw Error('Install Blender 4.5 LTS or set BLENDER_BIN to its executable.');
  return found;
}
let blender: string;
function run(exe: string,args: string[]) {
  const r=spawnSync(exe,args,{stdio:'inherit',env:{...process.env,PYTHONHASHSEED:'0'}});
  if (r.error || r.status!==0) throw Error('Stage failed: '+args.join(' '),{cause:r.error});
}
function py(script: string) {
  blender ??= blenderPath();
  run(blender,['-b','-t',script==='blender/beach.py'?'1':'0','--factory-startup','--python-exit-code','1','-P','tools/assets/'+script]);
}
const actions = {
  textures:()=>{py('textures/beach.py');py('textures/sprites.py');},
  models:()=>py('blender/beach.py'),
  optimize,
  // Underwater breaststroke clip on every character rig (keyframed here, after the Blender export).
  dive:()=>console.log('dive clip: '+(addDive().join(', ')||'already there')),
  icons:()=>py('icons/beach.py'),
  audio:()=>py('audio/beach.py'),
  data:()=>{generateData();manifest();},
  sheet:()=>py('blender/sheet.py'),
  validate:()=>{run(process.execPath,['tools/assets/validate.ts']);py('audio/verify.py');}
};
const stage=process.argv[2]??'build';
const stages=stage==='build'?Object.keys(actions):[stage];
for (const name of stages){
  if (!(name in actions)) throw Error('Unknown asset stage '+name);
  console.log('Asset stage: '+name);
  actions[name]();
}
