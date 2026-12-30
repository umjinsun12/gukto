import { clamp } from '../core/math';
import type { RideInput } from '../core/controller';

const KEYS: Record<string, 'up' | 'down' | 'left' | 'right' | 'sprint'> = {
  KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
  ShiftLeft: 'sprint', ShiftRight: 'sprint',
};

/** 누르고 있으면 이어서 듣는 키: 속도 조절 */
const REPEAT = new Set(['Minus', 'Equal', 'NumpadSubtract', 'NumpadAdd']);

/** 키보드, 마우스, 터치 입력을 한 곳에 모은다. */
export class InputHub {
  yaw = 0;
  pitch = 0;
  zoom = 1;
  lastLook = -1e9;
  enabled = false;
  /** big 은 Shift 를 함께 눌렀을 때 */
  onKey?: (code: string, big: boolean) => void;
  private readonly held = new Set<string>();
  private stick = { x: 0, y: 0 };
  private readonly look = new Map<number, { x: number; y: number }>();

  constructor(canvas: HTMLElement, stickEl: HTMLElement, knob: HTMLElement) {
    window.addEventListener('keydown', (e) => {
      if ((e.target as HTMLElement).closest?.('input, select, #planner')) return;
      if (!this.enabled || e.metaKey || e.ctrlKey || e.altKey) return;
      if (KEYS[e.code]) {
        this.held.add(e.code);
        e.preventDefault();
      } else if (!e.repeat || REPEAT.has(e.code)) this.onKey?.(e.code, e.shiftKey);
    });
    window.addEventListener('keyup', (e) => this.held.delete(e.code));
    window.addEventListener('blur', () => { this.held.clear(); this.look.clear(); this.setStick(0, 0, knob); });

    canvas.addEventListener('pointerdown', (e) => {
      if (!this.enabled) return;
      canvas.setPointerCapture(e.pointerId);
      this.look.set(e.pointerId, { x: e.clientX, y: e.clientY });
      (document.activeElement as HTMLElement | null)?.blur?.();
    });
    canvas.addEventListener('pointermove', (e) => {
      const p = this.look.get(e.pointerId);
      if (!p) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y;
      if (this.look.size === 2) {
        const other = [...this.look].find(([id]) => id !== e.pointerId)![1];
        const before = Math.hypot(p.x - other.x, p.y - other.y), after = Math.hypot(e.clientX - other.x, e.clientY - other.y);
        if (before > 0) this.setZoom(this.zoom * (before / Math.max(after, 1)));
      } else {
        const k = e.pointerType === 'touch' ? 0.0065 : 0.0045;
        this.yaw -= dx * k;
        this.pitch = clamp(this.pitch + dy * k * 0.7, -0.32, 0.95);
      }
      p.x = e.clientX; p.y = e.clientY;
      this.lastLook = performance.now();
    });
    const up = (e: PointerEvent) => this.look.delete(e.pointerId);
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('wheel', (e) => { e.preventDefault(); if (this.enabled) this.setZoom(this.zoom * Math.exp(clamp(e.deltaY, -60, 60) * 0.0035)); }, { passive: false });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    let stickId = -1;
    const moveStick = (e: PointerEvent) => {
      const r = stickEl.getBoundingClientRect(), R = r.width / 2;
      let x = (e.clientX - r.left - R) / (R * 0.8), y = (e.clientY - r.top - R) / (R * 0.8);
      const l = Math.hypot(x, y);
      if (l > 1) { x /= l; y /= l; }
      this.setStick(x, y, knob);
    };
    stickEl.addEventListener('pointerdown', (e) => { stickId = e.pointerId; stickEl.setPointerCapture(stickId); moveStick(e); e.preventDefault(); });
    stickEl.addEventListener('pointermove', (e) => { if (e.pointerId === stickId) moveStick(e); });
    const end = (e: PointerEvent) => { if (e.pointerId === stickId) { stickId = -1; this.setStick(0, 0, knob); } };
    stickEl.addEventListener('pointerup', end);
    stickEl.addEventListener('pointercancel', end);
    stickEl.addEventListener('lostpointercapture', end); // 미는 동안 자동 주행을 켜 동그라미가 사라져도 놓은 것으로 본다
  }

  private setZoom(z: number) { this.zoom = clamp(z, 0.55, 3.2); }
  private setStick(x: number, y: number, knob: HTMLElement) {
    this.stick = { x, y };
    knob.style.transform = `translate(${x * 68}%, ${y * 68}%)`;
  }
  get dragging() { return this.look.size > 0; }

  read(): RideInput {
    if (!this.enabled) return { throttle: 0, steer: 0, sprint: false };
    const on = (a: string) => [...this.held].some((c) => KEYS[c] === a);
    const dead = (v: number) => (Math.abs(v) < 0.16 ? 0 : (v - Math.sign(v) * 0.16) / 0.84);
    const sy = dead(-this.stick.y), sx = dead(this.stick.x);
    return {
      throttle: clamp((on('up') ? 1 : 0) - (on('down') ? 1 : 0) + (sy > 0 ? Math.min(1, sy * 1.25) : sy), -1, 1),
      steer: clamp((on('right') ? 1 : 0) - (on('left') ? 1 : 0) + sx * Math.abs(sx) * 0.9, -1, 1),
      sprint: on('sprint') || this.stick.y < -0.93,
    };
  }
}
