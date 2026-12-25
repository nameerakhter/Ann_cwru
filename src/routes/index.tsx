import { createFileRoute } from '@tanstack/react-router'

import { fetchCloth, fetchResults } from '@/lib/data'

import { Fall } from './-home/fall'
import { Loom } from './-loom/loom'

export const Route = createFileRoute('/')({
  loader: async () => {
    const [cloth, results] = await Promise.all([fetchCloth(), fetchResults()])
    return { cloth, results }
  },
  component: HomePage,
})

function HomePage() {
  const { cloth, results } = Route.useLoaderData()
  return (
    <>
      <title>One signal, nineteen answers</title>
      <Loom cloth={cloth} results={results} />
      <Fall models={results.models} />
    </>
  )
}
