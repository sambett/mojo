/**
 * Smooth curves for the summary chart. Monotone cubic (Fritsch–Carlson): the curve never swings above or below
 * the logged values between two days, so smoothing can't invent a peak. Missing days break the curve; nothing is filled in.
 */
export interface Pt { x: number; y: number }

/** Splits a series into runs of consecutive logged points. */
export function runs(xs: number[], ys: (number | null)[], yOf: (v: number) => number): Pt[][] {
  const out: Pt[][] = [];
  let cur: Pt[] = [];
  ys.forEach((v, i) => {
    if (v == null) { if (cur.length) out.push(cur); cur = []; return; }
    cur.push({ x: xs[i], y: yOf(v) });
  });
  if (cur.length) out.push(cur);
  return out;
}

/** SVG path through the points (one run), monotone cubic. */
export function monotonePath(p: Pt[]): string {
  const n = p.length;
  if (n === 0) return "";
  if (n === 1) return `M${p[0].x},${p[0].y}`;
  const dx = p.slice(1).map((q, i) => q.x - p[i].x);
  const s = p.slice(1).map((q, i) => (q.y - p[i].y) / dx[i]);
  const m: number[] = new Array(n);
  m[0] = s[0]; m[n - 1] = s[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = s[i - 1] * s[i] <= 0 ? 0 : (s[i - 1] + s[i]) / 2;
  for (let i = 0; i < n - 1; i++) {
    if (s[i] === 0) { m[i] = 0; m[i + 1] = 0; continue; }
    const a = m[i] / s[i], b = m[i + 1] / s[i], h = a * a + b * b;
    if (h > 9) { const k = 3 / Math.sqrt(h); m[i] = k * a * s[i]; m[i + 1] = k * b * s[i]; }
  }
  const f = (v: number) => Math.round(v * 10) / 10;
  let d = `M${f(p[0].x)},${f(p[0].y)}`;
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i] / 3;
    d += ` C${f(p[i].x + h)},${f(p[i].y + m[i] * h)} ${f(p[i + 1].x - h)},${f(p[i + 1].y - m[i + 1] * h)} ${f(p[i + 1].x)},${f(p[i + 1].y)}`;
  }
  return d;
}

/** A filled band between a lower and an upper curve over the same days (e.g. anxiety average → worst). */
export function bandPath(lo: Pt[], hi: Pt[]): string {
  if (lo.length < 2) return "";
  const top = monotonePath(hi);
  const back = monotonePath([...lo].reverse()).replace(/^M/, "L");
  return `${top} ${back} Z`;
}
