import { readFileSync } from 'node:fs'
import { expect, test } from 'vite-plus/test'

import { resultsSchema } from '@/lib/data'

/** The sentences on the site that name a result, checked against the exported file. */
const { models, levels } = resultsSchema.parse(
  JSON.parse(readFileSync('public/data/results.json', 'utf8')),
)
const score = (id: string) => models.find((model) => model.id === id)!
const average = (pick: (model: (typeof models)[number]) => number) =>
  models.reduce((sum, model) => sum + pick(model), 0) / models.length

test('the spectrogram CNN is right later in time and falls to 60 % on a new bearing', () => {
  expect(score('image-cnn').time.min).toBe(100)
  expect(Math.round(score('image-cnn').newBearing.mean)).toBe(60)
})

test('random filters with an SVM have the best score on a new bearing', () => {
  const best = models.toSorted((a, b) => b.newBearing.mean - a.newBearing.mean)[0]
  expect(best.id).toBe('joined-svm')
  expect(Math.round(best.newBearing.mean)).toBe(69)
})

test('shuffled windows change the average by less than one point', () => {
  expect(Math.abs(average((m) => m.time.mean) - average((m) => m.shuffled.mean))).toBeLessThan(1)
})

test('only two models pass 60 % when noise is as strong as the signal', () => {
  const zero = levels.indexOf(0)
  const strong = models.filter((model) => model.noise[zero] > 60)
  expect(strong.map((model) => model.id).toSorted()).toEqual(['ann', 'multiscale'])
  expect(Math.round(score('multiscale').noise[zero])).toBe(82)
  expect(Math.round(score('ann').noise[zero])).toBe(79)
})
