import type { Rect } from '@/components/cloth/opening'

export type LoomLayout = {
  rect: Rect
  /** Center height, width, height and fold depth of the hanging cloth. */
  hang: [number, number, number, number]
  /** Width of the opening for a pulled thread. */
  gap: number
  /** Phones put the waveform left of the answers. */
  traceShift: number
  perRecording: 1 | 2 | 5
  compact: boolean
}

const HEADER = 64

/** Space for the flat cloth: captions above, model names left, scores right, controls below. */
export function loomLayout(width: number, height: number): LoomLayout {
  const compact = width < 900
  const isTablet = compact && width >= 640
  const left = compact ? (isTablet ? 156 : 124) : Math.max(204, (width - 1720) / 2 + 172)
  const right = compact ? (isTablet ? 60 : 46) : Math.max(96, (width - 1720) / 2 + 64)
  const top = HEADER + (compact ? 212 : Math.min(230, height * 0.25))
  const bottom = compact ? 148 : 156
  // The phone title takes three lines, with a paragraph below.
  const titleSize = Math.min(Math.max(72, width * 0.23), 128)
  const titleRoom = height - HEADER - titleSize * 2.5 - 176
  const clothWidth = width - left - right
  return {
    rect: [left, top, clothWidth, Math.max(height - top - bottom, 19 * 13)],
    hang: compact
      ? [HEADER + titleRoom * 0.47, width * 1.5, titleRoom * 0.86, width * 0.13]
      : [height * 0.405, width * 1.16, height * 0.49, width * 0.08],
    gap: compact ? clothWidth - 28 : Math.min(620, clothWidth * 0.6),
    traceShift: compact ? -0.34 : 0,
    perRecording: clothWidth > 700 ? 5 : clothWidth > 300 ? 2 : 1,
    compact,
  }
}
