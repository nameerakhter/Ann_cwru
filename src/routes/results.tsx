import { createFileRoute, Link } from '@tanstack/react-router'

import { fetchResults } from '@/lib/data'

import { Atlas } from './-results/atlas'
import { NoiseTable } from './-results/noise-table'
import { SplitChart } from './-results/split-chart'

export const Route = createFileRoute('/results')({
  loader: () => fetchResults(),
  component: ResultsPage,
})

function ResultsPage() {
  const results = Route.useLoaderData()
  return (
    <div className="px-4 pt-24 sm:px-10 sm:pt-32">
      <title>Results · Nineteen models</title>
      <div className="grid gap-x-16 gap-y-6 lg:grid-cols-[1fr_minmax(0,28rem)] lg:items-end">
        <h1 className="text-[clamp(4rem,10vw,10.5rem)]">The test decides the score</h1>
        <p className="text-lg/7">
          All nineteen models trained on the same recordings with the same recipe, three times each.
          Then each one took three tests. The first two ask for one of twelve conditions. The third
          asks for the fault kind on a bearing that was never in training.
        </p>
      </div>
      <SplitChart models={results.models} />
      <NoiseTable results={results} />
      <Atlas results={results} />
      <p className="mt-16 max-w-[60ch] text-lg/7">
        <Link to="/method" className="prose-link">
          The method page
        </Link>{' '}
        explains the split, the windows and the noise, and how to run all of it again.
      </p>
    </div>
  )
}
