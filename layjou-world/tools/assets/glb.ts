import fs from 'node:fs';

export function readGLB(path: string) {
  const b = fs.readFileSync(path);
  if (b.toString('ascii', 0, 4) !== 'glTF' || b.readUInt32LE(4) !== 2 || b.readUInt32LE(8) !== b.length) throw Error('Invalid GLB: ' + path);
  const end = 20 + b.readUInt32LE(12);
  return { doc: JSON.parse(b.toString('utf8', 20, end)), binary: b.subarray(end + 8) };
}
function chunk(bytes: Buffer, type: number, pad: number) {
  const out = Buffer.alloc(8 + Math.ceil(bytes.length / 4) * 4, pad);
  out.writeUInt32LE(out.length - 8); out.writeUInt32LE(type, 4); bytes.copy(out, 8);
  return out;
}
export function shareAtlas(path: string) {
  const { doc, binary } = readGLB(path);
  const image = doc.images[0];
  if (image.uri) return;
  const removed = image.bufferView;
  const views: Buffer[] = [];
  let size = 0;
  doc.bufferViews = doc.bufferViews.filter((v, i) => {
    if (i === removed) return false;
    const start = v.byteOffset ?? 0;
    const segment = binary.subarray(start, start + v.byteLength);
    v.byteOffset = size;
    const padding = (4 - segment.length % 4) % 4;
    views.push(segment, Buffer.alloc(padding)); size += segment.length + padding;
    return true;
  });
  const remap = (obj) => { if (obj?.bufferView > removed) obj.bufferView--; };
  for (const acc of doc.accessors) remap(acc);
  for (const mesh of doc.meshes) for (const p of mesh.primitives) remap(p.extensions?.KHR_draco_mesh_compression);
  delete image.bufferView;
  image.uri = '../textures/' + doc.materials[0].name + '.png';
  doc.buffers[0].byteLength = size;
  const json = chunk(Buffer.from(JSON.stringify(doc)), 0x4e4f534a, 32);
  const bin = chunk(Buffer.concat(views), 0x004e4942, 0);
  const head = Buffer.alloc(12); head.write('glTF'); head.writeUInt32LE(2, 4); head.writeUInt32LE(12 + json.length + bin.length, 8);
  fs.writeFileSync(path, Buffer.concat([head, json, bin]));
}
