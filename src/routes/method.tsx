import { createFileRoute } from '@tanstack/react-router'

import { CWRU_URL, NOTEBOOKS_URL, REPOSITORY_URL } from '@/lib/links'

import { SplitFigure } from './-method/split-figure'

export const Route = createFileRoute('/method')({ component: MethodPage })

const COMMANDS = `git clone ${REPOSITORY_URL}
cd Ann_cwru/research
uv sync
uv run python download.py
uv run python evaluate.py
uv run python export.py`

function MethodPage() {
  return (
    <div className="px-4 pt-24 sm:px-10 sm:pt-32">
      <title>Method · Nineteen models</title>
      <h1 className="text-[clamp(4rem,11vw,10.5rem)]">One recipe for all</h1>
      <SplitFigure />
      <div className="mt-28 grid gap-x-16 gap-y-14 text-lg/7 sm:mt-40 lg:grid-cols-2">
        <Topic title="The data">
          <p>
            Forty-eight recordings from the{' '}
            <a className="prose-link" href={CWRU_URL}>
              Case Western Reserve University Bearing Data Center
            </a>
            : the drive end accelerometer, twelve conditions, four motor loads. Outer race faults
            sit at 6 o’clock.
          </p>
          <p>
            The fault files run at 12,000 samples per second. The normal files run at 48,000, so
            they are resampled to 12,000 first. Each recording gives at most ten seconds.
          </p>
          <p>A window is 1,024 samples, or 85 milliseconds.</p>
        </Topic>
        <Topic title="The training">
          <p>
            Every network trains for 30 epochs with Adam, batches of 64, and a learning rate that
            falls from 0.001 to 0 along a cosine. All networks share these settings, and no run
            stopped early.
          </p>
          <p>
            Each score is the mean of three runs. For the first two tests a run has its own random
            seed. For the new bearing a run holds out its own fault size: 0.007″, 0.014″ or 0.021″.
          </p>
          <p>
            Seven models use filters that are never trained, as in the 2024 notebooks. Only the
            classifier after them learns.
          </p>
        </Topic>
        <Topic title="The noise">
          <p>
            White noise is added to the test windows only. Its strength follows each window: at 10
            dB the signal has ten times the power of the noise, at 0 dB they are equal, at −10 dB
            the noise has ten times the power.
          </p>
          <p>The waveforms on the home page use the same noise values as the test.</p>
        </Topic>
        <Topic title="What changed since 2024">
          <p>
            The architectures come from the{' '}
            <a className="prose-link" href={`${NOTEBOOKS_URL}/README.md`}>
              original files
            </a>
            , which are kept unchanged. They were written again in PyTorch with Keras starting
            weights, twelve outputs, and the shared recipe above.
          </p>
          <p>
            The notebooks saved each spectrogram as a coloured picture. Here the models read the 64
            × 64 values directly. The feature reduction before the hand-made feature network is
            fitted on 1,500 training windows to keep it fast.
          </p>
        </Topic>
        <Topic title="Limits">
          <p>
            CWRU cut its faults into the bearings with a spark, which is not how bearings wear. The
            set has one normal bearing. In the new bearing test its recordings are therefore split
            in time, while every faulty bearing is new.
          </p>
          <p>
            In that test the fault size is new as well as the bearing. The two effects cannot be
            separated here. The score is the mean of the four kinds, so a blind guess gives 25 %.
          </p>
          <p>
            One shared recipe is fair, but it is not the best recipe for each model. A tuned model
            can score higher.
          </p>
        </Topic>
        <Topic title="Run it again">
          <p>
            You need git and uv. On a Mac, XGBoost also needs <code>brew install libomp</code>. The
            download is public CWRU data.
          </p>
          <pre
            tabIndex={0}
            className="overflow-x-auto border-l-2 border-quiet bg-raised p-4 text-[0.9375rem]/7"
          >
            <code>{COMMANDS}</code>
          </pre>
          <p>
            Every number on this site comes from those files.{' '}
            <a className="prose-link" href={REPOSITORY_URL}>
              Read the code
            </a>
            .
          </p>
        </Topic>
      </div>
    </div>
  )
}

function Topic({ title, children }: React.PropsWithChildren<{ title: string }>) {
  return (
    <section>
      <h2 className="text-4xl sm:text-5xl">{title}</h2>
      <div className="mt-4 grid max-w-[60ch] gap-4">{children}</div>
    </section>
  )
}
