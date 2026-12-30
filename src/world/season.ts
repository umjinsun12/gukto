/** 잎과 풀 그림을 여름색으로 바꾸는 식. 그림 파일은 가을 한 벌뿐이라 밝기만 남기고 색을 새로 입힌다.
 *  여름인 까닭: 참고 자료 21곳 가운데 20곳이 7월과 9월이다 */
export const LEAF_SUMMER_GLSL = /* glsl */ `
  vec3 leafSummer(vec3 c, vec2 uv) {
    float col = floor(uv.x * 4.0), row = floor((1.0 - uv.y) * 4.0);
    if (row > 1.5 && row < 2.5 && col < 2.5) return c * vec3(0.8, 1.08, 0.7); // 소나무·잣나무는 그대로
    float l = mix(0.058, dot(c, vec3(0.3, 0.6, 0.1)) * (row > 2.5 ? 1.7 : 1.0), 0.6), warm = fract(col * 0.37 + row * 0.61);
    return l * mix(vec3(0.7, 1.08, 0.24), vec3(0.98, 1.26, 0.2), warm);
  }`;
export const GRASS_SUMMER_GLSL = /* glsl */ `
  vec3 grassSummer(vec3 c, float kind) {
    float l = mix(0.1, dot(c, vec3(0.3, 0.6, 0.1)), 0.66), straw = kind > 3.5 ? 0.3 : 0.1;
    return mix(l * vec3(0.86, 1.14, 0.27), c, straw);
  }`;
