const SAMPLES = 120_000
const WINDOW = 1024
const CUT = SAMPLES * 0.7
const FAULT_SIZES = ['0.007″', '0.014″', '0.021″', '0.028″']

type Mark = { start: number; row: number; test: boolean }

/** Every window of one ten-second recording at its true place, for each of the three tests. */
export function SplitFigure() {
  return (
    <section className="mt-12 sm:mt-16" aria-labelledby="splits">
      <div className="grid gap-x-12 gap-y-4 lg:grid-cols-[auto_minmax(0,38rem)] lg:items-end lg:justify-between">
        <h2 id="splits" className="text-5xl sm:text-7xl">
          What the models see
        </h2>
        <p className="text-lg/7 text-quiet">
          Ten seconds of recording from left to right. Every bar is one window at its true place.
          The tests differ only in which windows are kept back.
        </p>
      </div>
      <p className="mt-8 flex flex-wrap gap-x-8 gap-y-2">
        <span className="flex items-center gap-3">
          <span aria-hidden className="h-2 w-6 bg-[#5d8474]" /> Training window
        </span>
        <span className="flex items-center gap-3">
          <span aria-hidden className="h-4 w-6 bg-chalk" /> Test window
        </span>
      </p>
      <div className="mt-8 grid gap-12">
        <Test
          title="Shuffled windows"
          note="Windows overlap by half and are dealt out at random, 70 to 30. This is the split of the 2024 notebooks. 91 % of the test windows share samples with a training window."
        >
          <Strip marks={shuffledMarks()} label="Test windows lie between training windows" />
        </Test>
        <Test
          title="Later in time"
          note="Training takes the first 70 % of the recording, the test takes the rest without overlap. Same recording, no shared sample. This is the main score on this site."
        >
          <Strip marks={timeMarks()} label="All test windows come after all training windows" />
        </Test>
        <Test
          title="New bearing"
          note="All recordings of one fault size are kept back, so the faulty bearings in the test are new. This drawing holds out 0.014″. The other runs hold out 0.007″ and 0.021″."
        >
          <div className="grid gap-1.5">
            {FAULT_SIZES.map((size) => (
              <div key={size} className="grid grid-cols-[3.5rem_1fr] items-center">
                <span className="text-sm">{size}</span>
                <Strip
                  marks={timeMarks().filter(({ test }) => test === (size === '0.014″'))}
                  label={size === '0.014″' ? 'Only test windows' : 'Only training windows'}
                />
              </div>
            ))}
          </div>
        </Test>
      </div>
    </section>
  )
}

function Test({ title, note, children }: React.PropsWithChildren<{ title: string; note: string }>) {
  return (
    <div className="grid items-center gap-x-12 gap-y-4 lg:grid-cols-[24rem_1fr]">
      <div>
        <h3 className="text-3xl">{title}</h3>
        <p className="mt-1 text-quiet">{note}</p>
      </div>
      {children}
    </div>
  )
}

function Strip({ marks, label }: { marks: Mark[]; label: string }) {
  return (
    <svg
      viewBox={`0 0 ${SAMPLES} 40`}
      preserveAspectRatio="none"
      className="h-10 w-full"
      role="img"
      aria-label={label}
    >
      {marks.map(({ start, row, test }) => (
        <rect
          key={start}
          x={start + 80}
          width={WINDOW - 160}
          y={test ? row * 20 : row * 20 + 5}
          height={test ? 18 : 8}
          className={test ? 'fill-chalk' : 'fill-[#5d8474]'}
        />
      ))}
    </svg>
  )
}

function timeMarks(): Mark[] {
  const marks: Mark[] = []
  for (let start = 0, i = 0; start + WINDOW <= CUT; start += WINDOW / 2, i++)
    marks.push({ start, row: i % 2, test: false })
  for (let start = CUT; start + WINDOW <= SAMPLES; start += WINDOW)
    marks.push({ start, row: 0, test: true })
  return marks
}

/** The order of a fixed linear congruential generator, so the drawing never changes. */
function shuffledMarks(): Mark[] {
  let state = 7
  const starts: { start: number; row: number; order: number }[] = []
  for (let start = 0, i = 0; start + WINDOW <= SAMPLES; start += WINDOW / 2, i++) {
    state = (state * 48271) % 2147483647
    starts.push({ start, row: i % 2, order: state })
  }
  const firstTest = starts.toSorted((a, b) => a.order - b.order)[Math.floor(starts.length * 0.7)]
  return starts.map(({ start, row, order }) => ({ start, row, test: order >= firstTest.order }))
}
