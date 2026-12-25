import { createFileRoute, Link } from '@tanstack/react-router'

import { Swatch } from '@/components/cloth/swatch'
import { KindLegend } from '@/components/kind-legend'
import { fetchCloth, fetchResults } from '@/lib/data'
import { FAMILIES } from '@/lib/models'
import { cn, percent } from '@/lib/utils'

export const Route = createFileRoute('/models/')({
  loader: async () => {
    const [cloth, results] = await Promise.all([fetchCloth(), fetchResults()])
    return { cloth, results }
  },
  component: ModelsPage,
})

function ModelsPage() {
  const { cloth, results } = Route.useLoaderData()
  return (
    <div className="px-4 pt-24 sm:px-10 sm:pt-32">
      <title>Models · Nineteen models</title>
      <div className="grid gap-x-16 gap-y-6 lg:grid-cols-[1fr_minmax(0,28rem)] lg:items-end">
        <h1 className="text-[clamp(4rem,11vw,10.5rem)]">The swatch book</h1>
        <div className="text-lg/7">
          <p>
            One swatch per model, all from the same threads. The top row is the recording as it is.
            Every row below has more noise, down to noise ten times as strong as the signal in
            power.
          </p>
          <KindLegend className="mt-4" />
        </div>
      </div>
      {FAMILIES.map((family) => (
        <section
          key={family.name}
          className="mt-16 grid gap-x-12 gap-y-6 border-t border-line pt-6 sm:mt-24 lg:grid-cols-[17rem_1fr]"
        >
          <div>
            <h2 className="text-5xl">{family.name}</h2>
            <p className="mt-3 text-base/6 text-quiet">{family.note}</p>
          </div>
          <ul
            className={cn(
              'grid gap-x-8 gap-y-12',
              family.models.length > 1 && 'sm:grid-cols-2',
              family.models.length % 3 === 0 && 'xl:grid-cols-3',
            )}
          >
            {family.models.map((model) => {
              const index = cloth.models.indexOf(model.id)
              return (
                <li key={model.id}>
                  <Link to="/models/$id" params={{ id: model.id }} className="group block">
                    <Swatch
                      cloth={cloth}
                      conditions={results.conditions}
                      model={index}
                      hanging
                      className="h-64 transition-transform duration-300 ease-out group-hover:-translate-y-1.5"
                    />
                    <span className="mt-2 flex items-baseline justify-between gap-4">
                      <span className="font-tall text-[1.75rem] leading-none underline-offset-4 group-hover:underline">
                        {model.name}
                      </span>
                      <span className="text-quiet">
                        {percent(results.models[index].time.mean)}&nbsp;%
                      </span>
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </div>
  )
}
