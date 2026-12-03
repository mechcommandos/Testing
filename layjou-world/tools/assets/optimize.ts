import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {readGLB,shareAtlas} from './glb.ts';

function findBinary(name:string){
  const filename=process.platform==='win32'?name+'.exe':name;
  for(const directory of (process.env.PATH??'').split(path.delimiter)){
    const candidate=path.join(directory,filename);
    if(fs.existsSync(candidate)&&fs.statSync(candidate).isFile())return candidate;
  }
}
function invoke(program:string,args:string[]){
  const r=spawnSync(program,args,{stdio:'inherit'});
  if(r.error||r.status!==0)throw Error('Asset optimizer failed: '+program,{cause:r.error});
}
export function optimize(){
  const localCli=path.resolve('node_modules/@gltf-transform/cli/bin/cli.js');
  const cli=process.env.GLTF_TRANSFORM_CLI||(fs.existsSync(localCli)?localCli:findBinary('gltf-transform'));
  for(const file of fs.readdirSync('public/assets/models').filter(n=>n.endsWith('.glb')).sort()){
    const src=path.resolve('public/assets/models',file);
    if(readGLB(src).doc.images[0].uri)continue;
    if(cli){
      const temp=path.resolve('.cache','opt-'+file);
      const isNode=/\.[cm]?js$/i.test(cli);
      invoke(isNode?process.execPath:cli,[...(isNode?[cli]:[]),'dedup',src,temp]);
      shareAtlas(temp);
      fs.copyFileSync(temp,src);
    }else shareAtlas(src);
  }
  const encoder=findBinary('toktx');
  const basis=encoder?undefined:findBinary('basisu');
  const folder='public/assets/textures';
  for(const name of fs.readdirSync(folder).filter(n=>n.endsWith('-atlas.png')).sort()){
    const png=path.resolve(folder,name);
    const ktx=png.replace(/\.png$/,'-gpu.ktx2');
    if(encoder)invoke(encoder,['--t2','--encode','uastc','--genmipmap',ktx,png]);
    else if(basis)invoke(basis,['-ktx2','-uastc','-mipmap','-file',png,'-output_file',ktx]);
    else if(fs.existsSync(ktx))fs.unlinkSync(ktx);
  }
}
