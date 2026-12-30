# 출처와 이용 조건

`LICENSE`(MIT)는 이 저장소에서 직접 쓴 코드에 적용한다. 아래 자료는 저마다의 조건을 따르며 MIT 로 바뀌지 않는다. 이 목록은 출처 표시가 필요하거나 파일로 들어 있는 자료를 적은 것이고, 만들 때 참고한 자료를 모두 적은 목록은 아니다.

길가 시설과 건물의 배치와 모양은 공개 지도와 여러 참고 자료를 눈으로 보고 새로 만든 것이다. 참고 자료의 이용 조건을 모두 확인하지는 못했으므로, 다시 쓰기 전에 직접 확인해야 한다.

## 지도와 지형

| 자료 | 쓴 곳 | 조건과 표시 |
|---|---|---|
| [OpenStreetMap](https://www.openstreetmap.org/copyright) | 노선, 도로, 철도, 강, 숲, 건물 윤곽. `public/data/` 의 가공 자료, `scripts/routes/*-line*.json`, `public/models/hangang-blocks.json`, `src/core/hangang-blocks-at.ts` | © OpenStreetMap contributors, [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). 가공 자료도 ODbL 1.0 을 따른다 |
| [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) (Mapzen) | 땅의 높이 | United States 3DEP (formerly NED) and global GMTED2010 and SRTM terrain data courtesy of the U.S. Geological Survey. Global ETOPO1 terrain data U.S. National Oceanic and Atmospheric Administration. |
| [Copernicus DEM GLO-30](https://registry.opendata.aws/copernicus-dem/) | 한강, 남한강 일부, 북한강, 새재의 땅과 길 높이. 나무와 건물 높이를 덜어 내고 다듬었다 | produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved |
| Copernicus Sentinel-2 L2A | 땅의 색(`ground.webp`)과 숲 범위. 밝기를 조절했다 | Contains modified Copernicus Sentinel data 2025, 2026 |
| [ESA WorldCover 10m 2021 v200](https://esa-worldcover.org/) | 산비탈의 숲 범위(`src/sections/*-woods.json`). 숲이 빠진 곳만 골라 15m 칸으로 줄였다 | © ESA WorldCover project, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium |
| [Canopy Height Maps v2](https://registry.opendata.aws/dataforgood-fb-forestsv2/) | 나무 높이(`canopy.png`). 노선 둘레만 잘라 5m 칸으로 줄였다 | © Meta, World Resources Institute, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [Natural Earth](https://www.naturalearthdata.com) 1:10m Admin 0 Countries | 시작 화면의 한반도 윤곽(`src/ui/korea-outline.ts`). 점의 수를 줄였다 | 공공 영역 |
| [행정안전부 자전거길 DB](https://www.data.go.kr/data/3038533/fileData.do), [한국수자원공사 자전거종주인증센터](https://www.data.go.kr/data/15006196/fileData.do) | 종주 계획의 노선 확인과 인증센터(`public/data/gukto/route.json`) | 공공데이터포털, 이용허락범위 제한 없음 |

`hangang-blocks.json` 을 만들 때 Overpass 로 받은 영역(위도·경도): 37.514~37.535·126.915~126.945, 37.500~37.522·126.985~127.012, 37.515~37.537·127.008~127.065, 37.511~37.528·127.075~127.116, 37.527~37.558·127.108~127.133.

## 사진

`public/photos/` 의 7장은 위키미디어 공용의 사진이다. 가로 1280px 판을 WebP 로 바꾼 것 말고는 고치지 않았다. 같은 내용이 `src/sections/photos.ts` 와 화면의 자료 출처에 있다.

| 파일 | 저작자, 날짜 | 조건 | 원본 |
|---|---|---|---|
| `neungnae-2005.webp` | Integral, 2005-12-17 | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) | [원본](https://commons.wikimedia.org/wiki/File:Neungnae_Station.jpg) |
| `bridges-2016.webp` | Mathew Schwartz, 2016-12-18 | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) | [원본](https://commons.wikimedia.org/wiki/File:Old_And_New_Bridges_(188817797).jpeg) |
| `sujongsa-2026.webp` | Sadopaul, 2026-05-30 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | [원본](https://commons.wikimedia.org/wiki/File:Sujongsa_in_2026_(3).jpg) |
| `ungilsan-2009.webp` | Integral, 2009-01-10 | [CC BY-SA 2.0 KR](https://creativecommons.org/licenses/by-sa/2.0/kr/) | [원본](https://commons.wikimedia.org/wiki/File:Ungilsan_Station_in_Jungang_Line.jpg) |
| `dumulmeori-2022.webp` | S h y numis, 2022-10-19 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | [원본](https://commons.wikimedia.org/wiki/File:20221019_%EC%96%91%EC%88%98%EB%A6%AC_%EB%91%90%EB%AC%BC%EB%A8%B8%EB%A6%AC(Dumulmeori,_Yangsu-ri)_04.jpg) |
| `dumulmeori-frame-2019.webp` | Foxy1219, 2019-11-11 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | [원본](https://commons.wikimedia.org/wiki/File:Yangpyeong_Dumulmeori_2019-11-11.jpg) |
| `yangsu-2009.webp` | Integral, 2009-01-10 | [CC BY-SA 2.0 KR](https://creativecommons.org/licenses/by-sa/2.0/kr/) | [원본](https://commons.wikimedia.org/wiki/File:Yangsu_Station_in_Jungang_Line.jpg) |

능내역과 북한강철교의 모형을 만들 때 [경기도 기사(2026-10, 최병용 기자)](https://gnews.gg.go.kr/news/news_detail.do?number=202610062225346015C094&s_code=C094)와 [한국관광공사 이범수 사진(2022)](https://english1.visitkorea.or.kr/enu/nphotogallery/photo.kto?func_name=photo_view&newphotoDTO.photo_code=3211041202206020k&newphotoDTO.searchWord=&newphotoDTO.sub_menu=new)도 참고했다(둘 다 공공누리 1유형). 사진은 싣지 않았다.

## 인증센터 도장

`public/stamps/` 의 PNG 74장은 행정안전부 자전거행복나눔 [인증수첩 안내](https://www.bike.go.kr/content.do?key=2006176999884)의 그림이다. 흰 바탕만 투명하게 바꿨다. 원본 페이지에는 공공누리 표시가 없고 "COPYRIGHT @ 행정안전부" 라고 적혀 있다. **MIT 로 허락하는 자료가 아니며**, 다시 쓰려면 권리자의 조건을 직접 확인해야 한다. 장마다의 원본 주소와 받은 날짜는 `public/stamps/stamps.json` 에 있다. SVG 11장은 이 프로젝트에서 만든 것으로 실제 도장이 아니다.

## 재질, 모형, 글꼴

| 자료 | 쓴 곳 | 조건 |
|---|---|---|
| [Poly Haven](https://polyhaven.com/license): asphalt_04, withered_grass, forest_leaves_04, ganges_river_pebbles, grass_path_3, sparse_grass, bark_brown_02, pine_bark, rock_face_03, concrete_floor_worn_001, rough_wood, gravel_concrete_03, brushed_concrete, japanese_zelkova_bark, pine_sapling_medium, fir_tree_01, grass_medium_01, grass_medium_02, shrub_02, autumn_field_puresky | 길, 땅, 나무, 바위, 담, 하늘(`public/tex/`) | CC0 |
| [ambientCG](https://docs.ambientcg.com/license/): LeafSet030, LeafSet009, Foliage002 | 활엽수 잎, 억새 이삭 | CC0 |
| [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox): Sports_Male_01, Sports_Male_04 | 사람 몸과 신발(`public/models/rider.glb`, `peer.bin`). 옷 그림과 헬멧은 새로 만들었다 | MIT, © 2020 Microsoft. 전문은 `public/licenses/rocketbox-MIT.txt` |
| 나눔고딕 Bold, Noto Serif KR ([google/fonts](https://github.com/google/fonts)) | 이화령 표지석과 부스의 글자 윤곽. 글꼴 파일은 없다 | SIL OFL 1.1 |
| IBM Plex Sans KR (`@fontsource/ibm-plex-sans-kr`) | 화면 글꼴. npm 으로 받는다 | SIL OFL 1.1, © IBM Corp. |

## npm 꾸러미

앱에 함께 묶이는 것은 three(MIT)와 IBM Plex Sans KR(OFL 1.1)이고, 같이 달리기 서버는 ws(MIT)를 쓴다. 개발할 때만 쓰는 것은 vite(MIT), typescript(Apache-2.0), playwright-core(Apache-2.0), @types/three(MIT)와 그 의존성이다.
