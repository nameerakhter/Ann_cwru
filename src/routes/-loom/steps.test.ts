import { expect, test } from 'vite-plus/test'

import type { ClothData } from '@/lib/data'

import { drapeAt, mostDisputed, noiseAt, SCREENS, stepAt } from './steps'

test('steps follow the scroll in order', () => {
  const order = [0, 0.8, 2, 3.5, SCREENS - 1].map(stepAt)
  expect(order).toEqual(['title', 'read', 'pull', 'noise', 'free'])
})

test('the cloth is flat before the first reading step', () => {
  expect(drapeAt(0)).toBe(1)
  expect(drapeAt(0.9)).toBe(0)
})

test('noise covers all levels before the last step', () => {
  expect(noiseAt(3, 8)).toBe(0)
  expect(noiseAt(4.7, 8)).toBe(7)
})

test('the example thread is the one with the most different answers', () => {
  const thread = { condition: 0, load: 0, peak: 1, deviation: 1, noiseOffset: 0 }
  const cloth: ClothData = {
    models: ['x', 'y', 'z'],
    levels: [null],
    threads: [thread, thread, thread],
    answers: [['aba'], ['abb'], ['aac']],
  }
  expect(mostDisputed(cloth, [0, 1, 2])).toBe(2)
})
