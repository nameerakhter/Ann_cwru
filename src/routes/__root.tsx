import { createRootRoute, Link, Outlet } from '@tanstack/react-router'

import { NotFound } from '@/components/page-states'
import { CWRU_URL, REPOSITORY_URL } from '@/lib/links'

export const Route = createRootRoute({ component: RootLayout, notFoundComponent: NotFound })

const NAV = [
  { to: '/models', label: 'Models' },
  { to: '/results', label: 'Results' },
  { to: '/notebooks', label: 'Notebooks' },
  { to: '/method', label: 'Method' },
] as const

function RootLayout() {
  return (
    <>
      <header className="sticky top-0 z-40 -mb-14 bg-ground sm:-mb-16">
        <div className="flex h-14 items-center justify-between gap-4 px-4 sm:h-16 sm:px-10">
          <Link to="/" className="font-tall text-xl leading-none sm:text-2xl">
            <span className="max-sm:sr-only">Nineteen models</span>
            <span className="sm:hidden" aria-hidden>
              19
            </span>
          </Link>
          <nav aria-label="Main" className="flex gap-4 text-[0.9375rem] sm:gap-8 sm:text-base">
            {NAV.map(({ to, label }) => (
              <Link
                key={to}
                to={to}
                className="py-2 underline-offset-8 hover:underline aria-[current=page]:underline"
              >
                {label}
              </Link>
            ))}
          </nav>
        </div>
      </header>
      <main>
        <Outlet />
      </main>
      <footer className="mt-28 border-t border-line px-4 py-8 text-[0.9375rem] text-quiet sm:mt-40 sm:px-10">
        <div className="flex flex-wrap justify-between gap-x-12 gap-y-3">
          <p>
            Research by Muhammad Nameer Akhtar. Recordings by the{' '}
            <a className="prose-link" href={CWRU_URL}>
              Case Western Reserve University Bearing Data Center
            </a>
            .
          </p>
          <a className="prose-link" href={REPOSITORY_URL}>
            Source code
          </a>
        </div>
      </footer>
    </>
  )
}
