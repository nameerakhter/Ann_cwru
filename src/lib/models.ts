export type Reads = 'samples' | 'numbers' | 'image' | 'spectrogram'

export type ModelInfo = {
  id: string
  name: string
  /** Row label on the cloth. */
  short: string
  reads: Reads
  /** One sentence: what is special about this model. */
  idea: string
  /** What happens to one window, in order. */
  steps: string[]
  notebook: string
}

export type Family = { name: string; note: string; models: ModelInfo[] }

const UNTRAINED = 'The filters keep their random starting weights. Only the last step learns.'

export const FAMILIES: Family[] = [
  {
    name: 'The bare window',
    note: 'These three get the 1,024 samples as a plain list. Nothing tells them that neighbouring samples belong together.',
    models: [
      {
        id: 'ann',
        name: 'Dense network',
        short: 'Dense network',
        reads: 'samples',
        idea: 'Every sample connects to every neuron, so a knock that arrives 1 ms later looks like a new pattern.',
        steps: ['1,024 samples', '256 neurons', '128 neurons', '12 conditions'],
        notebook: '1dcnn_lstm.ipynb',
      },
      {
        id: 'svm',
        name: 'SVM on raw samples',
        short: 'SVM',
        reads: 'samples',
        idea: 'It compares the window with stored training windows, sample by sample.',
        steps: ['1,024 samples', 'RBF kernel, C = 1', '12 conditions'],
        notebook: '1dcnn_lstm.ipynb',
      },
      {
        id: 'forest',
        name: 'Random forest',
        short: 'Random forest',
        reads: 'samples',
        idea: 'Hundreds of trees vote. Each branch asks one question about one sample.',
        steps: ['1,024 samples', '300 trees', '12 conditions'],
        notebook: '1dcnn_lstm.ipynb',
      },
    ],
  },
  {
    name: 'Fourteen numbers',
    note: 'An engineer’s summary of the window. The model never sees the waveform.',
    models: [
      {
        id: 'features',
        name: 'Hand-made features',
        short: 'Hand features',
        reads: 'numbers',
        idea: 'RMS, kurtosis, crest factor and eleven more numbers replace the signal.',
        steps: ['14 numbers', 'Reduced to 6 with NCA', '64 and 32 neurons', '12 conditions'],
        notebook: 'manual_feature_extraction.ipynb',
      },
    ],
  },
  {
    name: 'Learned filters',
    note: 'Convolutions slide along the signal, so a knock counts wherever it falls.',
    models: [
      {
        id: 'cnn-short',
        name: '1D CNN',
        short: '1D CNN',
        reads: 'samples',
        idea: 'Its filters are 3 samples long: a quarter of a millisecond.',
        steps: [
          '32 filters, 3 long',
          'Pool',
          '64 filters, 3 long',
          'Pool',
          '128 neurons',
          '12 conditions',
        ],
        notebook: '1dcnn_lstm.ipynb',
      },
      {
        id: 'cnn-long',
        name: 'Long-filter CNN',
        short: 'Long-filter CNN',
        reads: 'samples',
        idea: 'The notebook calls it a 2D CNN. On a strip one sample wide, its 20 × 3 filters act as filters 20 samples long.',
        steps: [
          '32 filters, 20 long',
          'Pool',
          '64 filters, 10 long',
          'Pool',
          '128 neurons',
          '12 conditions',
        ],
        notebook: 'ann_cnn_combine_faults.ipynb',
      },
      {
        id: 'multiscale',
        name: 'Multiscale CNN',
        short: 'Multiscale CNN',
        reads: 'samples',
        idea: 'Four filter lengths read side by side: 9, 17, 33 and 65 samples.',
        steps: ['4 × 64 filters', 'Pool', 'Average over time', '100 neurons', '12 conditions'],
        notebook: 'feature_alignment_cnn.ipynb',
      },
    ],
  },
  {
    name: 'Filters with memory',
    note: 'Six convolutions shorten the signal to 241 steps. A recurrent network then reads the steps in order.',
    models: [
      {
        id: 'cnn-lstm',
        name: 'CNN and LSTM',
        short: 'CNN + LSTM',
        reads: 'samples',
        idea: 'It keeps a long and a short memory while it reads.',
        steps: ['6 convolutions', '241 steps', 'LSTM 60', 'LSTM 30', '12 conditions'],
        notebook: '1dcnn_lstm.ipynb',
      },
      {
        id: 'cnn-gru',
        name: 'CNN and GRU',
        short: 'CNN + GRU',
        reads: 'samples',
        idea: 'A simpler memory cell than the LSTM, stacked three deep.',
        steps: ['6 convolutions', '241 steps', 'GRU 60', 'GRU 30', 'GRU 15', '12 conditions'],
        notebook: '1dcnn_lstm.ipynb',
      },
    ],
  },
  {
    name: 'Random filters',
    note: 'The filters are never trained. Random filters still turn a waveform into useful numbers, and a classic classifier sorts those.',
    models: [
      {
        id: 'random-svm',
        name: 'Random filters and SVM',
        short: 'Random + SVM',
        reads: 'samples',
        idea: UNTRAINED,
        steps: ['32 random filters', '64 random filters', '4,416 values', 'SVM', '12 conditions'],
        notebook: '1dcnn_svm.ipynb',
      },
      {
        id: 'random-pca-svm',
        name: 'Random filters, PCA and SVM',
        short: 'Random + PCA',
        reads: 'samples',
        idea: 'PCA keeps 50 of the 4,416 values before the SVM.',
        steps: [
          '32 random filters',
          '64 random filters',
          'PCA to 50 values',
          'SVM',
          '12 conditions',
        ],
        notebook: '1dcnn_svm.ipynb',
      },
      {
        id: 'joined-svm',
        name: 'Joined filters and SVM',
        short: 'Joined + SVM',
        reads: 'samples',
        idea: 'Short and long random filters, joined into 256 values for one SVM. The 2024 app used this design.',
        steps: [
          'Short random filters',
          'Long random filters',
          '128 + 128 values',
          'SVM',
          '12 conditions',
        ],
        notebook: 'svm_dt_xgboost.ipynb',
      },
      {
        id: 'joined-tree',
        name: 'Joined filters and tree',
        short: 'Joined + tree',
        reads: 'samples',
        idea: 'The same 256 values, sorted by a single decision tree.',
        steps: [
          'Short random filters',
          'Long random filters',
          '128 + 128 values',
          'Decision tree',
          '12 conditions',
        ],
        notebook: 'svm_dt_xgboost.ipynb',
      },
    ],
  },
  {
    name: 'Pictures of the signal',
    note: 'The window becomes an image first. Each image is scaled to its own range, so these models do not see how strong the vibration is.',
    models: [
      {
        id: 'branches',
        name: 'Parallel branches',
        short: 'Parallel branches',
        reads: 'image',
        idea: 'The samples fill a 32 × 32 image row by row, and four branches read it at once.',
        steps: ['32 × 32 image', '4 × 64 filters', 'Average over the image', '12 conditions'],
        notebook: 'Pooling_layer_comb.ipynb',
      },
      {
        id: 'image-cnn',
        name: 'Spectrogram CNN',
        short: 'Spectrogram CNN',
        reads: 'spectrogram',
        idea: 'It looks at frequency over time, as an analyst would.',
        steps: ['64 × 64 spectrogram', '32 filters', '64 filters', '32 neurons', '12 conditions'],
        notebook: 'residual_network.ipynb',
      },
      {
        id: 'residual',
        name: 'Residual network',
        short: 'Residual network',
        reads: 'spectrogram',
        idea: 'A shortcut carries the image around two extra layers and adds it back.',
        steps: [
          '64 × 64 spectrogram',
          '32 filters',
          '64 filters',
          'Residual block',
          '32 neurons',
          '12 conditions',
        ],
        notebook: 'residual_network.ipynb',
      },
      {
        id: 'residual-svm',
        name: 'Random residual filters and SVM',
        short: 'Residual + SVM',
        reads: 'spectrogram',
        idea: UNTRAINED,
        steps: [
          '64 × 64 spectrogram',
          'Random residual network',
          '32 values',
          'SVM',
          '12 conditions',
        ],
        notebook: 'residual_network.ipynb',
      },
      {
        id: 'residual-tree',
        name: 'Random residual filters and tree',
        short: 'Residual + tree',
        reads: 'spectrogram',
        idea: 'The same 32 values, sorted by a single decision tree.',
        steps: [
          '64 × 64 spectrogram',
          'Random residual network',
          '32 values',
          'Decision tree',
          '12 conditions',
        ],
        notebook: 'residual_network.ipynb',
      },
      {
        id: 'residual-boost',
        name: 'Random residual filters and XGBoost',
        short: 'Residual + XGBoost',
        reads: 'spectrogram',
        idea: 'Each new tree corrects the trees before it.',
        steps: [
          '64 × 64 spectrogram',
          'Random residual network',
          '32 values',
          'XGBoost',
          '12 conditions',
        ],
        notebook: 'residual_network.ipynb',
      },
    ],
  },
]

export const MODELS = FAMILIES.flatMap((family) => family.models)

export function findModel(id: string) {
  return MODELS.find((model) => model.id === id)
}
