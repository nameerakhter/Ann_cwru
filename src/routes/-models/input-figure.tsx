import type { Condition, InputExample } from '@/lib/data'
import { conditionName, dyeOf } from '@/lib/dye'
import type { Reads } from '@/lib/models'

import { FEATURE_NAMES, formatFeature } from './features'
import { PixelImage } from './pixel-image'
import { WaveLine } from './wave-line'

type ComponentProps = { reads: Reads; inputs: InputExample[]; conditions: Condition[] }

const NOTES: Record<Reads, string> = {
  samples:
    'It gets 1,024 acceleration samples in g, exactly as the sensor recorded them. All four plots use the same scale.',
  numbers:
    'It gets fourteen numbers per window. The mean is close to zero, so the shape factor, which divides by it, jumps around.',
  image:
    'The samples fill 32 rows of 32 pixels, left to right and top to bottom. Regular knocks become stripes.',
  spectrogram:
    'Time runs to the right over 85 ms. Frequency rises from 0 to 5.9 kHz. Each picture has its own brightness scale.',
}

/** One window from four recordings at 1 hp, in the form that this model gets. */
export function InputFigure({ reads, inputs, conditions }: ComponentProps) {
  return (
    <section className="mt-24 grid gap-x-12 gap-y-6 lg:grid-cols-[17rem_1fr]">
      <div>
        <h2 className="text-5xl">What it reads</h2>
        <p className="mt-3 text-base/6 text-quiet">{NOTES[reads]}</p>
      </div>
      {reads === 'numbers' ? (
        <FeatureTable inputs={inputs} conditions={conditions} />
      ) : (
        <ul
          className={reads === 'samples' ? 'grid gap-4' : 'grid grid-cols-2 gap-6 xl:grid-cols-4'}
        >
          {inputs.map((input) => {
            const condition = conditions[input.condition]
            return (
              <li key={condition.id}>
                {reads === 'samples' ? (
                  <WaveLine samples={input.samples} color={dyeOf(condition)} />
                ) : (
                  <PixelImage
                    pixels={reads === 'image' ? input.image : input.spectrogram}
                    color={dyeOf(condition)}
                    flip={reads === 'spectrogram'}
                  />
                )}
                <p className="mt-2">{conditionName(condition)}</p>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

function FeatureTable({ inputs, conditions }: Omit<ComponentProps, 'reads'>) {
  return (
    <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Fourteen features">
      <table className="w-full min-w-[34rem] text-right">
        <thead>
          <tr>
            <th className="text-left font-normal text-quiet">Feature</th>
            {inputs.map(({ condition }) => (
              <th key={condition} className="pb-2 pl-4 font-semibold">
                <span
                  aria-hidden
                  className="mr-2 inline-block size-3"
                  style={{ background: dyeOf(conditions[condition]) }}
                />
                {conditionName(conditions[condition])}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {FEATURE_NAMES.map((name, i) => (
            <tr key={name} className="border-t border-line">
              <th className="py-1.5 text-left font-normal">{name}</th>
              {inputs.map(({ condition, features }) => (
                <td key={condition} className="pl-4">
                  {formatFeature(features[i])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
