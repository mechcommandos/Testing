import fs from 'node:fs';
import path from 'node:path';
import { inflateSync, deflateSync, crc32 } from 'node:zlib';

const specs={melo:[1024,1024],sivelle:[1024,1024],nuvin:[1024,1024],orlune:[1024,1024],pibou:[1024,1024],logo:[2048,1024],title:[1920,1080],splash:[1440,2560],'app-ios':[1024,1024],'app-android':[1024,1024]};
const inbox='assets_ai/inbox';
const out='assets_ai/optimized';
function chunk(tag:string,data:Buffer){
  const type=Buffer.from(tag);
  const bytes=Buffer.alloc(data.length+12);
  bytes.writeUInt32BE(data.length); type.copy(bytes,4); data.copy(bytes,8);
  bytes.writeUInt32BE(crc32(bytes.subarray(4,-4)),bytes.length-4);
  return bytes;
}
function optimize(name:string, input:Buffer) {
  const size=specs[name], header=input.subarray(0,8);
  if(!size||header.toString('hex')!=='89504e470d0a1a0a')throw Error('Unknown art or invalid PNG: '+name);
  let offset=8,ihdr:Buffer|undefined,finished=false;
  const compressed:Buffer[]=[];
  while(offset+12<=input.length){
    const len=input.readUInt32BE(offset),end=offset+12+len;
    if(end>input.length||crc32(input.subarray(offset+4,end-4))!==input.readUInt32BE(end-4))throw Error('Damaged PNG: '+name);
    const tag=input.toString('ascii',offset+4,offset+8),data=input.subarray(offset+8,end-4);
    if(tag==='IHDR')ihdr=data;
    if(tag==='IDAT')compressed.push(data);
    if(tag==='IEND'){finished=true;break;}
    offset=end;
  }
  if(!finished||!ihdr||ihdr.length!==13||ihdr.readUInt32BE(0)!==size[0]||ihdr.readUInt32BE(4)!==size[1])throw Error('Wrong dimensions: '+name);
  const color=ihdr[9];
  if(ihdr[8]!==8||![2,6].includes(color)||ihdr[12]!==0)throw Error('Use 8-bit RGB/RGBA non-interlaced sRGB: '+name);
  if(name.startsWith('app-')&&color!==2)throw Error('App icons must be RGB: '+name);
  if(['melo','sivelle','nuvin','orlune','pibou','logo'].includes(name)&&color!==6)throw Error('Portrait and logo require RGBA: '+name);
  const expected=(1+size[0]*(color===2?3:4))*size[1];
  const raw=inflateSync(Buffer.concat(compressed),{maxOutputLength:expected});
  if(raw.length!==expected)throw Error('Invalid PNG rows: '+name);
  return Buffer.concat([header,chunk('IHDR',ihdr),chunk('sRGB',Buffer.from([0])),chunk('IDAT',deflateSync(raw,{level:9})),chunk('IEND',Buffer.alloc(0))]);
}
fs.mkdirSync(inbox,{recursive:true});
const batch=fs.readdirSync(inbox).filter(n=>n.endsWith('.png')).map(n=>[n,optimize(path.parse(n).name,fs.readFileSync(path.join(inbox,n)))] as const);
fs.mkdirSync(out,{recursive:true});
for(const [n,b] of batch)fs.writeFileSync(path.join(out,n),b);
console.log('Optimized art files:',batch.length);
