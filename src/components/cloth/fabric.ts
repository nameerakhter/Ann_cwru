import { answerAt, type ClothData } from '@/lib/data'

import type { Fabric } from './renderer'

/** Every model is a row. `keep` picks the threads, so a phone shows fewer. */
export function clothFabric(data: ClothData, keep: number[]) {
  return pack(data, keep, data.models.length, data.levels.length, (row, level) => [row, level])
}

/** One model. Every noise level is a row, the recording without noise on top. */
export function swatchFabric(data: ClothData, keep: number[], model: number) {
  return pack(data, keep, data.levels.length, 1, (row) => [model, row])
}

/** `perRecording` threads for each of the 48 recordings, out of the five in the file. */
export function pickThreads(data: ClothData, perRecording: 1 | 2 | 5) {
  const offsets = { 1: [2], 2: [1, 3], 5: [0, 1, 2, 3, 4] }[perRecording]
  return data.threads.map((_, i) => i).filter((i) => offsets.includes(i % 5))
}

function pack(
  data: ClothData,
  keep: number[],
  rows: number,
  levels: number,
  source: (row: number, level: number) => [model: number, level: number],
): Fabric {
  const answers = new Uint8Array(keep.length * (1 + rows * levels))
  keep.forEach((thread, i) => {
    answers[i] = data.threads[thread].condition
    for (let row = 0; row < rows; row++) {
      for (let level = 0; level < levels; level++) {
        const [model, noise] = source(row, level)
        const target = (1 + row + level * rows) * keep.length + i
        answers[target] = answerAt(data.answers[model][noise], thread)
      }
    }
  })
  return { threads: keep.length, rows, levels, answers }
}

/** The waveform of one thread, -1..1, with the noise that the models got at this level. */
export function noisyWave(
  data: ClothData,
  waves: Int8Array,
  noise: Int8Array,
  thread: number,
  level: number | null,
) {
  const samples = waves.length / data.threads.length
  const { peak, deviation, noiseOffset } = data.threads[thread]
  const wave = Float32Array.from(
    waves.subarray(thread * samples, (thread + 1) * samples),
    (value) => (value / 127) * peak,
  )
  if (level !== null) {
    const part = noise.subarray(noiseOffset, noiseOffset + samples)
    const mean = part.reduce((sum, value) => sum + value, 0) / samples
    const spread = Math.sqrt(part.reduce((sum, value) => sum + (value - mean) ** 2, 0) / samples)
    const scale = (deviation * 10 ** (-level / 20)) / spread
    part.forEach((value, i) => (wave[i] += value * scale))
  }
  const highest = wave.reduce((max, value) => Math.max(max, Math.abs(value)), 0)
  return wave.map((value) => value / highest)
}
