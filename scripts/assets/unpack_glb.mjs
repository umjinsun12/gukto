// pack_glb.mjs 로 눌러 담은 모형 파일을 다시 푼다(값은 그대로). split_parts.py 로 나누기 전에 쓴다: node scripts/assets/unpack_glb.mjs <파일.glb>
import { readFileSync, writeFileSync } from 'node:fs';
import { MeshoptDecoder } from 'meshoptimizer/decoder';

const path = process.argv[2], file = readFileSync(path), n = file.readUInt32LE(12), j = JSON.parse(file.subarray(20, 20 + n)), bin = file.subarray(28 + n), K = 'EXT_meshopt_compression';
if (!j.extensionsUsed?.includes(K)) { console.log('이미 풀린 파일', path); process.exit(); }
await MeshoptDecoder.ready; const out = []; let at = 0;
j.bufferViews = j.bufferViews.map((v) => {
  const { [K]: x, ...rest } = v.extensions, raw = Buffer.alloc(x.byteStride * x.count); MeshoptDecoder.decodeGltfBuffer(raw, x.count, x.byteStride, new Uint8Array(bin.subarray(x.byteOffset, x.byteOffset + x.byteLength)), x.mode, x.filter);
  const { extensions, ...view } = { ...v, buffer: 0, byteOffset: at, byteLength: raw.length }; if (Object.keys(rest).length) view.extensions = rest;
  out.push(raw, Buffer.alloc(-raw.length & 3)); at += raw.length + (-raw.length & 3); return view;
});
j.buffers = [{ byteLength: at }]; for (const k of ['extensionsUsed', 'extensionsRequired']) { j[k] = (j[k] ?? []).filter((e) => e !== K); if (!j[k].length) delete j[k]; }
let head = Buffer.from(JSON.stringify(j)); head = Buffer.concat([head, Buffer.alloc(-head.length & 3, 32)]);
const top = Buffer.alloc(20), mid = Buffer.alloc(8); top.write('glTF', 0); top.writeUInt32LE(2, 4); top.writeUInt32LE(28 + head.length + at, 8); top.writeUInt32LE(head.length, 12); top.write('JSON', 16); mid.writeUInt32LE(at, 0); mid.write('BIN\0', 4);
writeFileSync(path, Buffer.concat([top, head, mid, ...out])); console.log(path, file.length, '→', 28 + head.length + at);
