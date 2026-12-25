"""Train every model and save its answers in research/runs. Finished runs are kept.

    uv run python evaluate.py [model ...]
"""

import json
import sys
import time

import numpy as np

from data import CONDITIONS, KINDS, ROOT, windows
from models import MODELS
from noise import LEVELS, add_noise

RUNS = ROOT / "runs"
SEEDS = range(3)
SIZES = (7, 14, 21)  # outer race faults exist in these three sizes only
KIND = np.array([KINDS.index(condition.kind) for condition in CONDITIONS])


def main(names: list[str]):
    RUNS.mkdir(exist_ok=True)
    for model in MODELS:
        if names and model.id not in names:
            continue
        for seed in SEEDS:
            for job in (time_split, shuffled_split, new_bearing):
                target = RUNS / f"{model.id}.{job.__name__}.{seed}.json"
                if target.exists():
                    continue
                start = time.time()
                result = job(model, seed)
                target.write_text(json.dumps(result))
                print(target.name, result["accuracy"], f"{time.time() - start:.0f}s", flush=True)


def time_split(model, seed: int) -> dict:
    """12 conditions. The answers at every noise level come from the same trained model."""
    (x, y, _), (x_test, y_test, _) = windows("time")
    predict = model.fit(x, y, seed)
    answers = [predict(add_noise(x_test, level)) for level in LEVELS]
    return {
        "accuracy": percent(answers[0] == y_test),
        "kindAccuracy": percent(KIND[answers[0]] == KIND[y_test]),
        "noise": [percent(a == y_test) for a in answers],
        "answers": [a.tolist() for a in answers],
    }


def shuffled_split(model, seed: int) -> dict:
    """12 conditions, with the split of the 2024 notebooks."""
    (x, y, _), (x_test, y_test, _) = windows("shuffled", seed=seed)
    answers = model.fit(x, y, seed)(x_test)
    return {
        "accuracy": percent(answers == y_test),
        "kindAccuracy": percent(KIND[answers] == KIND[y_test]),
    }


def new_bearing(model, seed: int) -> dict:
    """Four fault kinds. All recordings of one fault size stay out of training, so every
    faulty test bearing is new. CWRU has one normal bearing, so that one is split in time."""
    size = SIZES[seed]
    known = [c for c in CONDITIONS if c.size != size]
    unseen = [c for c in CONDITIONS if c.size in (0, size)]
    (x, y, _), _ = windows("time", known)
    _, (x_test, y_test, _) = windows("time", unseen)
    answers = KIND[model.fit(x, y, seed)(x_test)]
    truth = KIND[y_test]
    recall = [percent(answers[truth == kind] == kind) for kind in range(len(KINDS))]
    return {
        "size": size,
        "accuracy": float(np.mean(recall)),
        "recall": recall,
        "confusion": [
            [int(((truth == a) & (answers == b)).sum()) for b in range(4)] for a in range(4)
        ],
    }


def percent(correct: np.ndarray) -> float:
    return round(100 * float(correct.mean()), 4)


if __name__ == "__main__":
    main(sys.argv[1:])
