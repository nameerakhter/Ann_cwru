import { levelName } from '@/lib/utils'

import type { StepId } from './steps'

type ComponentProps = { step: StepId; level: number | null; compact: boolean }

export function Captions({ step, level, compact }: ComponentProps) {
  return (
    <>
      <div
        data-active={step === 'title'}
        className="pointer-events-none absolute inset-x-4 bottom-6 opacity-0 transition-opacity duration-300 data-[active=true]:opacity-100 sm:inset-x-10 sm:bottom-10"
      >
        <h1 className="text-[clamp(4.5rem,23vw,8rem)] leading-[0.84] lg:text-[min(9.4vw,30svh)] lg:whitespace-nowrap">
          One signal, <span className="max-lg:block">nineteen answers</span>
        </h1>
        <p className="mt-5 max-w-[54rem] text-lg/6.5 lg:mt-4 lg:text-xl/7">
          In 2024 Muhammad Nameer Akhtar built nineteen models that listen for bearing faults in
          vibration. This cloth is woven from their answers to the same recordings.{' '}
          <a
            href="#pull"
            tabIndex={step === 'title' ? 0 : -1}
            className="pointer-events-auto prose-link"
          >
            Pull a thread yourself
          </a>
          .
        </p>
      </div>
      <Caption active={step === 'read'} title="Read it like cloth">
        Each vertical thread is one vibration window, dyed by the true condition of the bearing.
        Each row is a model, woven in the colour of its answer. A right answer matches its thread. A
        wrong one floats on top in another colour.
      </Caption>
      <Caption active={step === 'pull'} title="Pull one thread">
        This is what a thread is: 1,024 samples, 85 milliseconds of vibration. The models split over
        this window more than over any other in the cloth.
      </Caption>
      <Caption
        active={step === 'noise'}
        title={level === null ? 'Now add noise' : `Noise at ${levelName(level)}`}
      >
        {compact
          ? 'The same windows with white noise. At 0 dB it is as strong as the signal. The scores at the right count every test window.'
          : 'The same windows, with white noise mixed in. At 0 dB the noise is as strong as the signal. The rows come apart at different times. The scores at the right count all 1,662 test windows.'}
      </Caption>
      <Caption active={step === 'free'} title="Your turn">
        {compact ? 'Tap' : 'Click'} the cloth to pull a thread. Change the noise. Choose a model
        name to see how that model works.
      </Caption>
    </>
  )
}

type CaptionProps = React.PropsWithChildren<{ active: boolean; title: string }>

function Caption({ active, title, children }: CaptionProps) {
  return (
    <div
      data-active={active}
      className="pointer-events-none absolute inset-x-4 top-20 grid gap-x-12 gap-y-3 opacity-0 transition-opacity duration-300 data-[active=true]:opacity-100 sm:inset-x-10 lg:top-24 lg:grid-cols-[auto_minmax(0,38rem)] lg:items-end lg:justify-between"
    >
      <h2 className="text-[clamp(3rem,7.6vw,7.5rem)]">{title}</h2>
      <p className="text-[0.9375rem]/5.5 sm:text-lg/7 lg:text-base/6 xl:text-lg/7">{children}</p>
    </div>
  )
}
