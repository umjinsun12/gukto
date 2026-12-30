import type { HouseSite } from './house-sites';
import { BUKHANGANG_Y10 } from './bukhangang-y10-at';
import { BUKHANGANG_Y00 } from './bukhangang-y00-at';
import { BUKHANGANG_Y05 } from './bukhangang-y05-at';
import { BUKHANGANG_Y15 } from './bukhangang-y15-at';
import { BUKHANGANG_Y20 } from './bukhangang-y20-at';
import { BUKHANGANG_Y25 } from './bukhangang-y25-at';
import { BUKHANGANG_Y28 } from './bukhangang-y28-at';
import { BUKHANGANG_Y35 } from './bukhangang-y35-at';
import { BUKHANGANG_Y40 } from './bukhangang-y40-at';
import { BUKHANGANG_Y45 } from './bukhangang-y45-at';
import { BUKHANGANG_Y48 } from './bukhangang-y48-at';
import { BUKHANGANG_Y55 } from './bukhangang-y55-at';
import { BUKHANGANG_Y60 } from './bukhangang-y60-at';
import { BUKHANGANG_Y65 } from './bukhangang-y65-at';
import { BUKHANGANG_Y68 } from './bukhangang-y68-at';
/** 북한강 길가 건물 자리. 표 scripts/assets/bukhangang-*.txt 가 모형이다. 원점은 세계 좌표, 바닥꼴은 [동, 북, 방위, 폭, 길이](m)로 참고 자료에서 쟀다 */
export const BUKHANGANG_YARDS: HouseSite[] = [
  // 53.03km 강촌교 앞 오른쪽의 비어 있는 흰 건물과 아치 기둥, 돌 축대, 바위(2025년 4월 참고 자료). x 는 북서쪽, d 는 뒤
  { model: 'arch185', kit: 'bukhangang-yards', at: [28450, -30891, 220.3], plots: [[-31, 41, 0.5, 9, 0]], feet: [[8.6, -13.8, 40, 32, 10], [-18.6, 10.5, 40, 42, 8]], far: [420, 260] },
  // 39.57km 오른쪽 가평역과 승강장 지붕, 서쪽 흰 건물, 광장의 안내소와 고리 조형물(2026-12 2026년 8월 참고 자료). x 는 북동, d 는 선로 쪽이고 높이는 어림이다
  { model: 'station396', kit: 'bukhangang-station', at: [17745.3, -30646.1, 322.5], ground: true, plots: [[-24, 46, -0.5, 25, 8.2]], over: [[17758.8, -30660], [17749.7, -30654], [17721.6, -30689.9], [17705.4, -30617.5], [17751.3, -30607.3], [17781.2, -30674.2]], far: [420, 280] }, { model: 'platform396', kit: 'bukhangang-station', at: [17745.3, -30646.1, 322.5], ground: true, far: [420, 280] },
  { model: 'white396', kit: 'bukhangang-station', at: [17694.6, -30602.8, 321.5], ground: true, far: [260, 170] }, { model: 'hut396', kit: 'bukhangang-station', at: [17745.4, -30612.7, 66.6], ground: true, far: [140, 90] }, { model: 'ring396', kit: 'bukhangang-station', at: [17743.6, -30630.9, 60], ground: true, far: [140, 90] }, { model: 'arbor396', kit: 'bukhangang-station', at: [17779.4, -30676.6, 322], ground: true, far: [140, 90] },
  // 16.0, 17.0, 44.5, 50.5, 64.0km 길가 건물(2025~2026년 참고 자료). 바닥꼴은 2026-12 참고 자료, 높이는 어림. x 는 앞에서 볼 때 오른쪽, d 는 뒤. 모형은 buildings_bukhangang_stays.py
  { model: 'pension170', kit: 'bukhangang-stays', at: [6125.8, -15693, 274.6], plots: [[-2, 24, -7.5, 13, 2.7]], feet: [[-0.6, 10.8, 274.6, 21.5, 16.5]], far: [260, 170] },
  { model: 'pension171', kit: 'bukhangang-stays', at: [6129.1, -15723.6, 295.8], plots: [[-8, 22, -3, 12, 2.7]], feet: [[-0.9, 7.8, 295.8, 26.4, 9.6]], far: [260, 170] },
  { model: 'brick160', kit: 'bukhangang-stays', at: [5706, -15234, 90], feet: [[10.0, -5.0, 90, 10, 20]], far: [260, 170] },
  { model: 'shed160', kit: 'bukhangang-stays', at: [5712, -15210, 90], feet: [[4.8, -11.5, 90, 23, 9.6]], far: [260, 170] },
  { model: 'flats160', kit: 'bukhangang-stays', at: [5723, -15203, 90], feet: [[7.2, -10.0, 90, 20, 14.4]], far: [260, 170] },
  { model: 'flats160', kit: 'bukhangang-stays', at: [5729, -15182, 90], feet: [[7.2, -10.0, 90, 20, 14.4]], far: [260, 170] },
  { model: 'flats161', kit: 'bukhangang-stays', at: [5716, -15160, 90], feet: [[10.7, -6.4, 90, 12.8, 21.4]], far: [260, 170] },
  { model: 'orange160', kit: 'bukhangang-stays', at: [5712, -15271, 90], feet: [[9.0, -5.0, 90, 10, 18]], far: [260, 170] },
  { model: 'red160', kit: 'bukhangang-stays', at: [5727, -15226, 90], feet: [[4.5, -4.5, 90, 9, 9]], far: [260, 170] },
  { model: 'box160', kit: 'bukhangang-stays', at: [5778, -15230, 90], feet: [[5.0, -9.5, 90, 19, 10]], far: [260, 170] },
  { model: 'dark445', kit: 'bukhangang-stays', at: [20228.6, -33892.1, 157.7], plots: [[-3, 25, -2.5, 13, 3.8]], feet: [[-8.4, -9.1, 157.7, 22.4, 10.5]], far: [260, 170] },
  { model: 'white445', kit: 'bukhangang-stays', at: [20256.4, -33892.1, 160], plots: [[-3, 23.5, -3, 14, 3.8]], feet: [[-7.8, -9.2, 160, 21, 12]], far: [260, 170] },
  { model: 'low445', kit: 'bukhangang-stays', at: [20272.9, -33912.9, 155], plots: [[-2, 18, -3, 13, 3.8]], feet: [[-4.8, -8.8, 155, 16.1, 11.9]], far: [260, 170] },
  { model: 'low446', kit: 'bukhangang-stays', at: [20286.4, -33917.1, 164], plots: [[-2, 13, -3, 10, 3.8]], feet: [[-4.5, -5.5, 164, 11.6, 8.1]], far: [260, 170] },
  { model: 'black505', kit: 'bukhangang-stays', at: [25843.5, -32293, 183], plots: [[-1, 25, -6, 14, 0.9]], feet: [[-12.6, -5.8, 183, 24.5, 13]], far: [260, 170] },
  { model: 'stone505', kit: 'bukhangang-stays', at: [25819, -32302.5, 180], plots: [[-1, 14, -3.5, 22.5, 0.9]], feet: [[-4.2, -5.8, 180, 8.5, 11.5], [-11.4, -1.3, 180, 3.5, 10.6], [-6.5, -16.5, 180, 13, 10.0]], far: [260, 170] },
  { model: 'grey505', kit: 'bukhangang-stays', at: [25859, -32295, 180], plots: [[-1, 12, -3, 14.5, 0.9]], feet: [[-5.6, -6.3, 180, 11.2, 14.5]], far: [260, 170] },
  { model: 'deck505', kit: 'bukhangang-stays', at: [25853.5, -32304.5, 180], plots: [[-0.5, 22, -0.5, 8, 0.9]], feet: [[-10.8, -2.8, 180, 21.5, 5.6]], far: [260, 170] },
  { model: 'grey640', kit: 'bukhangang-stays', at: [32468, -37545, 110], plots: [[-1, 20, -2, 10, -0.1]], feet: [[0.7, -10.4, 110, 19, 8.5]], far: [260, 170] },
  // 42.46~42.56km 왼쪽 강 위의 물놀이 부두(2025년 4월 참고 자료). x 는 동, d 는 북, y 는 물 높이
  { model: 'dock425', kit: 'bukhangang-stays', at: [19100, -32330, 0], feet: [[0, -35.5, 0, 12, 49]], far: [300, 200] },
  // 40.95km 왼쪽 길가의 야구 연습장 차양과 초록 마당(2026년 8월 참고 자료, 바닥꼴은 참고 자료)
  { model: 'hall410', kit: 'bukhangang-stays', s: 40956, at: [18351, -31604, 156], plots: [[-20, 19, -1.3, 27, -0.12]], feet: [[0.9, -16, 156, 12.5, 20], [-7, -6.4, 156, 18, 6]], far: [260, 170] },
  // 13.50km 왼쪽 노란 가게와 주황 기와 이층집, 13.45km 오른쪽 흰 건물과 검은 건물(2025년 11월 참고 자료). 바닥꼴은 2026-12 참고 자료, 높이는 어림. x 는 앞에서 볼 때 오른쪽, d 는 뒤. 모형은 buildings_bukhangang_shops.py
  { model: 'yellow135', kit: 'bukhangang-shops', at: [5274.2, -12922.9, 306.9], plots: [[-1, 13, -7.5, 16.5, 0.1]], feet: [[-2.7, 9.3, 126.9, 11.5, 15.5]], far: [260, 170] },
  { model: 'tile135', kit: 'bukhangang-shops', at: [5282.8, -12938.5, 303], plots: [[-1, 15, -5, 16.5, 0.2]], feet: [[-2.9, 10.0, 123, 13.7, 15.8]], far: [260, 170] },
  { model: 'white134', kit: 'bukhangang-shops', at: [5269.7, -12878.9, 130.8], plots: [[-1, 24, -3, 11, 0]], feet: [[-3.7, -12.0, 130.8, 23, 10.2]], far: [260, 170] },
  { model: 'dark134', kit: 'bukhangang-shops', at: [5287.9, -12878.1, 127], plots: [[-1, 13.4, -1, 11, 0]], feet: [[0.3, -8.0, 127, 12.4, 10]], far: [260, 170] },
  // 25.48~25.51km 왼쪽 이층 가게, 검은 철골 이층, 흰 베란다 이층(2024년 1월 참고 자료). 바닥꼴은 2026-12 참고 자료, 높이는 어림. x 는 앞에서 볼 때 오른쪽, d 는 뒤. 모형은 buildings_bukhangang_shops.py
  { model: 'store255', kit: 'bukhangang-shops', at: [9939.8, -21554.9, 20], plots: [[-1.5, 14.6, -0.6, 13.6, -0.05]], feet: [[8.4, 4.0, 20, 15.4, 13.2]], far: [260, 170] },
  { model: 'black255', kit: 'bukhangang-shops', at: [9954.6, -21549.6, 22.7], plots: [[-0.4, 15.6, -0.6, 17.2, -0.05]], feet: [[10.3, 4.8, 22.7, 15.2, 16.8]], far: [260, 170] },
  { model: 'white255', kit: 'bukhangang-shops', at: [9969.6, -21543, 19.6], plots: [[-0.4, 15.6, -0.4, 15, -0.05]], feet: [[7.6, 5.0, 19.6, 11, 14.6]], far: [260, 170] },
  // 60.50km 왼쪽 회색 이층 건물, 넓은 처마의 건물, 블록 축대(2025년 4월 참고 자료). 바닥꼴은 2026-12 참고 자료, 높이는 어림. x 는 앞에서 볼 때 오른쪽, d 는 뒤. 모형은 buildings_bukhangang_shops.py
  { model: 'rabbit605', kit: 'bukhangang-shops', at: [31885.5, -34318.2, 301.8], plots: [[-1, 12.2, -1, 26, 2.9]], feet: [[-7.7, 11.3, 121.8, 11.2, 25]], far: [260, 170] },
  { model: 'cafe605', kit: 'bukhangang-shops', at: [31891.6, -34350.5, 255.6], plots: [[-4, 24.5, -3, 22, 2.6]], feet: [[-6.9, 10.1, 75.6, 23, 8.4]], far: [260, 170] },
  { model: 'house605', kit: 'bukhangang-shops', at: [31860, -34339.6, 297.8], plots: [[-2, 16.6, -2, 11.4, 5.4]], feet: [[-0.8, 8.6, 117.8, 14.6, 9.4]], far: [260, 170] },
  { model: 'terrace605', kit: 'bukhangang-shops', at: [31897.6, -34337, 266], plots: [[0.4, 10, 0.4, 7.6, 4.5]], feet: [[-4.2, 5, 86, 10.4, 7.6]], far: [200, 130] },
  { model: 'shed605', kit: 'bukhangang-shops', at: [31902.8, -34331.8, 206], feet: [[-5.5, -0.6, 116, 10.5, 3.8]], far: [160, 100] },
  { model: 'wall605', kit: 'bukhangang-shops', at: [31906.5, -34313.5, 266], plots: [[0, 15.8, 0.4, 24, 2.8], [15.8, 23.2, 6, 24, 2.8]], feet: [[-0.9, 7.7, 86, 15.5, 0.8]], far: [160, 100] },
  ...BUKHANGANG_Y00, ...BUKHANGANG_Y05, ...BUKHANGANG_Y10, ...BUKHANGANG_Y15, ...BUKHANGANG_Y20, ...BUKHANGANG_Y25, ...BUKHANGANG_Y28, ...BUKHANGANG_Y35, ...BUKHANGANG_Y40, ...BUKHANGANG_Y45, ...BUKHANGANG_Y48, ...BUKHANGANG_Y55, ...BUKHANGANG_Y60, ...BUKHANGANG_Y65, ...BUKHANGANG_Y68,
];
