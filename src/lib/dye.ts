import type { Condition, Kind } from './data'

/** Undyed thread for the normal bearing. One dye per fault, darker for a larger fault. */
const DYES: Record<Kind, Record<number, string>> = {
  normal: { 0: '#efe7d6' },
  ball: { 7: '#a5c6ff', 14: '#6b9bf2', 21: '#3f6fdc', 28: '#2c4db3' },
  inner: { 7: '#ffe48f', 14: '#f8c033', 21: '#dd8d10', 28: '#a9620a' },
  outer: { 7: '#ffb0c4', 14: '#f0588a', 21: '#c4265f' },
}

export const KIND_DYE: Record<Kind, string> = {
  normal: DYES.normal[0],
  ball: DYES.ball[14],
  inner: DYES.inner[14],
  outer: DYES.outer[14],
}

export const KIND_NAMES: Record<Kind, string> = {
  normal: 'Normal',
  ball: 'Ball',
  inner: 'Inner race',
  outer: 'Outer race',
}

export function dyeOf({ kind, size }: Condition) {
  return DYES[kind][size]
}

export function conditionName({ kind, size }: Condition) {
  return kind === 'normal' ? 'Normal' : `${KIND_NAMES[kind]} ${sizeName(size)}`
}

export function sizeName(size: number) {
  return `0.${String(size).padStart(3, '0')}″`
}

export function toRgb(hex: string): [number, number, number] {
  const value = Number.parseInt(hex.slice(1), 16)
  return [(value >> 16) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255]
}
