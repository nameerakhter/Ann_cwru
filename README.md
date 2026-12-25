# One signal, nineteen answers

Nineteen bearing fault models read the same vibration recordings. This repository trains them under
one protocol and shows their saved answers on a website, woven into one cloth: each vertical thread
is a test window, each row is a model.

Research by Muhammad Nameer Akhtar. Recordings by the
[Case Western Reserve University Bearing Data Center](https://engineering.case.edu/bearingdatacenter).

If this is useful to you, [star it on GitHub](https://github.com/nameerakhter/Ann_cwru).

## Where things are

| Folder               | Content                                                                    |
| -------------------- | -------------------------------------------------------------------------- |
| `research/original/` | The eight notebooks, the Streamlit app and the README from 2024, unchanged |
| `research/`          | The code that trains and tests all nineteen models                         |
| `research/runs/`     | The answers of every training run                                          |
| `public/data/`       | The files that the website reads, written from those runs                  |
| `src/`               | The website                                                                |

## Run the website

Needs [bun](https://bun.sh).

```sh
bun install
bun run dev
```

`bun run check` runs the formatter, the linter and the type check. `bun run test` runs the tests.
`bun run build` writes the site to `dist`.

To host it on Vercel, import the repository and deploy. `vercel.json` holds all settings.

## Run the research

Needs [uv](https://docs.astral.sh/uv/). On a Mac, XGBoost also needs `brew install libomp`.

```sh
cd research
uv sync
uv run python download.py        # 48 recordings from CWRU
uv run python evaluate.py        # trains every model, skips runs that exist
uv run python original_setup.py  # the four-class setup of 2024, one change at a time
uv run python notebooks_2024.py  # reads the scores printed in the original notebooks
uv run python export.py          # writes public/data
```

`evaluate.py` keeps finished runs. Delete a file in `runs/` to train that model again. One run takes
from seconds to about five minutes on an Apple laptop.

## How the models are tested

Twelve conditions, four motor loads, windows of 1,024 samples at 12 kHz, three runs each.

- **Later in time:** the first 70 % of each recording trains, the last 30 % tests.
- **Shuffled windows:** half-overlapping windows, shuffled, as in the 2024 notebooks.
- **New bearing:** all recordings of one fault size stay out of training.

The method page of the website explains the details and the limits.
