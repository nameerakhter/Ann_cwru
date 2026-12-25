import type { ClothRenderer, Color, Fabric, Pose } from './renderer'
import { partedX } from './opening'

/** The flat cloth without WebGL: one block per answer, with a slash on wrong answers. */
export function createFlatRenderer(
  canvas: HTMLCanvasElement,
  colors: Color[],
): ClothRenderer | undefined {
  const context = canvas.getContext('2d')
  if (!context) return undefined
  const css = colors.map((color) => `rgb(${color.map((part) => Math.round(part * 255)).join(' ')})`)
  let fabric: Fabric = { threads: 0, rows: 1, levels: 1, answers: new Uint8Array() }
  let wave = new Float32Array()
  let view = [1, 1]

  function drawAnswers({ rect, gap, level, focusRow }: Pose) {
    if (!context) return
    const rowHeight = rect[3] / fabric.rows
    for (let thread = 0; thread < fabric.threads; thread++) {
      if (gap.width >= 2 && thread === Math.round(gap.thread)) continue
      const x = partedX(rect, fabric.threads, gap, thread + 0.001)
      const width = Math.max(partedX(rect, fabric.threads, gap, thread + 0.999) - x, 0.5)
      for (let row = 0; row < fabric.rows; row++) {
        const y = rect[1] + row * rowHeight
        const index = (1 + row + Math.round(level) * fabric.rows) * fabric.threads + thread
        context.globalAlpha = focusRow >= 0 && focusRow !== row ? 0.3 : 1
        context.fillStyle = css[fabric.answers[index]]
        context.fillRect(x, y, width + 0.5, rowHeight - 1)
        if (fabric.answers[index] === fabric.answers[thread]) continue
        context.fillStyle = css[fabric.answers[thread]]
        context.fillRect(x, y + rowHeight / 3, width + 0.5, 2)
      }
    }
    context.globalAlpha = 1
  }

  function drawWave({ rect, gap, swing, traceShift, traceColor }: Pose) {
    if (!context || gap.width < 2) return
    context.strokeStyle = `rgb(${traceColor.map((part) => part * 255).join(' ')})`
    context.lineWidth = 1.5
    context.beginPath()
    wave.forEach((value, i) => {
      const y = rect[1] + (i / (wave.length - 1)) * rect[3]
      context.lineTo(gap.center + (traceShift + value * swing * 0.2) * gap.width, y)
    })
    context.stroke()
  }

  return {
    setFabric(next) {
      fabric = next
    },
    setWave(values) {
      wave = Float32Array.from(values)
    },
    resize(width, height, ratio) {
      view = [width, height]
      canvas.width = Math.round(width * ratio)
      canvas.height = Math.round(height * ratio)
      context.setTransform(ratio, 0, 0, ratio, 0, 0)
    },
    draw(pose) {
      context.clearRect(0, 0, view[0], view[1])
      drawAnswers(pose)
      drawWave(pose)
    },
    isLost: () => false,
  }
}
