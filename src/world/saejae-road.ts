/** 새재 자전거길의 노면. 찻길을 함께 쓰는 곳이 많아 차도와 갓길을 한 단면에 그린다. 색과 줄은 참고 자료를 보고 어림했다.
 *  줄의 자리는 PathDef.lane·laneR 이고, 그 바깥에서 포장 끝까지가 갓길이다.
 *  - blue 차도 끝 흰 줄 바로 밖에 파란 줄(145번), bluered 파란 줄과 양쪽 붉은 갓길(154번)
 *  - redR·redL·redB 오른쪽·왼쪽·양쪽 갓길이 붉고 흰 줄이 두 줄(163·158·161번). redP 는 차도까지 옅은 붉은빛인 redB(224번)
 *  - oneblue 가운데 줄 없이 laneR 자리에 파란 줄 하나(138번)
 *  - way1 가운데 줄 없는 한 줄 길, 양쪽 흰 실선(197번)
 *  - four 4차로: 가운데 노란 두 줄, 차로 사이 흰 점선(181번), duo 한 방향 두 차로: 가운데 흰 점선. 폭이 7.8m 를 넘으면 세 차로라 점선이 둘이다. 노선이 한쪽으로 치우치면 줄은 차도의 가운데를 따른다
 *  - blueR 파란 줄이 오른쪽 포장 끝에만 가늘게(33번), redW 오른쪽 갓길 바깥에 흰 줄이 하나 더 있고 줄 사이가 검은 redR(162~170번). PathDef.pale 이면 누렇게 바래고 이은 금이 보인다(161·162번)
 *  - darkR 오른쪽 갓길이 붉지 않고 짙은 새 아스팔트인 redR(171·173·174번)
 *  - cement 줄 없는 밝은 콘크리트(16번), clay 줄 없는 붉은 갈색(292번), ochre 황갈색에 노란 점선과 흰 실선(307번), redpath 줄 없는 붉은 길(83번), umber 줄 없는 붉은 갈색 기운의 낡은 포장(338번), peach 줄 없는 옅은 분홍빛 콘크리트(79.2~80.2km) *  - greenR 자주빛 자전거길 오른쪽에 초록 보행로(1번, 탄금대 광장 모형과 같은 색), greenN 2026년에 새로 칠한 밝은 것(2번), parkR 왼쪽 흰 줄 두 줄과 오른쪽 주차 칸(3번), verge 가운데 줄 없이 흰 가장자리 줄과 흙빛 바깥쪽(8~15번)
 *  - avenue 노란 두 줄이 오른쪽으로 치우치고 왼쪽에 흰 점선(23번), twin 왼쪽 흰 두 줄과 가운데 흰 점선이 있는 자전거길(26번)
 *  번호는 한강(20~1043)과 남한강·북한강(1100~)과 겹치지 않게 1200 부터 쓰고, 셰이더 안에서는 1180 을 뺀 값으로 견준다 */
export const SAE_LOOK = { blue: 1200, bluered: 1201, redR: 1202, redL: 1203, redB: 1204, oneblue: 1205, way1: 1206, four: 1207, duo: 1208, cement: 1209, clay: 1210, ochre: 1211, redpath: 1212, blueR: 1213, redW: 1214, greenR: 1215, parkR: 1216, verge: 1217, avenue: 1218, twin: 1219, darkR: 1220, redP: 1221, umber: 1222, peach: 1223, greenN: 1224 } as const;
export type SaeTone = keyof typeof SAE_LOOK;
export const SAE_ROAD = /* glsl */ `
      if (look >= 1200) { int sae_ = look - 1180;
        vec3 b20 = mix(a, a2, 0.35) * (0.8 + 0.34 * nz.r + 0.14 * (seam.r - 0.5)); float g20 = 0.62 + 1.1 * a.g + 0.22 * nz.r;
        float L20 = 1.5 + vWr.x, R20 = 1.5 + vWr.z, crack = 0.3 * smoothstep(0.012, 0.0, cr) * smoothstep(0.5, 0.62, nz.r) * (1.0 - smoothstep(14.0, 40.0, away));
        col = b20 * vec3(0.83, 0.89, 0.98) * 0.88;
        if (sae_ == 29) col = vec3(0.30, 0.255, 0.195) * (0.62 + 0.9 * dot(b20, vec3(0.7)) + 0.16 * (nz.g - 0.5));
        if (sae_ == 30 || sae_ == 31) col = (sae_ == 30 ? vec3(0.40, 0.205, 0.125) : vec3(0.236, 0.148, 0.085)) * (0.66 + 0.85 * dot(b20, vec3(0.7)) + 0.18 * (nz.g - 0.5));
        if (sae_ == 42) col = vec3(0.205, 0.158, 0.125) * (0.6 + 0.95 * dot(b20, vec3(0.7)) + 0.26 * (nz.g - 0.5));
        if (sae_ == 43) col = vec3(0.345, 0.232, 0.158) * (0.62 + 0.9 * dot(b20, vec3(0.7)) + 0.18 * (nz.g - 0.5));
        if (sae_ == 41) col = vec3(0.300, 0.272, 0.232) * (0.62 + 0.9 * dot(b20, vec3(0.7)) + 0.18 * (nz.g - 0.5));
        if (sae_ == 32) col = vec3(0.33, 0.105, 0.085) * g20;
        col *= mix(vec3(1.0), vec3(1.03, 1.0, 0.95), vTn.z);
        bool wide20 = sae_ <= 24 || sae_ == 33 || sae_ == 34 || sae_ == 36 || sae_ == 40 || sae_ == 41, red20 = sae_ == 21 || sae_ == 24 || sae_ == 41 || ((sae_ == 22 || sae_ == 34) && p.x > 0.0) || (sae_ == 34 && vTn.w > 0.5) || (sae_ == 23 && p.x < 0.0);
        float out20 = p.x < 0.0 ? -p.x - L20 : p.x - R20;
        if (sae_ == 41) col = mix(col, vec3(0.34, 0.165, 0.13) * g20, smoothstep(0.24, 0.30, out20) * smoothstep(0.95, 0.85, out20) * (0.35 + 0.4 * smoothstep(0.15, 0.4, nf.g))); // 64.33km: 바랜 붉은 띠
        else if (red20) col = mix(col, vec3(0.30, 0.075, 0.05) * g20, smoothstep(sae_ == 34 ? 0.36 : sae_ == 22 && vTn.w > 0.5 ? 0.04 : 0.24, sae_ == 34 ? 0.40 : sae_ == 22 && vTn.w > 0.5 ? 0.08 : 0.28, out20) * (0.72 + 0.28 * smoothstep(0.15, 0.4, nf.g)));
        if (sae_ == 40 && p.x > 0.0) col *= 1.0 - 0.5 * smoothstep(-0.95, -0.85, out20);
        col *= 1.0 - (sae_ == 29 ? 0.28 * band(mod(p.y, 6.0) - 3.0, 0.012) : 0.4 * joint); col *= 1.0 - crack * (sae_ == 31 ? 0.3 : sae_ == 34 ? 0.6 : 1.0);
        vec3 y20 = vec3(0.62, 0.40, 0.055) * (0.75 + 0.8 * a.r), w20 = vec3(0.6, 0.59, 0.55) * (0.7 + a.g), s20 = vec3(0.055, 0.27, 0.56) * (0.7 + a.g);
        if (wide20) { col = mix(col, y20, band(p.x, 0.06) * worn * mix(0.9, 0.5 * smoothstep(0.25, 0.6, nz.g * 0.6 + nf.r * 0.4), vTn.y)); col = mix(col, w20, band(out20, 0.06) * worn * 0.88); }
        if ((sae_ == 20 || sae_ == 21) && (p.x > 0.0 || vTn.w < 0.5) /* redL 을 켠 blue 는 오른쪽만 파랗다 */) col = mix(col, s20, band(out20 - 0.15, 0.085) * (0.45 + 0.55 * worn));
        if (sae_ == 33 && p.x > 0.0) col = mix(col, vec3(0.20, 0.46, 0.62) * (0.7 + a.g), band(out20 - 1.42, 0.055) * (0.45 + 0.55 * worn));
        // 157·172번: redL 을 켠 redR 은 붉은 길 안쪽과 바깥쪽에 흰 줄이 하나씩이고 바깥은 아스팔트다
        if (sae_ == 22 && p.x > 0.0 && vTn.w > 0.5) { col = mix(col, b20 * vec3(0.73, 0.78, 0.86), smoothstep(1.44, 1.48, out20)); col = mix(col, w20, band(out20 - 1.42, 0.05) * worn * 0.88); }
        else if (sae_ >= 22 && sae_ <= 24 || sae_ == 40 || sae_ == 41) col = mix(col, w20, band(out20 - 0.24, 0.05) * worn * 0.88);
        // 162번: 오른쪽은 흰 줄 둘 사이의 검은 틈, 붉은 길, 바깥 흰 줄. 왼쪽은 붙은 두 줄과 길 끝의 한 줄. 포장을 이은 금 세 줄과 덧댄 짙은 아스팔트
        if (sae_ == 34) {
          float wob = (nz.r - 0.5) * 0.14, fade34 = 1.0 - smoothstep(18.0, 60.0, away), cut34 = max(max(band(p.x + 1.62 + wob, 0.014), band(p.x - 0.2 - wob, 0.018)), band(p.x - 1.95 - wob, 0.016)); vec3 w34 = w20 * 1.45;
          col *= p.x > 1.95 + wob && out20 < 0.0 ? mix(1.0, 0.74, smoothstep(0.5, 1.0, vTn.z)) : 1.0; col *= 1.0 - 0.62 * cut34 * fade34 * smoothstep(0.5, 1.0, vTn.z);
          // 163번 뒤: 줄 안쪽으로 붙은 짙은 새 아스팔트 띠
          col *= mix(1.0, 0.45, step(p.x, R20 + 0.3) * smoothstep(-0.55, -0.50, out20) * step(0.0, p.x) * (1.0 - vTn.z));
          if (p.x > 0.0) { col *= 1.0 - 0.7 * band(out20 - 0.15, 0.09); col = mix(col, w34, max(max(band(out20, 0.065), band(out20 - 0.3, 0.06)), band(out20 - 1.6, 0.06)) * (0.4 + 0.6 * worn)); }
          else { col *= out20 > 0.3 && vTn.w < 0.5 ? 0.72 : 1.0; col = mix(col, w34, max(max(band(out20, 0.06), band(out20 - 0.22, 0.06)), band(out20 - 1.12, 0.055)) * (0.4 + 0.6 * worn)); }
        }
        if (sae_ == 25) col = mix(col, s20, band(p.x - R20, 0.09) * (0.45 + 0.55 * worn));
        if (sae_ == 26 || sae_ == 27 || sae_ == 28 || sae_ == 31) col = mix(col, w20, band(out20, 0.055) * worn * 0.88);
        if (sae_ == 27) { float mid20 = p.x + (L20 - R20) * 0.5; col = mix(col, y20, band(abs(mid20) - 0.14, 0.055) * worn * 0.9); col = mix(col, w20, band(abs(mid20) - (L20 + R20) * 0.25, 0.055) * step(mod(p.y, 8.0), 3.0) * worn * 0.88); }
        if (sae_ == 35 || sae_ == 44) { float g35 = p.x - R20; col = mix(sae_ == 44 ? vec3(0.12, 0.047, 0.038) : vec3(0.105, 0.0473, 0.038), sae_ == 44 ? vec3(0.035, 0.20, 0.135) : vec3(0.013, 0.10, 0.066), smoothstep(-0.02, 0.02, g35)) * g20; col = mix(col, w20, max(band(out20, 0.06), band(g35, 0.05)) * worn * 0.85); }
        if (sae_ == 36) { col = mix(col, w20, p.x < 0.0 ? band(out20 - 1.1, 0.055) * worn * 0.88 : 0.0); if (p.x > 0.0) { float bay = abs(mod(p.y, 5.6) - 2.8); col = mix(col, b20 * 0.8, band(out20, 0.075) * step(1.5, bay)); col = mix(col, w20, max(step(2.75, bay) * step(0.0, out20) * step(out20, 2.2), 0.0) * worn * 0.6); } }
        if (sae_ == 37) { col *= vec3(1.12, 1.10, 1.06); float s37 = smoothstep(0.35, 0.95, out20 + (nz.g - 0.5) * 0.5); col = mix(col, vec3(0.42, 0.335, 0.235) * (0.55 + 1.0 * a.g + 0.3 * nz.r), s37 * 0.72); col = mix(col, w20, band(out20, 0.055) * (0.35 + 0.65 * worn) * 0.85); }
        if (sae_ == 38) { col *= 0.72; col = mix(col, y20 * 1.15, max(band(p.x - 2.15, 0.06), band(p.x - 2.5, 0.06))); col = mix(col, w20 * 1.2, max(band(out20, 0.06), band(p.x + 2.2, 0.06) * step(mod(p.y, 8.0), 3.0))); }
        if (sae_ == 39) { col = mix(col, w20, max(max(band(p.x + L20, 0.04), band(p.x + L20 - 0.16, 0.04)), band(p.x - 0.15, 0.045) * step(mod(p.y, 5.0), 2.4)) * worn * 0.85); }
        if (sae_ == 28) col = mix(col, w20, (L20 + R20 > 7.8 ? band(abs(p.x + (L20 - R20) * 0.5) - (L20 + R20) / 6.0, 0.055) : band(p.x + (L20 - R20) * 0.5, 0.055)) * step(mod(p.y, 8.0), 3.0) * worn * 0.88);
        if (sae_ == 31) col = mix(col, y20, band(p.x, 0.05) * step(mod(p.y, 5.0), 2.6) * worn * 0.9);
      }`;
/** 앞 토막의 바닥 색을 새 토막의 처음 몇 미터에 풀어 넣는다(PathDef.fade). 앞 토막의 번호, 시작 거리, 길이를 수 하나로 싸서 wr.y 로 넘긴다 */
export const saeMelt = (tone: string, from: number, len: number) => (((SAE_LOOK as Record<string, number>)[tone] ?? 1200) - 1199) * 8192 + Math.round(from) + Math.min(0.8, Math.max(0.1, len / 100));
export const SAE_MELT = /* glsl */ `
      if (look >= 20 && vWr.y > 8191.0) {
        float id_ = floor(vWr.y / 8192.0), rest_ = vWr.y - id_ * 8192.0, from_ = floor(rest_), len_ = fract(rest_) * 100.0; id_ += 19.0; float k_ = smoothstep(0.0, 1.0, (p.y - from_ + (nf.r - 0.5) * 3.0 + (nz.r - 0.5) * 5.0) / len_ + 0.02);
        vec3 was_ = id_ == 29.0 ? vec3(0.258, 0.204, 0.137) : id_ == 30.0 ? vec3(0.40, 0.205, 0.125) : id_ == 31.0 ? vec3(0.236, 0.148, 0.085) : id_ == 32.0 ? vec3(0.36, 0.115, 0.093) : id_ == 42.0 ? vec3(0.205, 0.158, 0.125) : id_ == 43.0 ? vec3(0.345, 0.232, 0.158) : vec3(0.181, 0.179, 0.173);
        col = mix(was_ * (0.6 + 0.95 * dot(a, vec3(0.33)) + 0.2 * (nz.g - 0.5)), col, k_);
      }`;
