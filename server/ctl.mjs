// 운영자 명령을 도는 서버에 보낸다. 쓰는 법: node ctl.mjs status | lines [수] | rm <글 번호> | rmall <이름표> | mute <이름표> [분] | chat off | chat on
import { connect } from 'node:net'; import { dirname, join } from 'node:path'; import { fileURLToPath } from 'node:url';
const env = process.env, pipe = env.TOGETHER_PIPE ?? join(env.TOGETHER_DATA ?? join(dirname(fileURLToPath(import.meta.url)), 'data'), 'ctl.sock');
const s = connect(pipe, () => s.write(`${process.argv.slice(2).join(' ')}\n`)); s.pipe(process.stdout); s.on('error', (e) => { console.error(`서버에 닿지 못했습니다(${e.code}). 켜져 있는지 보세요`); process.exitCode = 1; });
