// 모형 파일 묶기: node scripts/assets/pack_glb.mjs <파일.glb>  (ara_parts.py 다음에 한 번)
// 값은 한 바이트도 바꾸지 않고 meshopt 로 눌러 담는다(EXT_meshopt_compression). 담은 뒤 다시 풀어 원래와 같은지 확인하고, 다르면 파일을 고치지 않는다
import { readFileSync, writeFileSync } from 'node:fs';
import { MeshoptEncoder } from 'meshoptimizer/encoder';
import { MeshoptDecoder } from 'meshoptimizer/decoder';

const path = process.argv[2], file = readFileSync(path), n = file.readUInt32LE(12), j = JSON.parse(file.subarray(20, 20 + n)), bin = file.subarray(28 + n);
if (j.extensionsUsed?.includes('EXT_meshopt_compression')) { console.log('이미 묶은 파일', path); process.exit(); }
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
const out = []; let at = 0, raw = 0; const push = (b) => { const o = at; out.push(b); at += b.length; const pad = -at & 3; if (pad) { out.push(Buffer.alloc(pad)); at += pad; } return o; };
const size = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 }, width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }, user = new Map();
for (const a of j.accessors) { if (user.has(a.bufferView) || a.byteOffset) throw new Error('묶음 하나를 여럿이 함께 쓰는 파일은 다루지 않는다'); user.set(a.bufferView, a); }
j.bufferViews = j.bufferViews.map((v, i) => {
  const a = user.get(i), index = v.target === 34963, stride = v.byteStride ?? size[a.componentType] * width[a.type], src = new Uint8Array(bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + stride * a.count)), mode = index ? 'INDICES' : 'ATTRIBUTES';
  const code = MeshoptEncoder.encodeGltfBuffer(src, a.count, stride, mode, 0), back = new Uint8Array(src.length); MeshoptDecoder.decodeGltfBuffer(back, a.count, stride, code, mode);
  if (Buffer.compare(back, src)) throw new Error(`되풀어 보니 다르다: ${i}`);
  const view = { ...v, buffer: 1, byteOffset: raw, byteLength: src.length, extensions: { EXT_meshopt_compression: { buffer: 0, byteOffset: push(Buffer.from(code)), byteLength: code.length, byteStride: stride, count: a.count, mode } } }; raw += (src.length + 3) & ~3; return view;
});
j.buffers = [{ byteLength: at }, { byteLength: raw, extensions: { EXT_meshopt_compression: { fallback: true } } }];
for (const k of ['extensionsUsed', 'extensionsRequired']) j[k] = [...(j[k] ?? []), 'EXT_meshopt_compression'];
let head = Buffer.from(JSON.stringify(j)); head = Buffer.concat([head, Buffer.alloc(-head.length & 3, 32)]);
const top = Buffer.alloc(20), mid = Buffer.alloc(8); top.write('glTF', 0); top.writeUInt32LE(2, 4); top.writeUInt32LE(28 + head.length + at, 8); top.writeUInt32LE(head.length, 12); top.write('JSON', 16); mid.writeUInt32LE(at, 0); mid.write('BIN\0', 4);
writeFileSync(path, Buffer.concat([top, head, mid, ...out])); console.log(path, file.length, '→', 28 + head.length + at);
