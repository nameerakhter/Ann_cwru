import { REPOSITORY_URL } from '@/lib/links'

type ComponentProps = React.PropsWithChildren<{ className?: string }>

/** Opens the repository, where GitHub has its own Star button. */
export function StarLink({ className, children }: ComponentProps) {
  return (
    <a className={className} href={REPOSITORY_URL} target="_blank" rel="noreferrer">
      {children}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  )
}

export function StarIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className}>
      <path
        d="m12 3 2.7 5.9 6.4.7-4.8 4.3 1.4 6.3L12 17l-5.7 3.2 1.4-6.3L2.9 9.6l6.4-.7Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="miter"
      />
    </svg>
  )
}
