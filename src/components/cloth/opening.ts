/** Where the cloth parts. The same formula as `part` in shaders.ts. */

export type Rect = [left: number, top: number, width: number, height: number]
export type Gap = { thread: number; width: number; center: number }

/** Keeps the opening inside the cloth. */
export function openingAt(rect: Rect, threads: number, thread: number, width: number): Gap {
  const [left, , clothWidth] = rect
  const seam = left + ((thread + 0.5) / threads) * clothWidth
  const center = Math.min(Math.max(seam, left + width / 2), left + clothWidth - width / 2)
  return { thread, width, center }
}

/** The thread under a horizontal position. Inside the opening it is the open thread. */
export function threadAt(rect: Rect, threads: number, gap: Gap, x: number) {
  const [left, , width] = rect
  if (gap.width < 1) return clampThread(((x - left) / width) * threads, threads)
  if (Math.abs(x - gap.center) < gap.width / 2) return Math.round(gap.thread)
  let nearest = 0
  let distance = Infinity
  for (let thread = 0; thread < threads; thread++) {
    const away = Math.abs(partedX(rect, threads, gap, thread + 0.5) - x)
    if (away < distance) [nearest, distance] = [thread, away]
  }
  return nearest
}

export function partedX([left, , width]: Rect, threads: number, gap: Gap, u: number) {
  const x = left + (u / threads) * width
  const seam = left + ((gap.thread + 0.5) / threads) * width
  const isLeft = u <= gap.thread + 0.5
  const edge = isLeft ? left : left + width
  const lip = gap.center + (isLeft ? -0.5 : 0.5) * gap.width
  const t = Math.min(Math.max((x - seam) / (edge - seam || 1), 0), 1)
  const eased = t + (t * t - t) * 0.45 * smoothstep(gap.width / 200)
  const side = isLeft ? Math.min(edge, lip - 10) : Math.max(edge, lip + 10)
  return lip + (side - lip) * eased
}

export function smoothstep(value: number) {
  const t = Math.min(Math.max(value, 0), 1)
  return t * t * (3 - 2 * t)
}

function clampThread(value: number, threads: number) {
  return Math.min(Math.max(Math.floor(value), 0), threads - 1)
}
