import { KINDS } from '@/lib/data'
import { KIND_DYE, KIND_NAMES } from '@/lib/dye'
import { cn } from '@/lib/utils'

type ComponentProps = { className?: string }

export function KindLegend({ className }: ComponentProps) {
  return (
    <ul className={cn('flex flex-wrap gap-x-5 gap-y-1 text-xs sm:text-[0.9375rem]', className)}>
      {KINDS.map((kind) => (
        <li key={kind} className="flex items-center gap-1.5">
          <span aria-hidden className="size-3" style={{ background: KIND_DYE[kind] }} />
          {KIND_NAMES[kind]}
        </li>
      ))}
    </ul>
  )
}
