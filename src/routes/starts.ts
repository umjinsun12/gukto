import { later, now } from '../sections/namhangang-distance';
import { HAN_REBASE } from '../sections/hangang-rebase';
import { rebased } from '../sections/rebase';

/** 한강의 출발 지점은 받은 노선에서 잰 거리로 적고 표로 옮긴다 */
const han = (l: { name: string; s: number }[]) => l.map((q) => ({ ...q, s: Math.round(rebased(HAN_REBASE, q.s)) }));
/** 메뉴에서 고르는 출발 지점(노선 거리 m). 첫 줄은 처음 자리다.
 *  3D 코드를 받기 전에 보여야 해서 구간 정의와 따로 둔다. 자리가 맞는지는 tests/model.test.mjs 가 본다. */
export const STARTS: Record<string, { name: string; s: number }[]> = {
  ara: [
    { name: '아라서해갑문 인증센터', s: 0 }, { name: '백석대교', s: 6720 }, { name: '검암역(시천나루)', s: 7664 }, { name: '아라폭포', s: 10416 },
    { name: '계양역', s: 13130 }, { name: '굴포천1교', s: 15044 }, { name: '김포아라대교', s: 18228 }, { name: '아라한강갑문 인증센터', s: 20484 },
  ],
  hangang: han([
    { name: '아라한강갑문 인증센터', s: 0 }, { name: '방화대교', s: 2960 }, { name: '여의도 인증센터', s: 13130 }, { name: '반포대교(잠수교)', s: 22225 }, { name: '잠실한강공원', s: 31260 },
    { name: '광나루자전거공원 인증센터', s: 36510 }, { name: '암사고개 아래', s: 39200 }, { name: '미사한강공원', s: 45045 }, { name: '팔당대교', s: 51900 },
  ]),
  // 노선을 옮기기 전 거리로 적고 now() 와 later() 로 바꾼다
  namhangang: [
    { name: '팔당대교', s: 0 }, { name: '팔당역', s: now(595) }, { name: '봉안터널', s: now(4574) }, { name: '능내역 인증센터', s: now(6330) }, { name: '팔당호 물가', s: now(8484) }, { name: '밝은광장 인증센터', s: now(10309) }, { name: '북한강철교', s: now(10664) }, { name: '양수역', s: now(11934) },
    { name: '용담터널', s: now(12701) }, { name: '신원역', s: now(16595) }, { name: '국수역', s: now(20495) }, { name: '복포리고개', s: now(21995) },
    { name: '양평군립미술관', s: later(29500) }, { name: '후미개고개', s: later(37000) }, { name: '이포보', s: later(43240) },
    // 여기부터는 지금 거리로 적는다
    { name: '여주보 인증센터', s: 56950 }, { name: '영월루', s: 63170 }, { name: '강천보 인증센터', s: 67300 },
    { name: '창남이고개', s: 78300 }, { name: '비내섬 인증센터', s: 97620 }, { name: '목계나루', s: 108500 }, { name: '중앙탑', s: 116150 }, { name: '목행교', s: 124100 }, { name: '충주탄금대 인증센터', s: 128300 },
  ],
  'neungnae-yangsu': [
    { name: '능내역 인증센터', s: 406 }, { name: '팔당호 물가', s: 2560 }, { name: '밝은광장 인증센터', s: 4385 }, { name: '북한강철교', s: 4740 }, { name: '양수리', s: 5150 }, { name: '양수역', s: 6010 },
  ],
  bukhangang: [
    { name: '밝은광장 인증센터', s: 24 }, { name: '뱃나들이교', s: 780 }, { name: '샛터삼거리 인증센터', s: 14490 }, { name: '대성리역', s: 17536 }, { name: '청평교', s: 24586 }, { name: '청평역', s: 26331 }, { name: '상천역', s: 31746 }, { name: '색현터널', s: 34170 },
    { name: '가평역', s: 39522 }, { name: '경강교 인증센터', s: 40554 }, { name: '백양리역', s: 49339 }, { name: '강촌교', s: 54289 }, { name: '의암댐', s: 59072 }, { name: '의암호 데크길', s: 69074 },
  ],
  saejae: [
    { name: '충주탄금대 인증센터', s: 0 }, { name: '하방교', s: 1400 }, { name: '싯계교', s: 14240 }, { name: '팔봉교', s: 15940 }, { name: '수안보온천 인증센터', s: 27660 }, { name: '소조령', s: 33700 }, { name: '연풍역', s: 37700 }, { name: '이화령휴게소 인증센터', s: 45300 },
    { name: '새재교', s: 51620 }, { name: '문경온천(온천교)', s: 54980 }, { name: '진남교', s: 64140 }, { name: '문경불정역 인증센터', s: 67166.5 }, { name: '견탄교', s: 70696.5 }, { name: '영강 둑길', s: 78935.5 }, { name: '영강 하류', s: 88872.5 }, { name: '상주상풍교 인증센터', s: 97700 },
  ],
  'nakdong-hagudduk': [
    { name: '하단동 강변대로', s: 0 }, { name: '나루쉼터', s: 2090 }, { name: '낙동강하굿둑', s: 2190 }, { name: '을숙도 광장', s: 2905 },
  ],
};
