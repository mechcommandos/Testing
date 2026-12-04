/**
 * Step 10: performance on real devices. The game keeps the last frames' timings in memory (no
 * network, no identifier); a grown-up can copy a short report from the settings and send it to us.
 */
export interface PerfSnapshot {
  frames: number;
  /** Frames per second actually shown (median and the slowest 5 %). */
  fpsMedian: number;
  fpsLow: number;
  /** JavaScript time spent in one frame (ms), median / 95th / 99th percentile. */
  cpuMedian: number;
  cpu95: number;
  cpu99: number;
  /** Frames longer than 50 ms (a visible hitch). */
  hitches: number;
}

export function percentile(sorted: readonly number[], p: number): number {
  if (!sorted.length) return 0;
  const i = Math.min(sorted.length - 1, Math.max(0, Math.round((p / 100) * (sorted.length - 1))));
  return sorted[i]!;
}

const round = (v: number, d = 1) => Math.round(v * 10 ** d) / 10 ** d;

export class PerfRecorder {
  private readonly intervals: Float32Array;
  private readonly cpu: Float32Array;
  private count = 0;
  private next = 0;
  private lastStart = 0;

  constructor(readonly capacity = 1800) {
    this.intervals = new Float32Array(capacity);
    this.cpu = new Float32Array(capacity);
  }

  /** One drawn frame: when it started and how long the game spent on it (ms). */
  record(start: number, cpuMs: number): void {
    if (this.lastStart) {
      this.intervals[this.next] = start - this.lastStart;
      this.cpu[this.next] = cpuMs;
      this.next = (this.next + 1) % this.capacity;
      this.count = Math.min(this.capacity, this.count + 1);
    }
    this.lastStart = start;
  }

  /** After a pause (background, loading): the gap is not a frame. */
  reset(): void {
    this.lastStart = 0;
  }

  clear(): void {
    this.count = 0;
    this.next = 0;
    this.lastStart = 0;
  }

  snapshot(): PerfSnapshot {
    const n = this.count;
    const iv = Array.from(this.intervals.subarray(0, n)).sort((a, b) => a - b);
    const cpu = Array.from(this.cpu.subarray(0, n)).sort((a, b) => a - b);
    const fps = (ms: number) => (ms > 0 ? round(1000 / ms) : 0);
    return {
      frames: n,
      fpsMedian: fps(percentile(iv, 50)),
      fpsLow: fps(percentile(iv, 95)),
      cpuMedian: round(percentile(cpu, 50), 2),
      cpu95: round(percentile(cpu, 95), 2),
      cpu99: round(percentile(cpu, 99), 2),
      hitches: iv.filter((v) => v > 50).length,
    };
  }
}

export interface DeviceInfo {
  userAgent: string;
  screen: string;
  pixelRatio: number;
  cores: number | null;
  memoryGb: number | null;
  jsHeapMb: number | null;
}

export function deviceInfo(): DeviceInfo {
  const nav = navigator as Navigator & { deviceMemory?: number };
  const mem = (performance as Performance & { memory?: { usedJSHeapSize: number } }).memory;
  return {
    userAgent: nav.userAgent,
    screen: `${screen.width}x${screen.height}`,
    pixelRatio: round(devicePixelRatio, 2),
    cores: nav.hardwareConcurrency ?? null,
    memoryGb: nav.deviceMemory ?? null,
    jsHeapMb: mem ? round(mem.usedJSHeapSize / 1048576) : null,
  };
}
