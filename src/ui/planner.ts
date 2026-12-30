import { getFile } from '../core/at';
import { dur, hm, makePlan, MODEL, speedOnGrade, sunTimes, Timetable, type Plan, type PlanInput } from '../plan/model';
import type { Climb, RouteData } from '../plan/route-data';

export interface PlannerEvents { flatKmh(): number }

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const km = (m: number, d = 1) => `${(m / 1000).toFixed(d)}km`;
const KEY = 'gukto-plan';

interface Form { from: number; to: number; kmh: number; hours: number; rest: number; lunch: number; depart: string; date: string; margin: number }

/** 인천~부산 계획 화면. 자료는 처음 열 때 받는다. */
export class Planner {
  isOpen = false;
  private data: RouteData | null = null;
  private form: Form = { from: 0, to: 24, kmh: 20, hours: 7, rest: 10, lunch: 60, depart: '08:00', date: '', margin: 0 };
  private plan!: Plan;
  private input!: PlanInput;
  private readonly opened = new Set<number>();
  private back: HTMLElement | null = null;

  constructor(private readonly el: HTMLElement, private readonly ev: PlannerEvents) {
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && this.isOpen) this.close(); });
    let w = 0;
    new ResizeObserver(() => { if (this.isOpen && this.data && el.clientWidth !== w) { w = el.clientWidth; this.drawProfile(); } }).observe(el);
  }

  async open() {
    if (this.isOpen) return;
    this.isOpen = true;
    this.back = document.activeElement as HTMLElement | null;
    this.el.hidden = false;
    if (!this.data) {
      this.el.innerHTML = '<p class="wait" role="status">노선 자료를 불러오는 중입니다</p>';
      try {
        const r = await getFile(`${import.meta.env.BASE_URL}data/gukto/route.json`);
        if (!r.ok) throw new Error(String(r.status));
        this.data = (await r.json()) as RouteData;
      } catch (e) {
        console.error(e);
        this.el.innerHTML = '<p class="wait">노선 자료를 불러오지 못했습니다. 새로고침해 주세요. <button type="button" class="p-close">닫기</button></p>';
        this.el.querySelector('.p-close')!.addEventListener('click', () => this.close());
        return;
      }
      this.restore();
      this.build(this.data);
    }
    this.update();
    this.el.querySelector<HTMLElement>('.p-close')?.focus({ preventScroll: true });
  }

  close() { this.isOpen = false; this.el.hidden = true; this.back?.focus?.(); this.back?.blur?.(); }

  private restore() {
    this.form.kmh = this.ev.flatKmh();
    try {
      const f = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Form> | null, n = this.data!.centers.length;
      if (!f) return;
      const num = (v: unknown, a: number, b: number, d: number) => (typeof v === 'number' && v >= a && v <= b ? v : d), o = this.form;
      Object.assign(o, {
        from: num(f.from, 0, n - 1, o.from), to: num(f.to, 0, n - 1, o.to), kmh: num(f.kmh, 10, 40, o.kmh), hours: num(f.hours, 2, 12, o.hours), rest: num(f.rest, 0, 20, o.rest),
        lunch: num(f.lunch, 0, 90, o.lunch), margin: num(f.margin, 0, 0.1, o.margin), depart: /^\d\d:\d\d$/.test(f.depart ?? '') ? f.depart : o.depart, date: /^\d{4}-\d\d-\d\d$/.test(f.date ?? '') ? f.date : '',
      });
      if (o.from === o.to) { o.from = 0; o.to = n - 1; }
    } catch { /* 저장된 값이 깨졌으면 기본값을 쓴다 */ }
  }

  private build(d: RouteData) {
    const opt = (list: (string | number)[][]) => list.map(([v, t]) => `<option value="${v}">${esc(String(t))}</option>`).join('');
    const centers = opt(d.centers.map((c, i) => [i, `${c.name} (${km(c.s, 0)})`]));
    this.el.innerHTML = `
      <header class="p-top"><h2>종주 계획</h2><button type="button" class="p-close">3D로 돌아가기</button></header>
      <div class="p-body">
        <div class="p-sum" aria-live="polite"></div>
        <div class="p-days"></div>
        <p class="p-off"></p>
        <details class="p-cond"><summary>조건 바꾸기 <small></small></summary>
          <form class="p-form" aria-label="계획 조건">
            <div class="p-ends"><label>출발지<select name="from">${centers}</select></label>
            <button type="button" class="p-swap" aria-label="출발지와 도착지 바꾸기">바꾸기</button>
            <label>도착지<select name="to">${centers}</select></label></div>
            <label class="p-range">평지 평균 속도 <output data-for="kmh"></output><input type="range" name="kmh" min="10" max="40" step="1" /></label>
            <label class="p-range">하루 주행 시간 <output data-for="hours"></output><input type="range" name="hours" min="2" max="12" step="0.5" /></label>
            <div class="p-two">
              <label>매일 출발 시각<input type="time" name="depart" required /></label>
              <label>출발 날짜<input type="date" name="date" /></label>
              <label>1시간마다 휴식<select name="rest">${opt([0, 5, 10, 15, 20].map((v) => [v, v ? `${v}분` : '없음']))}</select></label>
              <label>점심 휴식<select name="lunch">${opt([0, 30, 60, 90].map((v) => [v, v ? `${v}분` : '없음']))}</select></label>
              <label>거리 여유<select name="margin">${opt([[0, '없음'], [0.05, '5%'], [0.1, '10%']])}</select></label>
            </div>
          </form></details>
        <details class="p-more"><summary>지도와 고도</summary><figure class="p-map"></figure><div class="p-profile"></div><p class="p-read" aria-live="off"></p></details>
        <details><summary>주요 오르막</summary><div class="p-climbs p-scroll"></div></details>
        <details><summary>인증센터</summary><div class="p-centers p-scroll"></div>
          <ul class="p-notes"><li>서울은 광나루 쪽 길입니다. 북쪽 뚝섬전망콤플렉스를 지나는 길도 있습니다.</li>
          <li>충주댐과 안동댐 인증센터는 본선에서 벗어난 갈래라 넣지 않았습니다.</li><li>${esc(d.centers.find((c) => c.note)?.note ?? '')}</li></ul></details>
        <details class="p-basis"><summary>계산 방법과 자료</summary><p class="p-simple"></p>${this.basis(d)}</details>
      </div>`;
    this.el.querySelector('.p-more')!.addEventListener('toggle', () => this.drawProfile());
    this.el.querySelectorAll('.p-close').forEach((b) => b.addEventListener('click', () => this.close()));
    const f = this.el.querySelector('form')!;
    f.addEventListener('submit', (e) => e.preventDefault());
    for (const [k, v] of Object.entries(this.form)) (f.elements.namedItem(k) as HTMLInputElement).value = String(v);
    f.addEventListener('input', (e) => {
      const t = e.target as HTMLInputElement, k = t.name as keyof Form;
      if (!k || (k === 'depart' && !t.value)) return;
      const old = this.form[k];
      (this.form as unknown as Record<string, unknown>)[k] = k === 'depart' || k === 'date' ? t.value : Number(t.value);
      if (this.form.from === this.form.to) {
        // 같은 곳을 고르면 서로 바꾼다
        const other = k === 'from' ? 'to' : 'from';
        this.form[other] = old as number;
        (f.elements.namedItem(other) as HTMLSelectElement).value = String(old);
      }
      this.update();
    });
    this.el.querySelector('.p-swap')!.addEventListener('click', () => {
      [this.form.from, this.form.to] = [this.form.to, this.form.from];
      for (const k of ['from', 'to'] as const) (f.elements.namedItem(k) as HTMLSelectElement).value = String(this.form[k]);
      this.update();
    });
  }

  private basis(d: RouteData) {
    const m = MODEL, g = (x: number) => `${speedOnGrade(20, x).toFixed(1)}km/h`, total = d.sections.reduce((a, s) => a + s.to - s.from, 0);
    return `<p>평지 속도로 달릴 때 드는 힘을 구한 뒤, 같은 힘으로 경사에서 낼 수 있는 속도를 풀어 100m마다 더합니다.</p>
      <p class="p-formula">힘 = 속도 × (무게 × 9.81 × (${m.crr} + 경사) + ½ × ${m.rho} × ${m.cda} × 속도²)</p>
      <ul><li>사람, 자전거, 짐을 합쳐 ${m.mass}kg으로 봅니다. 오르막에서는 평지보다 힘을 최대 ${m.climbEffort}배 씁니다.</li>
      <li>평지 20km/h인 사람은 경사 3%에서 ${g(0.03)}, 6%에서 ${g(0.06)}, 9%에서 ${g(0.09)}로 달립니다. ${m.walkKmh}km/h보다 느려지면 내려서 끄는 것으로 봅니다.</li>
      <li>내리막은 평지 속도의 ${m.downhillRatio}배와 ${m.downhillKmh}km/h 가운데 작은 값까지만 빨라집니다.</li>
      <li>바람, 더위, 비, 신호 대기, 길 찾기, 공사 우회, 피로는 넣지 않았습니다. 실제로는 더 걸릴 수 있습니다.</li>
      <li>고도 자료(SRTM, 약 30m 간격)는 다리와 터널을 양 끝으로 이은 뒤 300m 중앙값과 100m 평활로 잡음을 걸렀습니다. 거르지 않으면 누적 상승이 ${d.check.rawGain.toLocaleString()}m로 부풀고, 거른 뒤 10m 이상 오르는 곳만 세면 ${d.check.gain.toLocaleString()}m입니다. 짧은 언덕의 꼭대기는 실제보다 몇 m 낮게 나옵니다.</li></ul>
      <h4>거리 대조</h4>
      <div class="p-scroll"><table><thead><tr><th>구간</th><th class="n">지도에서 잰 거리</th><th class="n">공식 안내</th></tr></thead><tbody>
      ${d.sections.map((s) => `<tr><td>${s.name}</td><td class="n">${km(s.to - s.from)}</td><td class="n">${s.officialKm ? `${s.officialKm}km` : '389km (안동댐 갈래 포함)'}</td></tr>`).join('')}
      <tr class="sum"><td>합계</td><td class="n">${km(total)}</td><td class="n">흔히 633km로 소개</td></tr></tbody></table></div>
      <ul><li>노선은 OpenStreetMap 자전거길이고, ${(d.check.within80m * 100).toFixed(1)}%가 행정안전부 노선좌표에서 80m 안에 있습니다. 두 자료가 다른 세 곳(${d.check.officialCuts.join(', ')})은 행정안전부 노선을 따랐습니다.</li>
      <li>낙동강은 두 자료 모두 상풍교에서 하굿둑까지 약 302km로 재어집니다. 공식 안내 거리와 다른 까닭은 확인하지 못했습니다. 걱정되면 거리 여유를 5%로 두세요.</li></ul>
      <h4>자료와 기준일</h4>
      <ul><li>노선: © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap 기여자</a> (ODbL), ${d.dates.osm} 내려받음</li>
      <li>노선좌표, 인증센터 좌표: <a href="https://www.data.go.kr/data/3038533/fileData.do" target="_blank" rel="noopener">행정안전부 자전거길 DB</a>, ${d.dates.mois} 기준</li>
      <li>인증센터 운영: <a href="https://www.data.go.kr/data/15006196/fileData.do" target="_blank" rel="noopener">한국수자원공사</a>, ${d.dates.kwater} 갱신. 이름과 경로: <a href="https://www.bike.go.kr" target="_blank" rel="noopener">자전거행복나눔</a>, ${d.dates.bikego} 확인</li>
      <li>고도: Terrain Tiles, SRTM courtesy of the U.S. Geological Survey</li>
      <li>남한강 68.75km 뒤의 고도와 그 앞 여덟 구간의 길 높이: Copernicus DEM GLO-30. produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved</li></ul>
      <p><b>현장의 통제, 공사, 홍수 우회, 폐업은 반영되지 않습니다. 떠나기 전에 자전거행복나눔과 지자체 공지를 확인하세요.</b></p>`;
  }

  private place(s: number, d = this.data!) {
    let best = '', score = 1e9;
    const c = d.centers.find((x) => Math.abs(x.s - s) < 600);
    if (c) return c.name;
    for (const [name, at, off] of d.places) { const v = Math.abs(at - s) + off; if (v < score) { score = v; best = name; } }
    return score < 9000 ? `${best} 부근` : '마을 이름 자료 없음';
  }
  /** 노선 위치 → 출발지에서의 거리 */
  private rel(s: number) { return Math.abs(s - this.input.from) * (1 + this.input.margin); }
  private climbs() {
    const d = this.data!, { from, to } = this.input, dir = to > from ? 1 : -1, a = Math.min(from, to), b = Math.max(from, to);
    const list: Climb[] = dir > 0 ? d.climbs : d.climbsBack;
    return list.filter((c) => Math.min(c.from, c.to) >= a - 50 && Math.max(c.from, c.to) <= b + 50).sort((x, y) => (x.from - y.from) * dir);
  }

  private update() {
    const d = this.data!, f = this.form, [h, m] = f.depart.split(':').map(Number);
    try { localStorage.setItem(KEY, JSON.stringify(f)); } catch { /* 저장이 막힌 브라우저 */ }
    this.input = { from: d.centers[f.from].s, to: d.centers[f.to].s, flatKmh: f.kmh, hoursPerDay: f.hours, restPerHour: f.rest, lunch: f.lunch, depart: h * 60 + m, margin: f.margin };
    this.plan = makePlan(d.ele, d.step, d.total, this.input);
    const q = (s: string) => this.el.querySelector<HTMLElement>(s)!;
    q('[data-for=kmh]').textContent = `${f.kmh}km/h`;
    q('[data-for=hours]').textContent = dur(f.hours * 3600);
    const p = this.plan, extra = p.rideSec - p.simpleSec, short = (i: number) => d.centers[i].name.replace(/인증센터$/, '');
    q('.p-sum').innerHTML = `<div><span>총 거리</span><b>${km(p.distance, 0)}</b></div><div><span>주행 시간</span><b>${dur(p.rideSec)}</b></div><div><span>일정</span><b>${p.days.length}일</b></div>`;
    q('.p-cond small').textContent = `${short(f.from)} → ${short(f.to)}, ${f.kmh}km/h, 하루 ${dur(f.hours * 3600)}`;
    q('.p-simple').textContent = `${km(p.distance)}를 평속으로만 나누면 ${dur(p.simpleSec)}이고, 고도를 넣으면 ${extra >= 0 ? `${dur(extra)} 더` : `${dur(-extra)} 덜`} 걸립니다. 누적 상승은 약 ${(Math.round(p.gain / 10) * 10).toLocaleString()}m입니다. 3D로 달려 볼 수 있는 곳은 능내역~양수역 ${km(d.view3d[1] - d.view3d[0])}입니다.`;
    // 안전에 관한 두 가지는 접지 않는다
    q('.p-off').textContent = Math.abs(this.input.to - this.input.from) > d.total * 0.98 ? '지도에서 잰 거리입니다. 공식 안내(633km)와 다르니 여유를 두세요.' : '지도에서 잰 거리라 실제와 다를 수 있습니다.';
    this.drawProfile(); this.drawMap(); this.drawDays(); this.drawTables();
  }

  private dayDate(i: number) {
    if (!this.form.date) return null;
    const [y, m, d] = this.form.date.split('-').map(Number);
    return new Date(y, m - 1, d + i);
  }

  private drawDays() {
    const d = this.data!, { from, to } = this.input, dir = to > from ? 1 : -1, box = this.el.querySelector('.p-days')!;
    const inDay = (a: number, b: number, s: number) => (s - a) * dir >= 0 && (b - s) * dir >= 0;
    box.innerHTML = this.plan.days.map((day) => {
      const date = this.dayDate(day.index), sun = date ? sunTimes(date) : null, late = sun ? day.arrive > sun.set : day.arrive > 19 * 60;
      const cs = d.centers.filter((c) => inDay(day.from, day.to, c.s) && this.plan.passAt(c.s)?.day === day.index).sort((x, y) => (x.s - y.s) * dir);
      const climbs = this.climbs().filter((c) => inDay(day.from, day.to, c.to));
      const night = sun ? `해 진 뒤 도착 (일몰 ${hm(sun.set)})` : '저녁 7시 넘어 도착';
      return `<details class="day"><summary><b class="d">${day.index + 1}일차${date ? ` <small>${date.getMonth() + 1}.${date.getDate()}. ${'일월화수목금토'[date.getDay()]}</small>` : ''}</b><span class="route">${esc(this.place(day.to))}</span><span class="arr"><time>${hm(day.arrive)}</time> 도착</span>${late ? `<em class="p-warn">${night}</em>` : ''}</summary>
        <p class="nums"><b>${km(day.distance)}</b><b>${dur(day.rideSec)}</b><b>상승 ${Math.round(day.gain)}m</b></p>
        ${late ? '<p>전조등을 준비하거나 하루 주행 시간을 줄이세요.</p>' : ''}
        ${cs.length ? `<ol class="pass">${cs.map((c) => { const t = this.plan.passAt(c.s)!; return `<li><time>${hm(t.clock)}</time> ${esc(c.name)} <small>${km(this.rel(c.s) - this.rel(day.from))}</small></li>`; }).join('')}</ol>` : ''}
        ${climbs.length ? `<p class="up">오르막 ${climbs.map((c) => `${esc(this.climbName(c))} +${c.gain}m`).join(', ')}</p>` : ''}</details>`;
    }).join('');
    const open = this.opened; box.querySelectorAll<HTMLDetailsElement>('details.day').forEach((el, i) => { el.open = open.has(i); el.addEventListener('toggle', (e) => { if (e.target === el) { if (el.open) open.add(i); else open.delete(i); } }); });
  }

  private climbName(c: Climb) { return c.name || `${this.place(c.to).replace(' 부근', '')} 부근 오르막`; }

  private drawTables() {
    const d = this.data!, { from, to, flatKmh } = this.input, dir = to > from ? 1 : -1, t = new Timetable(d.ele, d.step, flatKmh, dir, d.total);
    const when = (s: number) => { const p = this.plan.passAt(s); return p ? `${p.day + 1}일차 ${hm(p.clock)}` : ''; };
    const cl = this.climbs();
    this.el.querySelector('.p-climbs')!.innerHTML = cl.length ? `<table><thead><tr><th>오르막</th><th class="n">시작</th><th class="n">길이</th><th class="n">상승</th><th class="n">평균</th><th class="n">가장 급한 200m</th><th class="n">걸리는 시간</th><th>꼭대기 통과</th></tr></thead><tbody>${cl.map((c) => {
      const L = Math.abs(c.to - c.from);
      return `<tr><td>${esc(this.climbName(c))}</td><td class="n">${km(this.rel(c.from))}</td><td class="n">${km(L)}</td><td class="n">${c.gain}m</td><td class="n">${((c.gain / L) * 100).toFixed(1)}%</td><td class="n">약 ${Math.round(c.steep)}%</td><td class="n">${dur(t.between(c.from, c.to))}</td><td>${when(c.to)}</td></tr>`;
    }).join('')}</tbody></table><p class="p-src">40m 이상 오르는 곳입니다. 고개 이름은 OpenStreetMap에 있는 것만 적었고, 없으면 가까운 마을 이름으로 부릅니다. 이화령과 소조령 외의 경사는 다른 자료와 대조하지 못했습니다.</p>` : '<p>이 구간에는 40m 이상 오르는 곳이 없습니다.</p>';
    const cs = d.centers.filter((c) => this.plan.passAt(c.s)).sort((a, b) => (a.s - b.s) * dir);
    this.el.querySelector('.p-centers')!.innerHTML = `<table><thead><tr><th>인증센터</th><th class="n">출발지에서</th><th class="n">앞 센터에서</th><th>통과 예정</th><th>운영</th><th>주소</th></tr></thead><tbody>${cs.map((c, i) => `<tr><td>${esc(c.name)}</td><td class="n">${km(this.rel(c.s))}</td><td class="n">${i ? km(this.rel(c.s) - this.rel(cs[i - 1].s)) : '출발'}</td><td>${when(c.s)}</td><td>${c.staffed ? '유인' : '무인'}${c.hours && c.hours !== '연중무휴' ? ` ${esc(c.hours.replace('점심시간 : ', '점심 '))}` : ''}</td><td>${esc(c.address)}</td></tr>`).join('')}</tbody></table>`;
  }

  private drawMap() {
    const d = this.data!, W = 280, H = 330, lat = d.line.lat, lon = d.line.lon, k = Math.cos((36.3 * Math.PI) / 180);
    const x0 = Math.min(...lon), x1 = Math.max(...lon), y0 = Math.min(...lat), y1 = Math.max(...lat), z = Math.min((W - 96) / ((x1 - x0) * k), (H - 36) / (y1 - y0));
    const P = (i: number) => [22 + (lon[i] - x0) * k * z, 18 + (y1 - lat[i]) * z], at = (s: number) => P(Math.min(lat.length - 1, Math.max(0, Math.round(s / d.line.step))));
    const path = (a: number, b: number) => { const out: string[] = []; for (let i = Math.round(Math.min(a, b) / d.line.step); i <= Math.min(lat.length - 1, Math.round(Math.max(a, b) / d.line.step)); i += 2) out.push(P(i).map((v) => v.toFixed(1)).join(' ')); return `M${out.join('L')}`; };
    const label = (s: number, t: string, left = false, dy = 4) => { const [x, y] = at(s); return `<text x="${x + (left ? -9 : 9)}" y="${y + dy}" ${left ? 'text-anchor="end"' : ''}>${t}</text>`; };
    const [vx, vy] = at((d.view3d[0] + d.view3d[1]) / 2);
    this.el.querySelector('.p-map')!.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="노선 모양과 일자별 도착 지점">
      <path d="${path(0, d.total)}" class="all"/><path d="${path(this.input.from, this.input.to)}" class="sel"/>
      ${d.centers.map((c) => { const [a, b] = at(c.s); return `<rect x="${(a - 3).toFixed(1)}" y="${(b - 3).toFixed(1)}" width="6" height="6" rx="1" class="cert"><title>${esc(c.name)} 인증센터</title></rect>`; }).join('')}
      ${this.plan.days.map((x) => { const [a, b] = at(x.to); return `<circle cx="${a}" cy="${b}" r="8" class="stop"/><text x="${a}" y="${b + 3.6}" class="num">${x.index + 1}</text>`; }).join('')}
      <circle cx="${vx}" cy="${vy}" r="4.5" class="v3d"/>${label(d.view3d[1], '3D 구간', false, -8)}${label(0, '인천', false, 20)}${label(d.total, '부산', true)}${label(d.centers.find((c) => c.name === '이화령휴게소')!.s, '이화령', true)}</svg>
      <figcaption>숫자는 날마다 도착하는 곳, 붉은 네모는 인증센터입니다.</figcaption>`;
  }

  private drawProfile() {
    if (!this.el.querySelector<HTMLDetailsElement>('.p-more')!.open) return;
    const d = this.data!, box = this.el.querySelector<HTMLElement>('.p-profile')!, W = Math.max(300, box.clientWidth), H = 250, { from, to } = this.input, dir = to > from ? 1 : -1, len = Math.abs(to - from), k = 1 + this.input.margin;
    const L = 40, R = 12, T = 44, B = 30, n = Math.min(900, Math.round(W)), table = new Timetable(d.ele, d.step, 20, 1, d.total);
    const pts: number[] = [];
    for (let i = 0; i <= n; i++) {
      const a = from + dir * (i / n) * len;
      pts.push(table.eleAt(a));
    }
    const top = Math.max(60, Math.ceil(Math.max(...pts) / 50) * 50), X = (s: number) => L + ((s - from) * dir / len) * (W - L - R), Y = (e: number) => T + (1 - Math.max(0, e) / top) * (H - T - B);
    const line = pts.map((e, i) => `${(L + (i / n) * (W - L - R)).toFixed(1)} ${Y(e).toFixed(1)}`).join('L');
    const ys = [0, top / 2, top], unit = [5, 10, 20, 50, 100, 200].find((u) => (len * k) / 1000 / u <= W / 90) ?? 200, xs: number[] = [];
    for (let v = 0; v <= (len * k) / 1000; v += unit) xs.push(v);
    const clash: number[] = [], named = this.climbs().sort((a, b) => b.gain - a.gain).filter((c) => { const x = X(c.to); if (clash.some((q) => Math.abs(q - x) < 78)) return false; clash.push(x); return true; });
    const v = d.view3d.filter((s) => (s - from) * dir >= 0 && (to - s) * dir >= 0);
    box.innerHTML = `<svg width="${W}" height="${H}" tabindex="0" role="img" aria-label="고도 단면도. 가장 높은 곳 ${Math.round(Math.max(...pts))}m">
      ${v.length === 2 ? `<rect x="${Math.min(X(v[0]), X(v[1]))}" y="${T - 10}" width="${Math.max(3, Math.abs(X(v[1]) - X(v[0])))}" height="${H - T - B + 10}" class="v3d"/><text x="${X(v[1]) + 5}" y="${T - 2}">3D 구간</text>` : ''}
      ${ys.map((e) => `<line x1="${L}" x2="${W - R}" y1="${Y(e)}" y2="${Y(e)}" class="grid"/><text x="${L - 6}" y="${Y(e) + 4}" text-anchor="end">${e}m</text>`).join('')}
      <path d="M${L} ${Y(0)}L${line}L${W - R} ${Y(0)}Z" class="area"/><path d="M${line}" class="top"/>
      ${xs.map((x) => `<text x="${L + (x * 1000 / (len * k)) * (W - L - R)}" y="${H - 8}" text-anchor="${x ? 'middle' : 'start'}">${x}${x ? '' : 'km'}</text>`).join('')}
      ${this.plan.days.slice(0, -1).map((x) => `<line x1="${X(x.to)}" x2="${X(x.to)}" y1="${T - 26}" y2="${H - B}" class="cut"/>`).join('')}
      ${this.plan.days.map((x) => { const a = X(x.from), b = X(x.to); return b - a > 34 ? `<text x="${(a + b) / 2}" y="14" text-anchor="middle" class="dayn">${x.index + 1}일차</text>` : ''; }).join('')}
      ${named.slice(0, W < 520 ? 3 : 7).map((c) => { const x = X(c.to); return `<text x="${Math.min(W - R - 24, Math.max(L + 24, x))}" y="${Math.max(T - 14, Y(table.eleAt(c.to)) - 7)}" text-anchor="middle" class="peak">${esc(c.name || `+${c.gain}m`)}</text>`; }).join('')}
      <g class="cur" hidden><line y1="${T - 10}" y2="${H - B}"/><circle r="4.5"/></g></svg>`;
    const svg = box.querySelector('svg')!, cur = svg.querySelector<SVGGElement>('.cur')!, read = this.el.querySelector<HTMLElement>('.p-read')!;
    const idle = '그림을 가리키거나 좌우 방향키로 움직이면 그 지점의 높이와 통과 시각이 나옵니다.';
    read.textContent = idle;
    let f = 0;
    const show = (r: number) => {
      f = Math.min(1, Math.max(0, r));
      const s = from + dir * f * len, e = table.eleAt(s), x = X(s), p = this.plan.passAt(s), g = ((table.eleAt(Math.min(d.total, s + 100)) - table.eleAt(Math.max(0, s - 100))) / 200) * dir * 100;
      cur.removeAttribute('hidden');
      cur.querySelector('line')!.setAttribute('x1', String(x)); cur.querySelector('line')!.setAttribute('x2', String(x));
      cur.querySelector('circle')!.setAttribute('cx', String(x)); cur.querySelector('circle')!.setAttribute('cy', String(Y(e)));
      read.textContent = `${km(this.rel(s))} 지점, ${this.place(s)}. 해발 ${Math.round(e)}m, 경사 ${g.toFixed(1)}%${p ? `, ${p.day + 1}일차 ${hm(p.clock)} 통과` : ''}`;
    };
    const move = (e: PointerEvent) => show((e.clientX - svg.getBoundingClientRect().left - L) / (W - L - R));
    svg.addEventListener('pointermove', move); svg.addEventListener('pointerdown', move);
    svg.addEventListener('pointerleave', () => { cur.setAttribute('hidden', ''); read.textContent = idle; });
    svg.addEventListener('keydown', (e) => { const k = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (k) { e.preventDefault(); show(f + k * (e.shiftKey ? 0.05 : 0.005)); } });
  }
}
