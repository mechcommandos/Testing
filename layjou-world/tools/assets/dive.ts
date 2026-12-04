/**
 * Adds the "dive" clip (underwater breaststroke) to every character rig GLB: the player outfits
 * (skin-*) and the chibi rigs. The rigs are rigid hierarchies (body, head, two arms, two legs), so
 * the softness comes from the motion itself: dense samples (30 per second) on a smooth periodic
 * spline, arms that roll on themselves while they pull, legs that whip past "together" and settle,
 * and a head that looks up during the pull. The body lean is left to the game (it follows the
 * swimmer's climb or descent).
 *
 * Run `npm run assets:dive` (also part of `npm run assets:build`, after the models). A model that
 * already has the clip is left alone; pass --force to rebuild it.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

export const DIVE_SECONDS = 1.6;
const FPS = 30;
type Euler = [number, number, number];
type Key = [number, Euler];

const PI = Math.PI;
// Left side, in the body frame: (0,0,0) hangs down, x = π points along the body above the head,
// y rolls the limb on itself, a negative z spreads a left limb outward. The right side mirrors y and z.
const ARM: Key[] = [
  [0.0, [PI * 0.93, 0.0, -0.14]], // reach: hands together ahead of the head
  [0.16, [PI * 0.87, 0.22, -0.5]], // catch: hands part, palms turn out
  [0.34, [PI * 0.64, 0.46, -1.12]], // pull: wide sweep
  [0.48, [PI * 0.52, 0.24, -0.62]], // in-sweep
  [0.6, [PI * 0.56, -0.12, -0.18]], // hands meet under the chest
  [0.74, [PI * 0.88, -0.06, -0.08]], // shoot forward
  [0.88, [PI * 0.96, 0.0, -0.12]], // glide (slight overshoot)
];
const LEG: Key[] = [
  [0.0, [0.04, 0.0, -0.05]], // together
  [0.4, [0.3, 0.08, -0.22]], // knees start to draw
  [0.55, [0.86, 0.24, -0.58]], // frog
  [0.66, [0.38, 0.12, -0.72]], // kick out and round
  [0.76, [-0.1, -0.02, 0.03]], // snap together, past straight
  [0.88, [0.04, 0.0, -0.04]], // settle
];
const HEAD: Key[] = [
  [0.0, [0.04, 0, 0]],
  [0.36, [-0.2, 0, 0]], // looks ahead during the pull
  [0.62, [-0.06, 0, 0]],
  [0.8, [0.06, 0, 0]], // tucks a little as the arms shoot forward
];

/** Periodic Catmull-Rom spline through keyframes on [0, 1). */
export function sample(keys: Key[], t: number): Euler {
  const n = keys.length;
  const p = ((t % 1) + 1) % 1;
  let i = n - 1;
  for (let k = 0; k < n; k++) if (keys[k]![0] <= p) i = k;
  const at = (k: number) => keys[((k % n) + n) % n]!;
  const time = (k: number) => at(k)[0] + Math.floor(k / n) * 1;
  const t1 = time(i);
  let t2 = time(i + 1);
  if (t2 <= t1) t2 += 1;
  const u = (p - t1 + (p < t1 ? 1 : 0)) / (t2 - t1);
  const [p0, p1, p2, p3] = [at(i - 1)[1], at(i)[1], at(i + 1)[1], at(i + 2)[1]];
  const out: Euler = [0, 0, 0];
  for (let c = 0; c < 3; c++) {
    const a = p0[c]!, b = p1[c]!, d = p2[c]!, e = p3[c]!;
    out[c] = 0.5 * (2 * b + (-a + d) * u + (2 * a - 5 * b + 4 * d - e) * u * u + (-a + 3 * b - 3 * d + e) * u * u * u);
  }
  return out;
}

/** Same convention as Babylon's Quaternion.FromEulerAngles(x, y, z): yaw (y), then pitch (x), then roll (z). */
export function quat([x, y, z]: Euler): [number, number, number, number] {
  const [hx, hy, hz] = [x / 2, y / 2, z / 2];
  const [sx, cx, sy, cy, sz, cz] = [Math.sin(hx), Math.cos(hx), Math.sin(hy), Math.cos(hy), Math.sin(hz), Math.cos(hz)];
  return [cy * sx * cz + sy * cx * sz, sy * cx * cz - cy * sx * sz, cy * cx * sz - sy * sx * cz, cy * cx * cz + sy * sx * sz];
}

const mirror = ([x, y, z]: Euler): Euler => [x, -y, -z];

/** Rotation keys for one node over the loop (first and last samples equal, quaternions sign-continuous). */
export function track(keys: Key[], right: boolean): Float32Array {
  const frames = Math.round(DIVE_SECONDS * FPS);
  const out = new Float32Array((frames + 1) * 4);
  let prev: number[] | null = null;
  for (let f = 0; f <= frames; f++) {
    const e = sample(keys, f / frames);
    let q = quat(right ? mirror(e) : e);
    if (prev && q[0] * prev[0]! + q[1] * prev[1]! + q[2] * prev[2]! + q[3] * prev[3]! < 0) q = [-q[0], -q[1], -q[2], -q[3]];
    out.set(q, f * 4);
    prev = q;
  }
  return out;
}

const pad4 = (b: Buffer) => (b.length % 4 ? Buffer.concat([b, Buffer.alloc(4 - (b.length % 4))]) : b);
function chunk(bytes: Buffer, type: number, fill: number): Buffer {
  const out = Buffer.alloc(8 + Math.ceil(bytes.length / 4) * 4, fill);
  out.writeUInt32LE(out.length - 8);
  out.writeUInt32LE(type, 4);
  bytes.copy(out, 8);
  return out;
}

/** Appends the clip to one GLB. Returns false when the file is not a character rig or already has it. */
export function addDiveClip(file: string, force = false): boolean {
  const b = fs.readFileSync(file);
  if (b.toString('ascii', 0, 4) !== 'glTF') throw Error('Invalid GLB: ' + file);
  const jsonEnd = 20 + b.readUInt32LE(12);
  const doc = JSON.parse(b.toString('utf8', 20, jsonEnd));
  let bin = b.subarray(jsonEnd + 8, jsonEnd + 8 + b.readUInt32LE(jsonEnd));
  const nodes: { name?: string }[] = doc.nodes ?? [];
  const find = (suffix: string) => nodes.findIndex((n) => n.name?.endsWith(suffix));
  const parts = { armL: find('-arm-left'), armR: find('-arm-right'), legL: find('-leg-left'), legR: find('-leg-right'), head: find('-head') };
  if (Object.values(parts).some((i) => i < 0)) return false;
  doc.animations ??= [];
  const existing = doc.animations.findIndex((a: { name: string }) => a.name === 'dive');
  if (existing >= 0 && !force) return false;
  if (existing >= 0) doc.animations.splice(existing, 1); // its few hundred bytes of keys stay in the buffer

  const frames = Math.round(DIVE_SECONDS * FPS);
  const times = new Float32Array(frames + 1).map((_, i) => (i / frames) * DIVE_SECONDS);
  const blobs: Buffer[] = [];
  let offset = pad4(bin).length;
  const addAccessor = (data: Float32Array, type: 'SCALAR' | 'VEC4', minmax: boolean) => {
    const bytes = Buffer.from(data.buffer, data.byteOffset, data.byteLength);
    doc.bufferViews.push({ buffer: 0, byteOffset: offset, byteLength: bytes.length });
    blobs.push(pad4(bytes));
    offset += pad4(bytes).length;
    const acc: Record<string, unknown> = { bufferView: doc.bufferViews.length - 1, componentType: 5126, count: type === 'SCALAR' ? data.length : data.length / 4, type };
    if (minmax) Object.assign(acc, { min: [data[0]], max: [data[data.length - 1]] });
    doc.accessors.push(acc);
    return doc.accessors.length - 1;
  };
  const input = addAccessor(times, 'SCALAR', true);
  const samplers: object[] = [];
  const channels: object[] = [];
  for (const [node, keys, right] of [
    [parts.armL, ARM, false],
    [parts.armR, ARM, true],
    [parts.legL, LEG, false],
    [parts.legR, LEG, true],
    [parts.head, HEAD, false],
  ] as const) {
    samplers.push({ input, output: addAccessor(track(keys as Key[], right), 'VEC4', false), interpolation: 'LINEAR' });
    channels.push({ sampler: samplers.length - 1, target: { node, path: 'rotation' } });
  }
  doc.animations.push({ name: 'dive', samplers, channels });
  bin = Buffer.concat([pad4(bin), ...blobs]);
  doc.buffers[0].byteLength = bin.length;
  const json = chunk(Buffer.from(JSON.stringify(doc)), 0x4e4f534a, 32);
  const body = chunk(bin, 0x004e4942, 0);
  const head = Buffer.alloc(12);
  head.write('glTF');
  head.writeUInt32LE(2, 4);
  head.writeUInt32LE(12 + json.length + body.length, 8);
  fs.writeFileSync(file, Buffer.concat([head, json, body]));
  return true;
}

/** Every character GLB of the manifest gets the clip; the manifest's byte counts and hashes follow. */
export function addDive(force = process.argv.includes('--force')): string[] {
  const manifestPath = path.resolve('public/assets/manifest.json');
  const text = fs.readFileSync(manifestPath, 'utf8');
  const eol = text.includes('\r\n') ? '\r\n' : '\n'; // keep the file's line endings
  const manifest = JSON.parse(text);
  const changed: string[] = [];
  for (const asset of manifest.assets as { id: string; path: string; type: string; bytes?: number; sha256?: string }[]) {
    if (asset.type !== 'model') continue;
    const file = path.resolve('public/assets', asset.path);
    if (!fs.existsSync(file) || !addDiveClip(file, force)) continue;
    const bytes = fs.readFileSync(file);
    asset.bytes = bytes.length;
    asset.sha256 = crypto.createHash('sha256').update(bytes).digest('hex');
    changed.push(asset.id);
  }
  if (changed.length) fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2).replace(/\n/g, eol) + eol);
  return changed;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  process.chdir(fileURLToPath(new URL('../..', import.meta.url)));
  const changed = addDive();
  console.log(changed.length ? `dive clip added to ${changed.join(', ')}` : 'dive clip: nothing to do');
}
