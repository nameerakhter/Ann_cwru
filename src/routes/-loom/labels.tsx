import { Link } from '@tanstack/react-router'
import { memo } from 'react'

import type { Stage } from '@/components/cloth/stage'
import { ConditionScale } from '@/components/condition-scale'
import { KindLegend } from '@/components/kind-legend'
import type { Condition, ModelResult } from '@/lib/data'
import { findModel } from '@/lib/models'
import { percent } from '@/lib/utils'

import type { LoomLayout } from './layout'

type RowLabelsProps = {
  layout: LoomLayout
  models: string[]
  hidden: boolean
  stage: Stage | null
}

/** These two do not change with the noise level, so the scroll through the noise skips them. */
export const RowLabels = memo(ModelNames)
export const ColumnLabels = memo(ConditionNames)

function ModelNames({ layout, models, hidden, stage }: RowLabelsProps) {
  const onFocus = (focusRow: number) => stage?.aim({ focusRow })
  const [left, top, , height] = layout.rect
  return (
    <ul
      inert={hidden}
      className="absolute flex flex-col transition-opacity duration-200 inert:opacity-0"
      style={{
        left: layout.compact ? 4 : left - 184,
        top,
        height,
        width: layout.compact ? left - 16 : 168,
      }}
      onPointerLeave={() => onFocus(-1)}
    >
      {models.map((id, row) => (
        <li key={id} className="min-h-0 flex-1">
          <Link
            to="/models/$id"
            params={{ id }}
            className="flex h-full items-center justify-end text-right text-xs leading-none whitespace-nowrap hover:text-chalk sm:text-[0.9375rem]"
            onPointerEnter={(event) => event.pointerType === 'mouse' && onFocus(row)}
            onFocus={() => onFocus(row)}
            onBlur={() => onFocus(-1)}
          >
            {findModel(id)?.short}
          </Link>
        </li>
      ))}
    </ul>
  )
}

type RowScoresProps = { layout: LoomLayout; models: ModelResult[]; level: number }

/** Accuracy over all test windows at this noise level, mean of the training runs. */
export function RowScores({ layout, models, level }: RowScoresProps) {
  const [left, top, width, height] = layout.rect
  return (
    <div className="absolute" style={{ left: left + width + (width < 400 ? 6 : 14), top, height }}>
      <p className="absolute bottom-full left-0 mb-7 text-xs whitespace-nowrap text-quiet max-sm:right-0 max-sm:left-auto">
        % right
      </p>
      <ul className="flex h-full flex-col">
        {models.map((model) => (
          <li
            key={model.id}
            className="flex min-h-0 flex-1 items-center text-xs leading-none sm:text-[0.9375rem]"
          >
            {percent(model.noise[level])}
          </li>
        ))}
      </ul>
    </div>
  )
}

type ColumnLabelsProps = { layout: LoomLayout; conditions: Condition[]; hidden: boolean }

/** The phone has no room for a name under each column, so it gets a legend. */
function ConditionNames({ layout, conditions, hidden }: ColumnLabelsProps) {
  const [left, top, width, height] = layout.rect
  return (
    <div
      className="absolute transition-opacity duration-200 data-[hidden=true]:opacity-0"
      data-hidden={hidden}
      style={{
        top: top + height + (layout.compact && width > 400 ? 44 : 28),
        left: layout.compact ? 16 : left,
        width: layout.compact ? undefined : width,
        right: layout.compact ? 16 : undefined,
      }}
    >
      {layout.compact ? (
        <KindLegend className="justify-between gap-x-2" />
      ) : (
        <ConditionScale conditions={conditions} />
      )}
    </div>
  )
}
