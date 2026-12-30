// 카메라 시험: 다리 위에서 어느 쪽을 보고 서도 카메라가 달리는 사람 몸속으로 들어가지 않는다
import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createServer } from 'vite';

const v = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
after(() => v.close());
const { ChaseCamera } = await v.ssrLoadModule('/src/camera.ts'), { PerspectiveCamera } = await v.ssrLoadModule('three');

/** z 축을 따라 곧게 뻗은 길 */
const field = (bridge) => ({ water: -9, ground: () => 0, route: {
  nearest: (x, z) => ({ s: z, d: Math.abs(x), lateral: -x, y: 0, bridge }), offset: (s, l) => ({ x: -l, z: s, y: 0, tx: 0, tz: 1, bridge }), at: (s) => ({ x: 0, y: 0, z: s, tx: 0, tz: 1, bridge }) } });
const ride = (bridge, aspect, x, heading, yaw, pitch, zoom) => {
  const cam = new PerspectiveCamera(56, aspect, 0.3, 100), c = new ChaseCamera(cam, field(bridge)), p = { x, y: 0, z: 500, heading, speed: 0, grade: 0 };
  c.snap(p); for (let i = 0; i < 90; i++) c.update(p, { yaw, pitch, zoom, dragging: true, lastLook: 0 }, 1 / 30);
  return { p: cam.position, d: Math.hypot(cam.position.x - x, cam.position.y - 1.3, cam.position.z - 500) };
};

test('카메라는 달리는 사람에게서 늘 2m 넘게 떨어진다', () => {
  let min = { d: 99 };
  for (const bridge of [true, false]) for (const aspect of [1.78, 0.46]) for (const x of [-2.4, -1.5, 0, 1.5, 2.4]) for (let h = 0; h < 24; h++) for (const yaw of [-3, -1.2, -0.3, -0.1, 0, 0.1, 0.3, 1.2, 3]) for (const pitch of [-0.32, 0, 0.95]) for (const zoom of [0.55, 1, 1.5, 3.2]) {
    const { d } = ride(bridge, aspect, x, (h / 12) * Math.PI, yaw, pitch, zoom); if (d < min.d) min = { d, bridge, aspect, x, h, yaw, pitch, zoom };
  }
  assert.ok(min.d > 1.99, JSON.stringify(min));
});

test('다리를 따라 달릴 때는 트러스 안쪽에 머문다', () => {
  for (const x of [-1.6, 0, 1.6]) for (const h of [0, Math.PI, 0.2]) assert.ok(Math.abs(ride(true, 1.78, x, h, 0, 0, 1).p.x) < 2.41);
});
