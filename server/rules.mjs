// 글과 별명의 규칙. 시각과 소켓을 모르는 함수만 두어 그대로 시험한다
/** 한 낱말 안에서 찾는 욕설, 음란한 말, 혐오하는 말 */
const WORDS = [
  /[시씨쒸쉬슈쓔씌][발빨벌뻘팔펄](?![점표매행송주명견역차])/, /^시바(?![견스])/, /ㅅㅂ|ㅆㅂ|ㅅㅍ|ㅆㅍ|ㅄ|ㅂㅅ|ㅈㄹ|ㅈㄴ|ㅗㅗ|ㅈ같/,
  /[병븅빙븽뷩븡][신슨싄]/, /[좆좇졷]|존나|존내|졸라게/, /개[새섀쌔색][끼키]?(?!벽|벌)|[새섀쌔]끼(?![손발줄오고])|새퀴/, /씹(?![어었으는던고])/,
  /지랄|염병|엠창|느금|느개비|니애미|니엄마|니미럴|닥쳐|미친[년놈새]|[창걸]레년/,
  /봊|잠지|[섹쎅]스|섻|야동|딸딸이|딸치|노팬티|젖꼭|조건만남|원나잇|성매매|몸캠|강간|따먹|떡치|질싸|사까시|애널|기모[찌띠]/,
  /한남충|한녀(?!석)|김치녀|된장녀|맘충|틀딱|짱깨|쪽바리|깜둥/,
  /fuck|fuk|shit|bitch|pussy|cunt|porn|nigg|asshole|whore|slut/,
];
/** 링크, 남을 다른 곳으로 부르는 말, 전화번호. 가리지 않고 글을 통째로 막는다 */
const LINK = /https?:\/\/|www\s*\.|t\.me|[a-z0-9-]{2,}\s*\.\s*(?:com|net|org|io|kr|me|xyz|gg|co|link|site|app|shop|info|vip|top|club|online|store|biz|ly)(?![a-z])|@[a-z0-9_]{4,}/i;
const CALL = /텔레그램|텔레그|텔방|텔레방|telegram|리딩방|오픈채팅|오픈톡|오톡방|카톡방|단톡방|디스코드|discord|고수익보장|수익보장|원금보장|(?:일당|고액|당일)알바/i;
const PHONE = /(?<![\d,]|\d\.)(?:\+?82[\s.\-]?)?0\d{1,2}[\s.\-)]*\d{3,4}[\s.\-]*\d{4}(?!\d)/;

const fold = (c) => (/[！-～]/.test(c) ? String.fromCharCode(c.charCodeAt(0) - 0xfee0) : c);
const LETTER = /[가-힣ㄱ-ㅎㅏ-ㅣa-zA-Z]/;
/** 보이지 않는 글자, 글 방향을 뒤집는 글자, 줄 바꿈을 없애고 글자 수를 맞춘다. 겹쳐 쌓는 부호는 두 개까지만 둔다 */
export function clean(text, max) {
  const t = String(text ?? '').normalize('NFC').replace(/[\p{Cc}\p{Zl}\p{Zp}]/gu, ' ').replace(/(?!\u200d)[\p{Cf}\p{Co}\p{Cs}]|[\u115f\u1160\u3164\uffa0]/gu, '').replace(/(\p{M}{2})\p{M}+/gu, '$1').replace(/\s+/g, ' ').trim();
  return [...t].slice(0, max).join('').trim();
}
/** 낱말마다 글자만 남긴 것과, 그 글자가 원문의 몇째인가. 한 글자씩 띄어 쓴 것은 한 낱말로 본다 */
function words(src) {
  const out = []; let now = { t: '', at: [] };
  const push = () => { if (now.t) { const p = out.at(-1); if (p && p.one && now.at.length === 1) { p.t += now.t; p.at.push(...now.at); } else { now.one = now.at.length === 1; out.push(now); } } now = { t: '', at: [] }; };
  src.forEach((c, i) => { if (/\s/.test(c)) push(); else { const f = fold(c).toLowerCase(); if (LETTER.test(f)) { now.t += f; now.at.push(i); } } }); push();
  return out;
}
const hits = (src) => words(src).flatMap((w) => WORDS.flatMap((r) => [...w.t.matchAll(new RegExp(r.source, 'g'))].map((m) => [w.at[m.index], w.at[m.index + m[0].length - 1]])));
export const rude = (text) => hits([...text]).length > 0;
/** 욕설을 ○ 로 가린다 */
export function mask(text) {
  const src = [...text]; for (const [a, b] of hits(src)) for (let i = a; i <= b; i++) if (!/\s/.test(src[i])) src[i] = '○';
  return src.join('');
}
export const linky = (text) => { const t = [...text].map(fold).join(''); return LINK.test(t) || CALL.test(t.replace(/[\s.,_\-*]/g, '')) || PHONE.test(t); };
/** 같은 글인지 볼 때 쓰는 꼴 */
export const sameKey = (t) => t.replace(/[\s.,!?~^ㅋㅎㅠㅜ]+/g, '').toLowerCase() || t;
/** 한 글자를 길게 이어 쓴 것은 여섯으로 줄인다 */
export const squeeze = (t) => t.replace(/(.)\1{6,}/gu, '$1$1$1$1$1$1');

export const NAME_MAX = 10, TEXT_MAX = 100;
const STAFF = /운영자|관리자|운영진|국토종주|admin|operator|system/i;
/** 쓸 수 있는 별명이면 다듬은 것, 아니면 빈 글 */
export function goodName(name) { const n = clean(name, NAME_MAX).replace(/[<>&"'`\\]/g, ''); return n.length < 1 || !/[\p{L}\p{N}]/u.test(n) || rude(n) || linky(n) || STAFF.test(n.replace(/\s/g, '')) ? '' : n; }
