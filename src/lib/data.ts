import { z } from 'zod'

export const KINDS = ['normal', 'ball', 'inner', 'outer'] as const
export type Kind = (typeof KINDS)[number]

const conditionSchema = z.object({
  id: z.string(),
  kind: z.enum(KINDS),
  /** Fault diameter in thousandths of an inch. 0 for the normal bearing. */
  size: z.number(),
  /** CWRU file number at 0, 1, 2 and 3 hp. */
  files: z.array(z.number()),
})
export type Condition = z.infer<typeof conditionSchema>

/** Mean, lowest and highest accuracy over the training runs, in percent. */
const spreadSchema = z.object({ mean: z.number(), min: z.number(), max: z.number() })
export type Spread = z.infer<typeof spreadSchema>

const modelResultSchema = z.object({
  id: z.string(),
  time: spreadSchema,
  timeKind: spreadSchema,
  shuffled: spreadSchema,
  newBearing: spreadSchema.extend({
    sizes: z.array(
      z.object({ size: z.number(), accuracy: z.number(), recall: z.array(z.number()) }),
    ),
  }),
  noise: z.array(z.number()),
  /** Percent correct per noise level, then per recording (condition x 4 + load). */
  cells: z.array(z.array(z.number())),
  /** Rows are the true condition, columns the answer, in percent. */
  confusion: z.array(z.array(z.number())),
})
export type ModelResult = z.infer<typeof modelResultSchema>

/** Signal to noise ratio in dB. null is the recording without added noise. */
const levelsSchema = z.array(z.number().nullable())

export const resultsSchema = z.object({
  conditions: z.array(conditionSchema),
  levels: levelsSchema,
  testWindows: z.number(),
  seeds: z.number(),
  models: z.array(modelResultSchema),
})
export type Results = z.infer<typeof resultsSchema>

const threadSchema = z.object({
  condition: z.number(),
  load: z.number(),
  /** Largest acceleration in the window, in g. */
  peak: z.number(),
  /** Standard deviation of the window, in g. */
  deviation: z.number(),
  noiseOffset: z.number(),
})
export type Thread = z.infer<typeof threadSchema>

const clothSchema = z.object({
  models: z.array(z.string()),
  levels: levelsSchema,
  threads: z.array(threadSchema),
  /** answers[model][level] has one letter per thread: a is condition 0. */
  answers: z.array(z.array(z.string())),
})
export type ClothData = z.infer<typeof clothSchema>

const inputSchema = z.object({
  condition: z.number(),
  load: z.number(),
  /** Acceleration in g. */
  samples: z.array(z.number()),
  /** 32 x 32 bytes in base64. */
  image: z.string(),
  /** 64 x 64 bytes in base64: rows are frequencies from 0 Hz, columns are time. */
  spectrogram: z.string(),
  features: z.array(z.number()),
})
export type InputExample = z.infer<typeof inputSchema>

const notebooksSchema = z.object({
  notebooks: z.array(
    z.object({
      file: z.string(),
      added: z.string(),
      runs: z.array(
        z.object({
          model: z.string(),
          data: z.enum(['cwru', 'cwru48', 'cwru47', 'noiselab']),
          accuracy: z.number(),
        }),
      ),
    }),
  ),
  /** Printed accuracy per recording (condition x 4 + load). null has no printed value. */
  atlas: z.object({
    dense: z.array(z.number().nullable()),
    cnn: z.array(z.number().nullable()),
    image: z.array(z.number().nullable()),
  }),
})
export type Notebooks = z.infer<typeof notebooksSchema>

export const fetchResults = cached(async () => resultsSchema.parse(await readJson('results.json')))
export const fetchCloth = cached(async () => clothSchema.parse(await readJson('cloth.json')))
export const fetchInputs = cached(async () =>
  z.array(inputSchema).parse(await readJson('inputs.json')),
)
export const fetchNotebooks = cached(async () =>
  notebooksSchema.parse(await readJson('notebooks.json')),
)

/** 1024 samples per thread. 127 is the peak of that thread. */
export const fetchWaves = cached(() => readBytes('waves.bin'))
/** The noise that research/noise.py added to the windows. */
export const fetchNoise = cached(() => readBytes('noise.bin'))

export function answerAt(letters: string, thread: number) {
  return letters.charCodeAt(thread) - 97
}

function cached<T>(load: () => Promise<T>) {
  let pending: Promise<T> | undefined
  return () => {
    pending ??= load().catch((error: unknown) => {
      pending = undefined
      throw error
    })
    return pending
  }
}

async function readFile(name: string) {
  const response = await fetch(`/data/${name}`)
  if (!response.ok) throw new Error(`${name} did not load (${response.status})`)
  return response
}

async function readJson(name: string): Promise<unknown> {
  return (await readFile(name)).json()
}

async function readBytes(name: string) {
  return new Int8Array(await (await readFile(name)).arrayBuffer())
}
