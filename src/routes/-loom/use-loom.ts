import { useEffect, useEffectEvent, useMemo, useRef, useState } from 'react'

import { clothFabric, pickThreads } from '@/components/cloth/fabric'
import { createFlatRenderer } from '@/components/cloth/flat'
import { createClothRenderer } from '@/components/cloth/renderer'
import { createStage, type Stage } from '@/components/cloth/stage'
import type { ClothData, Condition } from '@/lib/data'
import { dyeOf, toRgb } from '@/lib/dye'

import { loomLayout } from './layout'
import { drapeAt, noiseAt, stepAt, type StepId } from './steps'

const MAX_RATIO = 2
/** After this many lost graphics contexts, the cloth is drawn flat without WebGL. */
const WEBGL_ATTEMPTS = 2

/** Connects the canvas to the size of the screen and to the scroll position. */
export function useLoom(cloth: ClothData, conditions: Condition[], onStep: (step: StepId) => void) {
  const sectionRef = useRef<HTMLElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [stage, setStage] = useState<Stage | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [step, setStep] = useState<StepId>('title')
  const [scrollLevel, setScrollLevel] = useState(0)
  const [layout, setLayout] = useState(() => loomLayout(window.innerWidth, window.innerHeight))
  const keep = useMemo(() => pickThreads(cloth, layout.perRecording), [cloth, layout.perRecording])

  const followScroll = useEffectEvent(() => {
    const section = sectionRef.current
    if (!section) return
    const screens = -section.getBoundingClientRect().top / window.innerHeight
    const next = stepAt(screens)
    if (next !== step) onStep(next)
    setStep(next)
    stage?.aim({ drape: drapeAt(screens) })
    if (next !== 'noise') return
    const level = noiseAt(screens, cloth.levels.length)
    stage?.aim({ level })
    setScrollLevel(Math.round(level))
  })

  useEffect(
    function runStage() {
      const canvas = canvasRef.current
      if (!canvas) return
      const colors = conditions.map((condition) => toRgb(dyeOf(condition)))
      const renderer =
        (attempt < WEBGL_ATTEMPTS && createClothRenderer(canvas, colors)) ||
        createFlatRenderer(canvas, colors)
      // A canvas that had a WebGL context cannot draw in 2D, so the next attempt gets a new one.
      const startAgain = () => setAttempt((count) => count + 1)
      if (!renderer) {
        if (attempt < WEBGL_ATTEMPTS) startAgain()
        return
      }
      canvas.addEventListener('webglcontextlost', startAgain)
      const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      const stage = createStage(renderer, still)
      setStage(stage)
      let perRecording = 0

      function fit() {
        if (!canvas || !renderer) return
        const { clientWidth: width, clientHeight: height } = canvas
        const next = loomLayout(width, height)
        const threads = pickThreads(cloth, next.perRecording)
        renderer.resize(width, height, Math.min(window.devicePixelRatio, MAX_RATIO))
        if (next.perRecording !== perRecording) renderer.setFabric(clothFabric(cloth, threads))
        perRecording = next.perRecording
        stage.layout(next, next.gap, threads.length)
        setLayout(next)
      }

      const size = new ResizeObserver(fit)
      size.observe(canvas)
      const sight = new IntersectionObserver(([entry]) => stage.setVisible(entry.isIntersecting))
      sight.observe(canvas)
      return () => {
        size.disconnect()
        sight.disconnect()
        canvas.removeEventListener('webglcontextlost', startAgain)
        setStage(null)
        stage.stop()
      }
    },
    [cloth, conditions, attempt],
  )

  useEffect(
    function followPage() {
      const onScroll = () => followScroll()
      window.addEventListener('scroll', onScroll, { passive: true })
      onScroll()
      return () => window.removeEventListener('scroll', onScroll)
    },
    [stage],
  )

  return { sectionRef, canvasRef, attempt, stage, step, scrollLevel, layout, keep }
}
