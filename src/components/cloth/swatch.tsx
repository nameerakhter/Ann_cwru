import { useEffect, useRef } from 'react'

import type { ClothData, Condition } from '@/lib/data'
import { dyeOf, toRgb } from '@/lib/dye'
import { cn } from '@/lib/utils'

import { pickThreads, swatchFabric } from './fabric'
import { createFlatRenderer } from './flat'
import { createClothRenderer, type ClothRenderer, type Pose } from './renderer'

type ComponentProps = {
  cloth: ClothData
  conditions: Condition[]
  model: number
  /** Hanging swatches have folds. Flat ones line up with labels. */
  hanging?: boolean
  className?: string
}

const FRINGE = 22

/** The answers of one model: noise rises from the top row to the bottom row. */
export function Swatch({ cloth, conditions, model, hanging = false, className }: ComponentProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(
    function paintSwatch() {
      const canvas = canvasRef.current
      if (!canvas) return
      const paint = () => {
        const { clientWidth: width, clientHeight: height } = canvas
        const loom = sharedLoom(conditions)
        const context = canvas.getContext('2d')
        if (!loom || !context || width === 0) return
        const ratio = Math.min(window.devicePixelRatio, 2)
        const keep = pickThreads(cloth, width > 560 ? 5 : width > 230 ? 2 : 1)
        loom.renderer.setFabric(swatchFabric(cloth, keep, model))
        loom.renderer.resize(width, height, ratio)
        loom.renderer.draw(swatchPose(width, height, hanging, model))
        canvas.width = loom.canvas.width
        canvas.height = loom.canvas.height
        context.drawImage(loom.canvas, 0, 0)
      }
      const size = new ResizeObserver(paint)
      size.observe(canvas)
      return () => size.disconnect()
    },
    [cloth, conditions, model, hanging],
  )

  return <canvas ref={canvasRef} aria-hidden className={cn('block w-full', className)} />
}

/** Browsers limit the number of WebGL canvases, so all swatches use one and copy from it. */
let loom: { canvas: HTMLCanvasElement; renderer: ClothRenderer } | undefined

function sharedLoom(conditions: Condition[]) {
  if (loom && !loom.renderer.isLost()) return loom
  const colors = conditions.map((condition) => toRgb(dyeOf(condition)))
  for (const create of [createClothRenderer, createFlatRenderer]) {
    const canvas = document.createElement('canvas')
    const renderer = create(canvas, colors)
    if (renderer) return (loom = { canvas, renderer })
  }
  return undefined
}

function swatchPose(width: number, height: number, hanging: boolean, model: number): Pose {
  return {
    rect: [0, FRINGE, width, height - 2 * FRINGE],
    hang: [height * 0.5, width * 0.94, height * 0.78, Math.min(width * 0.06, 34)],
    drape: hanging ? 1 : 0,
    time: model * 7.3,
    level: 0,
    woven: 1,
    gap: { thread: 0, width: 0, center: 0 },
    focusRow: -1,
    traceShift: 0,
    swing: 0,
    traceColor: [1, 1, 1],
  }
}
