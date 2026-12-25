import { levelName } from '@/lib/utils'

import type { LoomLayout } from './layout'

type ComponentProps = {
  layout: LoomLayout
  active: boolean
  threads: number
  chosen: number | null
  levels: (number | null)[]
  level: number
  onChoose: (thread: number | null) => void
  onLevel: (level: number) => void
}

export function LoomControls(props: ComponentProps) {
  const { layout, active, threads, chosen, levels, level, onChoose, onLevel } = props
  return (
    <div
      inert={!active}
      data-active={active}
      className="absolute inset-x-4 bottom-3 grid grid-cols-2 items-end gap-x-5 opacity-0 transition-opacity duration-300 data-[active=true]:opacity-100 sm:inset-x-10 sm:bottom-5 sm:grid-cols-[1fr_1fr_auto] sm:gap-x-12"
    >
      <label className="text-xs sm:text-[0.9375rem]">
        <span className="flex justify-between gap-3">
          Thread
          <output className="text-quiet">
            {chosen === null ? 'closed' : `${chosen + 1} of ${threads}`}
          </output>
        </span>
        <input
          type="range"
          className="shuttle"
          min={0}
          max={threads - 1}
          value={chosen ?? 0}
          onChange={(event) => onChoose(event.target.valueAsNumber)}
        />
      </label>
      <label className="text-xs sm:text-[0.9375rem]">
        <span className="flex justify-between gap-3">
          Noise
          <output className="whitespace-nowrap text-quiet">{levelName(levels[level])}</output>
        </span>
        <input
          type="range"
          className="shuttle"
          min={0}
          max={levels.length - 1}
          value={level}
          aria-valuetext={levelName(levels[level])}
          onChange={(event) => onLevel(event.target.valueAsNumber)}
        />
      </label>
      {!layout.compact && (
        <button
          type="button"
          disabled={chosen === null}
          onClick={() => onChoose(null)}
          className="h-10 cursor-pointer border border-line px-4 text-[0.9375rem] enabled:hover:bg-raised disabled:cursor-default disabled:text-quiet"
        >
          Close the cloth
        </button>
      )}
    </div>
  )
}
