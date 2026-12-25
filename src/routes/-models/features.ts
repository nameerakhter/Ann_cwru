/** In the order of `hand_features` in research/inputs.py. */
export const FEATURE_NAMES = [
  'Mean (g)',
  'RMS (g)',
  'Standard deviation (g)',
  'Shape factor',
  'Kurtosis',
  'Skewness',
  'Peak (g)',
  'Crest factor',
  'Impulse factor',
  'Power to variance (dB)',
  'Variance (g²)',
  'Energy (g²)',
  'Entropy',
  'Margin factor',
]

export function formatFeature(value: number) {
  return value.toLocaleString('en', { maximumSignificantDigits: 3 }).replace('-', '−')
}
