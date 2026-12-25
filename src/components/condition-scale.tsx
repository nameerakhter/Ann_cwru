import type { Condition } from '@/lib/data'
import { dyeOf, KIND_NAMES, sizeName } from '@/lib/dye'
import { cn } from '@/lib/utils'

type ComponentProps = { conditions: Condition[]; className?: string }

/** Names the 12 true conditions under a flat cloth, in thread order. */
export function ConditionScale({ conditions, className }: ComponentProps) {
  return (
    <ol
      aria-label="True condition of the threads, from left to right"
      className={cn('grid grid-cols-12 text-xs sm:text-[0.9375rem]', className)}
    >
      {conditions.map((condition, i) => {
        const isFirst = i === 0 || conditions[i - 1].kind !== condition.kind
        return (
          <li key={condition.id} className="border-t-2" style={{ borderColor: dyeOf(condition) }}>
            <span
              className={cn(
                'block h-6 pt-1.5 leading-none whitespace-nowrap',
                condition.size === 0 && 'max-lg:pt-6',
              )}
            >
              {isFirst && KIND_NAMES[condition.kind]}
            </span>
            <span className="text-quiet max-lg:sr-only">
              {condition.size > 0 && sizeName(condition.size)}
            </span>
          </li>
        )
      })}
    </ol>
  )
}
