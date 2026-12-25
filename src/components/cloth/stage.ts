import type { ClothRenderer, Color, Pose } from './renderer'
import { openingAt, type Gap } from './opening'

/** What the page asks for. The stage moves the cloth there. */
export type Aim = {
  drape: number
  level: number
  /** Open thread, or null for a closed cloth. */
  thread: number | null
  focusRow: number
}

export type Stage = {
  aim: (change: Partial<Aim>) => void
  layout: (
    space: Pick<Pose, 'rect' | 'hang' | 'traceShift'>,
    gapWidth: number,
    threads: number,
  ) => void
  setTrace: (wave: Float32Array, color: Color) => void
  setVisible: (visible: boolean) => void
  gap: () => Gap
  stop: () => void
}

const WEAVE_SECONDS = 2.6
const SETTLED = 0.002

/** Draws only while something moves and the canvas is on screen. */
export function createStage(renderer: ClothRenderer, still: boolean): Stage {
  const aim: Aim = { drape: 1, level: 0, thread: null, focusRow: -1 }
  const pose: Pose = {
    rect: [0, 0, 1, 1],
    hang: [0, 1, 1, 0],
    drape: 1,
    time: 0,
    level: 0,
    woven: still ? 1 : 0,
    gap: { thread: 0, width: 0, center: 0 },
    focusRow: -1,
    swing: 0,
    traceShift: 0,
    traceColor: [1, 1, 1],
  }
  let gapWidth = 0
  let threads = 1
  let open = 0
  let visible = true
  let frame = 0
  let previous = 0

  function step(now: number) {
    frame = 0
    const seconds = Math.min((now - previous) / 1000, 0.05)
    previous = now
    const moving = still ? jump() : move(seconds)
    draw()
    if (moving) request()
  }

  function move(seconds: number) {
    const follow = (from: number, to: number, speed: number) =>
      Math.abs(to - from) < SETTLED ? to : from + (to - from) * (1 - Math.exp(-speed * seconds))
    pose.woven = Math.min(pose.woven + seconds / WEAVE_SECONDS, 1)
    pose.drape = follow(pose.drape, aim.drape, 9)
    pose.level = follow(pose.level, aim.level, 9)
    const wanted = aim.thread
    if (wanted !== null) {
      if (open < SETTLED) pose.gap.thread = wanted
      pose.gap.thread = follow(pose.gap.thread, wanted, 8)
    }
    const arrived = wanted !== null && Math.abs(pose.gap.thread - wanted) < 0.5
    open = follow(open, wanted === null ? 0 : 1, 7)
    pose.swing = follow(pose.swing, arrived && open > 0.5 ? 1 : 0, 9)
    if (pose.drape > 0) pose.time += seconds
    return (
      pose.drape > 0 ||
      pose.woven < 1 ||
      pose.level !== aim.level ||
      open !== (wanted === null ? 0 : 1) ||
      (wanted !== null && (pose.gap.thread !== wanted || pose.swing !== 1))
    )
  }

  function jump() {
    pose.drape = Math.round(aim.drape)
    pose.level = Math.round(aim.level)
    if (aim.thread !== null) pose.gap.thread = aim.thread
    open = aim.thread === null ? 0 : 1
    pose.swing = open
    return false
  }

  function draw() {
    pose.focusRow = aim.focusRow
    pose.gap = openingAt(pose.rect, threads, pose.gap.thread, open * gapWidth)
    renderer.draw(pose)
  }

  function request() {
    if (frame || !visible) return
    if (previous === 0) previous = performance.now()
    frame = requestAnimationFrame(step)
  }

  function wake() {
    if (!frame) previous = performance.now()
    request()
  }

  return {
    aim(change) {
      Object.assign(aim, change)
      wake()
    },
    layout({ rect, hang, traceShift }, width, count) {
      Object.assign(pose, { rect, hang, traceShift })
      gapWidth = width
      threads = count
      wake()
    },
    setTrace(wave, color) {
      renderer.setWave(wave)
      pose.traceColor = color
      wake()
    },
    setVisible(next) {
      visible = next
      if (next) wake()
    },
    gap: () => openingAt(pose.rect, threads, aim.thread ?? 0, aim.thread === null ? 0 : gapWidth),
    stop() {
      cancelAnimationFrame(frame)
      visible = false
    },
  }
}
