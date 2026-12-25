import { Link } from '@tanstack/react-router'

import { StarIcon, StarLink } from '@/components/star-link'
import type { ModelResult } from '@/lib/data'
import { findModel } from '@/lib/models'
import { cn } from '@/lib/utils'

type ComponentProps = { models: ModelResult[] }

const NEXT = 'border-t border-line py-5 font-tall leading-none hover:bg-raised'
const TICKS = [100, 75, 50, 25, 0]

/** One thread per model. It hangs from the score on known bearings down to the score on new ones. */
export function Fall({ models }: ComponentProps) {
  const mean = (test: 'time' | 'newBearing') =>
    Math.round(models.reduce((sum, model) => sum + model[test].mean, 0) / models.length)
  const sorted = models.toSorted((a, b) => b.newBearing.mean - a.newBearing.mean)
  return (
    <section className="px-4 pt-28 sm:px-10 sm:pt-40" aria-labelledby="fall">
      <div className="grid gap-x-16 gap-y-6 lg:grid-cols-[auto_minmax(0,34rem)] lg:items-end lg:justify-between">
        <h2 id="fall" className="text-[clamp(3.5rem,9vw,9rem)]">
          Then show them
          <br />a new bearing
        </h2>
        <p className="text-lg/7">
          The cloth tests every model on bearings it trained on, later in time. The average score is{' '}
          {mean('time')} %. When all faulty bearings are new, it is {mean('newBearing')} %. Each
          thread hangs from the first score to the second.
        </p>
      </div>
      <div className="relative mt-14 ml-8 h-[26rem] sm:ml-12 sm:h-[34rem]">
        {TICKS.map((tick) => (
          <div
            key={tick}
            aria-hidden
            className="absolute inset-x-0 border-t border-line"
            style={{ top: `${100 - tick}%` }}
          >
            <span className="absolute -top-2.5 -left-8 text-sm text-quiet sm:-left-12">{tick}</span>
          </div>
        ))}
        <ul className="absolute inset-0 grid grid-cols-19">
          {sorted.map((model) => (
            <Hanging key={model.id} model={model} />
          ))}
        </ul>
      </div>
      <p aria-hidden className="mt-44 text-sm text-quiet sm:mt-48">
        Percent right. Top of the thread: later in time, twelve conditions. Diamond: new bearing,
        four fault kinds.
      </p>
      <nav aria-label="Next" className="mt-16 grid border-b border-line text-4xl sm:text-6xl">
        <NextLink to="/models">Open the swatch book of nineteen models</NextLink>
        <NextLink to="/results">Compare all scores</NextLink>
        <NextLink to="/notebooks">See the notebooks from 2024</NextLink>
        <NextLink to="/method">Read how it was measured</NextLink>
        <StarLink className={cn(NEXT, 'flex items-center gap-[0.3em]')}>
          Star it on GitHub
          <StarIcon className="size-[0.8em]" />
        </StarLink>
      </nav>
    </section>
  )
}

function Hanging({ model }: { model: ModelResult }) {
  const name = findModel(model.id)?.short
  const from = Math.max(model.time.mean, model.newBearing.mean)
  return (
    <li className="relative">
      <Link
        to="/models/$id"
        params={{ id: model.id }}
        className="group absolute inset-x-0 top-0 -bottom-40 hover:bg-raised"
        aria-label={`${name}: ${model.time.mean.toFixed(1)} percent later in time, ${model.newBearing.mean.toFixed(1)} percent on a new bearing`}
      >
        <span aria-hidden className="absolute inset-x-0 top-0 bottom-40">
          <span
            className="absolute left-1/2 -ml-px w-0.5 bg-thread sm:-ml-[1.5px] sm:w-[3px]"
            style={{ top: `${100 - from}%`, bottom: `${model.newBearing.mean}%` }}
          />
          <span
            className="absolute left-1/2 -mt-1.5 -ml-1.5 size-3 rotate-45 bg-chalk"
            style={{ top: `${100 - model.newBearing.mean}%` }}
          />
        </span>
        <span
          aria-hidden
          className="absolute bottom-0 left-1/2 h-36 -translate-x-1/2 text-xs whitespace-nowrap [writing-mode:vertical-rl] group-hover:underline sm:text-[0.9375rem]"
        >
          {name}
        </span>
      </Link>
    </li>
  )
}

type NextLinkProps = React.PropsWithChildren<{
  to: '/models' | '/results' | '/notebooks' | '/method'
}>

function NextLink({ to, children }: NextLinkProps) {
  return (
    <Link to={to} className={NEXT}>
      {children}
    </Link>
  )
}
