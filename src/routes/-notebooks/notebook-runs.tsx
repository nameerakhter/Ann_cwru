import type { Notebooks } from '@/lib/data'
import { percent } from '@/lib/utils'

type Run = Notebooks['notebooks'][number]['runs'][number]
type ComponentProps = { runs: Run[] }

export const DATA_SETS: Record<Run['data'], { name: string; note: string }> = {
  cwru47: {
    name: 'CWRU, 47 classes',
    note: 'One class for each recording: fault, size and motor load together.',
  },
  cwru: {
    name: 'CWRU, 4 classes',
    note: 'Normal, ball, inner and outer race. 0 hp and 0.007″ faults only.',
  },
  cwru48: {
    name: 'CWRU at 48 kHz',
    note: 'Fault recordings from the 48 kHz set.',
  },
  noiselab: {
    name: 'NoiseLab',
    note: 'A second test rig. No public copy or licence was found, so its data is not on this site.',
  },
}

export function NotebookRuns({ runs }: ComponentProps) {
  return (
    <ul className="grid content-start gap-y-2">
      {runs.map((run) => (
        <li
          key={run.model}
          className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1.5 sm:grid-cols-[15rem_1fr_3rem]"
        >
          <span>
            {run.model}
            <span className="block text-sm text-quiet">{DATA_SETS[run.data].name}</span>
          </span>
          <span
            aria-hidden
            className="relative h-px bg-line max-sm:order-last max-sm:col-span-2 max-sm:mb-3"
          >
            <span
              className="absolute left-0 -mt-px h-[3px] bg-thread"
              style={{ width: `${run.accuracy}%` }}
            />
          </span>
          <span className="text-right">{percent(run.accuracy)}</span>
        </li>
      ))}
    </ul>
  )
}
