// 주행 영상 만들기: node scripts/ride-video.mjs <결과.mp4>  (URL=미리보기 주소, ffmpeg 필요)
// 전 구간 빨리 보기: FROM=0 TO=6324 SCALE=10 node scripts/ride-video.mjs <결과.mp4>
// 시계를 멈추고 한 장씩 진행시켜 찍으므로 컴퓨터 속도와 상관없이 30fps로 고르게 나온다.
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
const out = process.argv[2], W = 1280, H = 720, FPS = 30;
const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', String(FPS), '-i', '-', '-c:v', 'libx264', '-b:v', '6500k', '-maxrate', '9000k', '-bufsize', '12000k', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] }), p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
await p.clock.install(); await p.goto(process.env.URL ?? 'http://localhost:4180/?section=neungnae-yangsu');
await p.waitForSelector('#start:enabled', { timeout: 40000 }); await p.click('#start'); await p.waitForFunction(() => window.__gukto && document.querySelector('#home').hidden, null, { timeout: 90000 });
const TO = Number(process.env.TO ?? 0), SCALE = Number(process.env.SCALE ?? 10);
await p.evaluate((s) => { const g = window.__gukto; g.ride.teleport(g.me, s); g.ride.setAuto(g.me, true); }, Number(process.env.FROM ?? 2400));
if (!TO) await p.waitForTimeout(5000);
await p.clock.pauseAt(Date.now() + 2000);
const shot = async (n, side) => { for (let i = 0; i < n; i++) {
  if (side) await p.evaluate((k) => { const g = window.__gukto, m = g.me, a = m.heading + Math.PI * (0.62 + 0.25 * k), x = m.x + Math.sin(a) * 4.6, z = m.z + Math.cos(a) * 4.6; g.probe.pose = { p: [x, g.route.at(m.s).y + 1.25, z], yaw: Math.atan2(x - m.x, z - m.z), pitch: -0.05, fov: 40 }; }, i / n);
  await p.clock.runFor(1000 / FPS); const j = await p.screenshot({ type: 'jpeg', quality: 93 }); if (!ff.stdin.write(j)) await new Promise((r) => ff.stdin.once('drain', r)); } };
if (TO) {
  await p.evaluate((v) => document.querySelector(`button[data-v="${v}"]`).click(), SCALE);
  for (let i = 0; i < 9000 && await p.evaluate((to) => window.__gukto.me.s < to - 3, TO); i++) await shot(1, false);
} else {
await shot(Number(process.env.N1 ?? 300), false); await shot(Number(process.env.N2 ?? 150), true);
}
ff.stdin.end(); await new Promise((r) => ff.on('close', r)); await b.close();
