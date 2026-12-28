export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const lerp = (a, b, t) => a + (b - a) * t
export const span = (t, a, b) => clamp((t - a) / (b - a))
export const inOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)
export const outCubic = (t) => 1 - (1 - t) ** 3
export const outQuart = (t) => 1 - (1 - t) ** 4
export const inCubic = (t) => t * t * t
export const smooth = (t) => t * t * (3 - 2 * t)
export const outBack = (t, s = 1.7) => 1 + (s + 1) * (t - 1) ** 3 + s * (t - 1) ** 2

// Smooth curve through keyframes that never overshoots (monotone cubic).
export function curve(keys) {
  const n = keys.length
  const d = []
  const m = []
  for (let i = 0; i < n - 1; i++) d.push((keys[i + 1][1] - keys[i][1]) / (keys[i + 1][0] - keys[i][0]))
  m.push(0)
  for (let i = 1; i < n - 1; i++) m.push(d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]))
  m.push(0)
  return (t) => {
    if (t <= keys[0][0]) return keys[0][1]
    if (t >= keys[n - 1][0]) return keys[n - 1][1]
    let i = 0
    while (t > keys[i + 1][0]) i++
    const h = keys[i + 1][0] - keys[i][0]
    const s = (t - keys[i][0]) / h
    const s2 = s * s
    const s3 = s2 * s
    return (2 * s3 - 3 * s2 + 1) * keys[i][1] + (s3 - 2 * s2 + s) * h * m[i] + (-2 * s3 + 3 * s2) * keys[i + 1][1] + (s3 - s2) * h * m[i + 1]
  }
}
