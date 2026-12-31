// 歩数計: 端末の揺れから1歩を検出する。判定(feed)はセンサーから切り離してあり、単体で試験できる
import { CFG } from './config.js';

export class StepDetector {
  constructor(onSteps) { this.on = onSteps; this.g = 9.8; this.s = 0; this.up = false; this.peakT = 0; this.last = -1e9; this.run = 0; }
  feed(mag, t) {
    if (this.t !== undefined && t - this.t > 1000) { this.run = 0; this.up = false; }
    const dt = Math.min(100, t - (this.t ?? t - 16)); this.t = t;
    this.g += (mag - this.g) * (1 - Math.exp(-dt / 900));       // 重力ぶん(ゆっくり追う)
    this.s += (mag - this.g - this.s) * (1 - Math.exp(-dt / 45)); // 細かい震えをならす
    if (!this.up && this.s > CFG.STEP_THRESHOLD) { this.up = true; this.peakT = t; }
    else if (this.up && this.s < 0) {
      this.up = false;
      const gap = this.peakT - this.last;
      if (gap < CFG.STEP_MIN_MS) return;
      this.run = gap > CFG.STEP_MAX_MS ? 1 : this.run + 1;
      this.last = this.peakT;
      if (this.run === CFG.STEP_WARMUP) this.on(CFG.STEP_WARMUP);
      else if (this.run > CFG.STEP_WARMUP) this.on(1);
    }
  }
}
// iPhoneは「タップした瞬間」にしか許可を求められないので、開始ボタンから呼ぶこと
export async function startSteps(onSteps, onAlive) {
  if (typeof DeviceMotionEvent === 'undefined') return 'none';
  if (typeof DeviceMotionEvent.requestPermission === 'function') {
    try { if (await DeviceMotionEvent.requestPermission() !== 'granted') return 'denied'; } catch { return 'denied'; }
  }
  const d = new StepDetector(onSteps);
  addEventListener('devicemotion', e => {
    const a = e.accelerationIncludingGravity; if (!a || a.x == null) return;
    onAlive?.(); d.feed(Math.hypot(a.x, a.y, a.z), performance.now());
  });
  return 'ok';
}
export async function startHeading(cb) {
  if (typeof DeviceOrientationEvent === 'undefined') return;
  if (typeof DeviceOrientationEvent.requestPermission === 'function') { try { if (await DeviceOrientationEvent.requestPermission() !== 'granted') return; } catch { return; } }
  const h = e => {
    let v = null;
    if (typeof e.webkitCompassHeading === 'number') v = e.webkitCompassHeading;
    else if (e.absolute && e.alpha != null) v = 360 - e.alpha;
    if (v != null) cb((v + (screen.orientation?.angle || 0) + 360) % 360);
  };
  addEventListener('ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation', h);
}
