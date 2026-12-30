import type { PhotoDef } from './types';

const W = 'https://commons.wikimedia.org/wiki/File:';
const by = (v: string) => ({ license: `CC ${v}`, licenseUrl: `https://creativecommons.org/licenses/${v.toLowerCase().replace('by-sa ', 'by-sa/').replace('by ', 'by/').replace(' kr', '/kr')}/` });

/** 위키미디어 공용에서 가져온 현장 사진. 가로 1280px 판을 WebP로 바꾼 것 말고는 고치지 않았다. */
export const PHOTOS = {
  neungnae2005: {
    file: 'neungnae-2005.webp', w: 1280, h: 958, title: '능내역 옛 역사', author: 'Integral', date: '2005-12-17', ...by('BY-SA 3.0'), page: `${W}Neungnae_Station.jpg`,
    note: '폐역이 되기 전 마을 쪽에서 찍은 사진입니다. 그 뒤 고친 곳이 있어 지금 모습과 다를 수 있습니다.',
  },
  bridges2016: {
    file: 'bridges-2016.webp', w: 1280, h: 640, title: '북한강철교(오른쪽)와 지금의 중앙선 철교', author: 'Mathew Schwartz', date: '2016-12-18', ...by('BY 3.0'), page: `${W}Old_And_New_Bridges_(188817797).jpeg`,
    note: '밝은광장 쪽 물가에서 양수리 방향으로 찍은 흑백 사진입니다. 오른쪽 다리가 자전거길입니다.',
  },
  sujongsa2026: {
    file: 'sujongsa-2026.webp', w: 1280, h: 853, title: '운길산 수종사에서 내려다본 양수리', author: 'Sadopaul', date: '2026-05-30', ...by('BY-SA 4.0'), page: `${W}Sujongsa_in_2026_(3).jpg`,
    note: '자전거길에서 보이는 모습이 아니라 산 위에서 내려다본 모습입니다.',
  },
  ungilsan2009: {
    file: 'ungilsan-2009.webp', w: 1280, h: 958, title: '밝은광장에서 가까운 운길산역', author: 'Integral', date: '2009-01-10', ...by('BY-SA 2.0 KR'), page: `${W}Ungilsan_Station_in_Jungang_Line.jpg`,
    note: '이용 조건이 분명한 밝은광장 사진은 찾지 못해 가까운 역 사진을 싣습니다.',
  },
  dumulmeori2022: {
    file: 'dumulmeori-2022.webp', w: 1280, h: 853, title: '두물머리 느티나무와 황포돛배', author: 'S h y numis', date: '2022-10-19', ...by('BY-SA 4.0'),
    page: `${W}20221019_%EC%96%91%EC%88%98%EB%A6%AC_%EB%91%90%EB%AC%BC%EB%A8%B8%EB%A6%AC(Dumulmeori,_Yangsu-ri)_04.jpg`, note: '자전거길에서 남쪽으로 벗어난 곳입니다.',
  },
  frame2019: {
    file: 'dumulmeori-frame-2019.webp', w: 1280, h: 960, title: '두물머리에서 본 팔당호', author: 'Foxy1219', date: '2019-11-11', ...by('BY-SA 4.0'), page: `${W}Yangpyeong_Dumulmeori_2019-11-11.jpg`,
    note: '자전거길에서 남쪽으로 벗어난 곳입니다.',
  },
  yangsu2009: {
    file: 'yangsu-2009.webp', w: 1280, h: 958, title: '양수역 정면', author: 'Integral', date: '2009-01-10', ...by('BY-SA 2.0 KR'), page: `${W}Yangsu_Station_in_Jungang_Line.jpg`,
    note: '개통 직후 사진입니다. 역 앞 공사장은 지금과 다릅니다.',
  },
} satisfies Record<string, PhotoDef>;
