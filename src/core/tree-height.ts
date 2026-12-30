import type { WaysideDef } from '../sections/types';

type Row = Extract<WaysideDef, { kind: 'trees' }>;
/** 나무 모형의 원래 높이(m). size 는 배율이라, m 로 정한 키는 이 값으로 나눠 적는다.
 *  sapling 은 줄기 끝까지 약 6.6m, seapine·slim·spire·cherry-tree·young-zelkova·broad-tree·spread-tree·poplar·weeping·sapling-cherry·birch·river-*·cherry-row·plane·tall-willow·spread-pine·layer-pine 은 size 가 곧 높이다(world/slim-trees.ts) */
export const MODEL_HEIGHT: Record<Row['species'], number> = { zelkova: 11.3, cherry: 7.9, green: 11, redpine: 13.2, nutpineA: 14.4, willow: 9.3, sapling: 6.6, seapine: 1, slim: 1, spire: 1, 'cherry-tree': 1, 'young-zelkova': 1, 'broad-tree': 1, 'spread-tree': 1, poplar: 1, weeping: 1, 'sapling-cherry': 1, birch: 1, 'river-tree': 1, 'river-wide': 1, 'river-tall': 1, 'cherry-row': 1, plane: 1, 'tall-willow': 1, 'spread-pine': 1, 'layer-pine': 1 };
/** models.ts 가 그리는 나무(모든 노선). 예전 숲 코드(forest.ts)는 건너뛴다 */
export const KIT_TREES: ReadonlySet<string> = new Set(['cherry-tree', 'young-zelkova', 'broad-tree', 'spread-tree', 'poplar', 'weeping', 'sapling-cherry', 'birch', 'river-tree', 'river-wide', 'river-tall', 'cherry-row', 'plane', 'tall-willow', 'spread-pine', 'layer-pine']);
/** 심을 때 나무마다 키를 다르게 하는 폭. forest.ts 와 slim-trees.ts 의 값 */
export const HEIGHT_JITTER = 1.16;
/** 길가 나무 한 줄에서 가장 큰 나무의 키(m) */
export const tallest = (w: Row) => w.size * MODEL_HEIGHT[w.species] * (w.species === 'sapling' ? 1 : HEIGHT_JITTER);
