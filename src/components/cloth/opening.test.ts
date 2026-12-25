import { expect, test } from 'vite-plus/test'

import { openingAt, partedX, threadAt, type Rect } from './opening'

const RECT: Rect = [100, 50, 960, 400]
const THREADS = 240

test('a closed cloth maps positions straight to threads', () => {
  const closed = openingAt(RECT, THREADS, 10, 0)
  expect(threadAt(RECT, THREADS, closed, 100)).toBe(0)
  expect(threadAt(RECT, THREADS, closed, 102 + 4 * 120)).toBe(120)
  expect(threadAt(RECT, THREADS, closed, 5000)).toBe(239)
})

test.each([0, 3, 120, 236, 239])(
  'threads keep their order and their edge around thread %i',
  (thread) => {
    const gap = openingAt(RECT, THREADS, thread, 500)
    const positions = Array.from({ length: THREADS + 1 }, (_, u) => partedX(RECT, THREADS, gap, u))
    expect(gap.center - gap.width / 2).toBeGreaterThanOrEqual(RECT[0])
    expect(gap.center + gap.width / 2).toBeLessThanOrEqual(RECT[0] + RECT[2])
    for (let u = 1; u <= THREADS; u++) expect(positions[u]).toBeGreaterThanOrEqual(positions[u - 1])
  },
)

test('a click on a pressed thread finds that thread, and the opening keeps its own', () => {
  const gap = openingAt(RECT, THREADS, 120, 500)
  expect(threadAt(RECT, THREADS, gap, partedX(RECT, THREADS, gap, 200.5))).toBe(200)
  expect(threadAt(RECT, THREADS, gap, gap.center)).toBe(120)
})
