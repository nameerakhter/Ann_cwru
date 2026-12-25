import { createFileRoute } from '@tanstack/react-router'

import { fetchNotebooks, fetchResults } from '@/lib/data'
import { NOTEBOOKS_URL } from '@/lib/links'

import { FirstAtlas } from './-notebooks/first-atlas'
import { DATA_SETS, NotebookRuns } from './-notebooks/notebook-runs'

export const Route = createFileRoute('/notebooks')({
  loader: async () => {
    const [notebooks, results] = await Promise.all([fetchNotebooks(), fetchResults()])
    return { ...notebooks, conditions: results.conditions }
  },
  component: NotebooksPage,
})

const DATE = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long' })

function NotebooksPage() {
  const { notebooks, atlas, conditions } = Route.useLoaderData()
  return (
    <div className="px-4 pt-24 sm:px-10 sm:pt-32">
      <title>Notebooks · Nineteen models</title>
      <div className="grid gap-x-16 gap-y-6 lg:grid-cols-[auto_minmax(0,36rem)] lg:items-end lg:justify-between">
        <h1 className="text-[clamp(4rem,11vw,10.5rem)]">Eight notebooks, 2024</h1>
        <p className="text-lg/7">
          Every model on this site started in one of these files. The scores here are the ones the
          notebooks printed at the time. They used different data sets and splits, so compare them
          only inside one data set, and never with the scores on the results page.
        </p>
      </div>
      <dl className="mt-14 grid gap-x-10 gap-y-5 sm:grid-cols-2 lg:grid-cols-4">
        {Object.values(DATA_SETS).map((data) => (
          <div key={data.name}>
            <dt className="font-semibold">{data.name}</dt>
            <dd className="mt-1 text-quiet">{data.note}</dd>
          </div>
        ))}
      </dl>
      <ol className="mt-16">
        {notebooks.map((notebook) => (
          <li
            key={notebook.file}
            className="grid gap-x-12 gap-y-4 border-t border-line py-8 lg:grid-cols-[22rem_1fr]"
          >
            <div>
              <h2 className="text-4xl">
                <time dateTime={notebook.added}>{DATE.format(new Date(notebook.added))}</time>
              </h2>
              <a
                className="prose-link mt-2 inline-block break-all"
                href={`${NOTEBOOKS_URL}/${notebook.file}`}
              >
                {notebook.file}
              </a>
            </div>
            <NotebookRuns runs={notebook.runs} />
          </li>
        ))}
      </ol>
      <FirstAtlas atlas={atlas} conditions={conditions} />
    </div>
  )
}
