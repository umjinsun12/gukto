// 길가 나무 키 시험: 배율로 적을 값을 m 로 적어 나무가 몇 배로 커지는 실수를 막는다
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, test } from 'node:test';
import { createServer } from 'vite';

const v = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
after(() => v.close());
const T = await v.ssrLoadModule('/src/core/tree-height.ts'), S = await v.ssrLoadModule('/src/world/slim-trees.ts'), SECTIONS = await (await v.ssrLoadModule('/src/sections/registry.ts')).allSections();

/** 구간마다 길가 나무의 가장 큰 키(m). 길에서 near 안쪽은 참고 자료에서 잰 가로수, 그 밖은 뒤쪽 숲
 *  아라: 지점 21~26 의 가장 큰 가로수가 약 7.4m, 정서진 솔숲이 약 8m. 동쪽 41번 비탈의 나무는 참고 자료에서 8m 로 재어 심을 때의 흔들림(1.16배)까지 9.3m 다 */
/* 남한강과 북한강: 옛 철길 가로수와 숲 가장자리. 기존 능내역~양수역 구간과 같은 한도 */
const LIMIT = { ara: { near: 12, street: 9.5, back: 11 }, 'neungnae-yangsu': { near: 12, street: 13, back: 17 }, namhangang: { near: 12, street: 13, back: 17 }, bukhangang: { near: 12, street: 13, back: 17 }, saejae: { near: 12, street: 13, back: 17 } }, OTHER = { near: 12, street: 12, back: 17 };
/** 참고 자료에서 더 크게 잰 나무 한 그루씩. 7434.3m: 26-건물2 에서 약 9m 거리의 물가 나무 꼭대기가 화면 위 끝에 닿아 약 10m 로 쟀다. 심을 때의 흔들림(1.16배)까지 11.2m.
 *  7963.5m, 7968.3m: 28-앞 의 산울타리 뒤 소나무 두 그루. 옆 16.3m 로 두면 꼭대기가 약 11.6m, 12.9m 다 */
const TALLER = { 'ara 7434.3 -2.2': 11.2, 'ara 7963.5 -16.3': 13.5, 'ara 7968.3 -16.3': 14.5 };
// 아라 지점 6(1.39~1.69km) 오른쪽의 숲은 참고 자료에서 창고 지붕을 훌쩍 넘는 높은 나무라 한도를 따로 둔다. 15.1m 는 심는 키 13m 에 나무마다 다른 폭 1.16 을 곱한 값
// 목행교(남한강 424번) 양옆의 나무는 참고 자료에서 난간 위로 2~4m 올라온다. 상판이 둔치 땅에서 13~17m 위라, 땅에서 재면 16~20m 다(심을 때의 흔들림 1.16배까지)
const TALL = [{ id: 'namhangang', from: 124447, to: 124487, lat: [-30, 30], max: 22.7 }, { id: 'ara', from: 1390, to: 1692, lat: [7, 18], max: 15.1 },
  // 한강 지점 74 왼쪽 줄 포플러는 2026년 6월 참고 자료에서 곁의 느티나무(5m)보다 세 배 넘게 높다. 심는 키 15.5m 에 폭 1.16 을 곱한 값
  { id: 'hangang', from: 21300, to: 21620, lat: [-10, -10], max: 18 },
  // 한강 지점 113 오른쪽 큰 나무는 2015년 4월 참고 자료의 화소로 14.8m. 심는 키 14m 에 폭 1.16 을 곱한 값
  { id: 'hangang', from: 33190, to: 33250, lat: [5, 6], max: 16.4 },
  // 새재 57.36, 57.46km 마을의 큰 나무: 참고 자료의 나무갓 지름이 16m 이고 참고 자료에서 집 지붕의 세 배가 넘는다. 16.3m 는 어림
  { id: 'saejae', from: 57360, to: 57467, lat: [-9, 9], max: 16.3 }];

test('길가 나무가 정한 키를 넘지 않는다', () => {
  for (const d of Object.values(SECTIONS)) {
    const lim = LIMIT[d.id] ?? OTHER, rows = (d.wayside ?? []).filter((w) => w.kind === 'trees');
    for (const w of rows) { const h = T.tallest(w), tall = TALL.find((q) => q.id === d.id && w.from >= q.from && w.to <= q.to && w.lat >= q.lat[0] && w.lat <= q.lat[1]), max = TALLER[`${d.id} ${w.from} ${w.lat}`] ?? tall?.max ?? (Math.abs(w.lat) <= lim.near ? lim.street : lim.back); assert.ok(h > 1.5 && h <= max, `${d.id} ${w.from}~${w.to}m 옆 ${w.lat}m ${w.species}: ${h.toFixed(1)}m (한도 ${max}m)`); }
  }
});
test('모형의 높이표가 실제 모형과 같다', async () => {
  const b = await readFile('public/models/trees.bin'), n = b.readUInt32LE(0), head = JSON.parse(b.subarray(4, 4 + n).toString());
  for (const m of head) if (m.name in T.MODEL_HEIGHT) assert.ok(Math.abs(m.h - T.MODEL_HEIGHT[m.name]) < 0.15, `${m.name}: 모형 ${m.h}m, 표 ${T.MODEL_HEIGHT[m.name]}m`);
  for (const s of ['seapine', 'slim', 'spire', 'sakura']) for (let k = 1; k <= 4; k++) for (let l = 0; l < 3; l++) { const g = S.slimTree(s, k, l); g.computeBoundingBox(); const h = g.boundingBox.max.y; assert.ok(Math.abs(h - 1) < 1e-3, `${s} ${k} ${l}: 높이 1 이어야 하는데 ${h.toFixed(2)}`); }
});
