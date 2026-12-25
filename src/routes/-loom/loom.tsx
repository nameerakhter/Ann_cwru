import { useEffect, useState } from 'react'

import { noisyWave } from '@/components/cloth/fabric'
import { threadAt } from '@/components/cloth/opening'
import { fetchNoise, fetchWaves, type ClothData, type Results } from '@/lib/data'
import { dyeOf, toRgb } from '@/lib/dye'

import { Captions } from './captions'
import { ColumnLabels, RowLabels, RowScores } from './labels'
import { LoomControls } from './loom-controls'
import { FREE_START, mostDisputed, SCREENS } from './steps'
import { ThreadAnswers } from './thread-answers'
import { useLoom } from './use-loom'

type Signals = { waves: Int8Array; noise: Int8Array }
type ComponentProps = { cloth: ClothData; results: Results }

/** One cloth on the screen while the page scrolls: hanging, flat, parted, with noise, free. */
export function Loom({ cloth, results }: ComponentProps) {
  const [signals, setSignals] = useState<Signals | null>(null)
  const { sectionRef, canvasRef, attempt, stage, step, scrollLevel, layout, keep } = useLoom(
    cloth,
    results.conditions,
    (next) => next !== 'title' && loadSignals(),
  )
  const [chosen, setChosen] = useState<number | null>(null)
  const [freeLevel, setFreeLevel] = useState(0)
  const [waveFailed, setWaveFailed] = useState(false)

  const example = mostDisputed(cloth, keep)
  const open = { title: null, read: null, pull: example, noise: null, free: chosen }[step]
  const level = { title: 0, read: 0, pull: 0, noise: scrollLevel, free: freeLevel }[step]
  const isFlat = step !== 'title'

  useEffect(
    function moveCloth() {
      stage?.aim({ thread: open })
      if (step !== 'noise') stage?.aim({ level })
    },
    [stage, open, level, step],
  )

  useEffect(
    function drawWaveform() {
      if (open === null || !signals) return
      const thread = keep[open]
      const wave = noisyWave(cloth, signals.waves, signals.noise, thread, cloth.levels[level])
      const color = dyeOf(results.conditions[cloth.threads[thread].condition])
      stage?.setTrace(wave, toRgb(color))
    },
    [stage, cloth, results, keep, open, level, signals],
  )

  /** The waveforms are the largest file, so they wait until the visitor scrolls. */
  function loadSignals() {
    if (signals) return
    setWaveFailed(false)
    Promise.all([fetchWaves(), fetchNoise()]).then(
      ([waves, noise]) => setSignals({ waves, noise }),
      () => setWaveFailed(true),
    )
  }

  function pull(event: React.PointerEvent<HTMLElement>) {
    if (step !== 'free' || !stage) return
    const { left } = event.currentTarget.getBoundingClientRect()
    const x = event.clientX - left
    setChosen(threadAt(layout.rect, keep.length, stage.gap(), x))
  }

  const [left, top, width, height] = layout.rect
  return (
    <section
      ref={sectionRef}
      className="relative"
      style={{ height: `${SCREENS * 100}lvh` }}
      aria-label="The cloth"
    >
      <div id="pull" className="absolute" style={{ top: `${(FREE_START + 0.1) * 100}lvh` }} />
      <div className="sticky top-0 h-dvh overflow-hidden">
        <canvas
          key={attempt}
          ref={canvasRef}
          className="absolute inset-0 size-full"
          role="img"
          aria-label="Cloth of 19 rows, one per model, and one column per recording window. The table on the results page holds the same data as numbers."
        />
        <Captions step={step} level={cloth.levels[level]} compact={layout.compact} />
        <div
          className="transition-opacity duration-300 data-[hidden=true]:pointer-events-none data-[hidden=true]:opacity-0"
          data-hidden={!isFlat}
          inert={!isFlat}
        >
          <div
            className="absolute cursor-pointer data-[idle=true]:cursor-default"
            data-idle={step !== 'free'}
            style={{ left: 0, top, width: left + width, height }}
            onPointerUp={pull}
          />
          <RowLabels
            layout={layout}
            models={cloth.models}
            hidden={open !== null && !layout.compact}
            stage={stage}
          />
          <RowScores layout={layout} models={results.models} level={level} />
          <ColumnLabels layout={layout} conditions={results.conditions} hidden={open !== null} />
          <ThreadAnswers
            layout={layout}
            cloth={cloth}
            conditions={results.conditions}
            keep={keep}
            thread={open ?? example}
            hidden={open === null}
            level={level}
            waveFailed={waveFailed}
            onRetry={loadSignals}
          />
          <LoomControls
            layout={layout}
            active={step === 'free'}
            threads={keep.length}
            chosen={chosen}
            levels={cloth.levels}
            level={freeLevel}
            onChoose={setChosen}
            onLevel={setFreeLevel}
          />
        </div>
      </div>
    </section>
  )
}
