import { smoothstep } from '@/components/cloth/opening'
import { answerAt, type ClothData } from '@/lib/data'

/** Height of the scroll section, in screens. The cloth stays in place while it passes. */
export const SCREENS = 6.4

export type StepId = 'title' | 'read' | 'pull' | 'noise' | 'free'

const STARTS: [StepId, number][] = [
  ['free', 5],
  ['noise', 3],
  ['pull', 1.9],
  ['read', 0.75],
  ['title', 0],
]
export const FREE_START = STARTS[0][1]

export function stepAt(screens: number): StepId {
  return STARTS.find(([, start]) => screens >= start)?.[0] ?? 'title'
}

export function drapeAt(screens: number) {
  return 1 - smoothstep((screens - 0.06) / 0.8)
}

/** Noise rises with the scroll during its step, and it holds at both ends. */
export function noiseAt(screens: number, levels: number) {
  const share = (screens - 3.25) / 1.35
  return Math.min(Math.max(share, 0), 1) * (levels - 1)
}

/** The kept thread with the most different answers. */
export function mostDisputed(cloth: ClothData, keep: number[]) {
  const disputes = keep.map((thread) => {
    const answers = cloth.answers.map((levels) => answerAt(levels[0], thread))
    const wrong = answers.filter((answer) => answer !== cloth.threads[thread].condition).length
    return new Set(answers).size * 100 + wrong
  })
  return disputes.indexOf(Math.max(...disputes))
}
