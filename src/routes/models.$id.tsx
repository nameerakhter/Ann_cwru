import { createFileRoute, Link, notFound } from '@tanstack/react-router'

import { Swatch } from '@/components/cloth/swatch'
import { ConditionScale } from '@/components/condition-scale'
import { fetchCloth, fetchInputs, fetchResults } from '@/lib/data'
import { findModel, MODELS } from '@/lib/models'
import { NOTEBOOKS_URL } from '@/lib/links'
import { levelName, percent } from '@/lib/utils'

import { InputFigure } from './-models/input-figure'
import { Mistakes } from './-models/mistakes'
import { SplitScores } from './-models/split-scores'

export const Route = createFileRoute('/models/$id')({
  loader: async ({ params }) => {
    const model = findModel(params.id)
    if (!model) throw notFound()
    const [cloth, results, inputs] = await Promise.all([
      fetchCloth(),
      fetchResults(),
      fetchInputs(),
    ])
    const result = results.models.find(({ id }) => id === params.id)
    if (!result) throw notFound()
    return { model, cloth, results, result, inputs }
  },
  component: ModelPage,
})

function ModelPage() {
  const { model, cloth, results, result, inputs } = Route.useLoaderData()
  const index = MODELS.indexOf(model)
  const previous = MODELS.at(index - 1)
  const next = MODELS[(index + 1) % MODELS.length]
  return (
    <article className="px-4 pt-24 sm:px-10 sm:pt-32">
      <title>{`${model.name} · Nineteen models`}</title>
      <div className="grid gap-x-16 gap-y-5 lg:grid-cols-[auto_minmax(20rem,34rem)] lg:items-end lg:justify-between">
        <h1 className="text-[clamp(3.75rem,9vw,9rem)]">{model.name}</h1>
        <p className="text-xl/8">{model.idea}</p>
      </div>

      <figure className="mt-12">
        <div className="grid grid-cols-[auto_1fr_auto] gap-x-3 sm:gap-x-4">
          <ol
            className="flex flex-col py-[22px] text-right text-xs sm:text-[0.9375rem]"
            aria-label="Noise level"
          >
            {results.levels.map((level) => (
              <li key={level} className="flex flex-1 items-center justify-end">
                {level === null ? 'No noise' : levelName(level)}
              </li>
            ))}
          </ol>
          <Swatch
            cloth={cloth}
            conditions={results.conditions}
            model={cloth.models.indexOf(model.id)}
            className="h-[clamp(20rem,44vh,30rem)]"
          />
          <ol
            className="flex flex-col py-[22px] text-xs sm:text-[0.9375rem]"
            aria-label="Percent right"
          >
            {result.noise.map((score, level) => (
              <li key={results.levels[level]} className="flex flex-1 items-center">
                {percent(score)}&nbsp;%
              </li>
            ))}
          </ol>
          <ConditionScale conditions={results.conditions} className="col-start-2 mt-1" />
        </div>
        <figcaption className="mt-5 max-w-[60ch] text-quiet">
          Threads are test windows, rows are noise levels. The scores count all{' '}
          {results.testWindows.toLocaleString('en')} test windows, mean of {results.seeds} training
          runs. The cloth shows the first run.
        </figcaption>
      </figure>

      <InputFigure reads={model.reads} inputs={inputs} conditions={results.conditions} />

      <section className="mt-24 grid gap-x-12 gap-y-6 lg:grid-cols-[17rem_1fr]">
        <h2 className="text-5xl">From window to answer</h2>
        <ol className="flex flex-wrap items-center gap-y-3 text-lg">
          {model.steps.map((step, i) => (
            <li key={step} className="flex items-center">
              {i > 0 && <span aria-hidden className="mx-3 h-0.5 w-6 bg-line sm:w-10" />}
              <span className="border border-line px-3 py-1.5">{step}</span>
            </li>
          ))}
        </ol>
      </section>

      <SplitScores result={result} />
      <Mistakes result={result} conditions={results.conditions} />

      <p className="mt-16 max-w-[60ch] text-quiet lg:ml-[20rem]">
        The architecture comes from{' '}
        <a className="prose-link" href={`${NOTEBOOKS_URL}/${model.notebook}`}>
          {model.notebook}
        </a>
        . The numbers on this page come from training it again, under the{' '}
        <Link to="/method" className="prose-link">
          protocol that all nineteen share
        </Link>
        .
      </p>

      <nav
        aria-label="Other models"
        className="mt-20 flex justify-between gap-6 border-t border-line pt-6"
      >
        {previous && (
          <Link
            to="/models/$id"
            params={{ id: previous.id }}
            className="font-tall text-2xl hover:underline sm:text-4xl"
          >
            ← {previous.name}
          </Link>
        )}
        <Link
          to="/models/$id"
          params={{ id: next.id }}
          className="text-right font-tall text-2xl hover:underline sm:text-4xl"
        >
          {next.name} →
        </Link>
      </nav>
    </article>
  )
}
