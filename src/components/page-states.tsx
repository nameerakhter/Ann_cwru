import { type ErrorComponentProps, Link, useRouter } from '@tanstack/react-router'

export function LoadError({ error, reset }: ErrorComponentProps) {
  const router = useRouter()
  function retry() {
    reset()
    void router.invalidate()
  }
  return (
    <div className="px-4 pt-36 sm:px-10">
      <h1 className="text-6xl sm:text-8xl">The data did not load</h1>
      <p className="mt-6 max-w-[50ch] text-lg text-quiet">
        {error instanceof Error ? error.message : 'The request failed'}. Check the connection.
      </p>
      <button
        type="button"
        onClick={retry}
        className="mt-8 h-12 cursor-pointer border border-quiet px-6 text-lg hover:bg-raised"
      >
        Try again
      </button>
    </div>
  )
}

export function Loading() {
  return (
    <p role="status" className="px-4 pt-36 font-tall text-4xl text-quiet sm:px-10">
      Loading the answers
    </p>
  )
}

export function NotFound() {
  return (
    <div className="px-4 pt-36 sm:px-10">
      <title>No page here · Nineteen models</title>
      <h1 className="text-6xl sm:text-8xl">No page here</h1>
      <Link to="/" className="prose-link mt-6 inline-block text-lg">
        Go to the cloth
      </Link>
    </div>
  )
}
