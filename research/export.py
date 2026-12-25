"""Turn research/runs into the files that the website reads, in public/data."""

import base64
import json

import numpy as np

import inputs
from data import CONDITIONS, LOADS, PUBLIC, windows
from evaluate import RUNS, SEEDS
from models import MODELS
from noise import LEVELS, POOL, noise_offset

PER_RECORDING = 5  # threads of the cloth per recording
EXAMPLES = ["normal", "ball-021", "inner-021", "outer-021"]
LETTERS = np.array(list("abcdefghijkl"))


def main():
    PUBLIC.mkdir(parents=True, exist_ok=True)
    _, (x, y, loads) = windows("time")
    recording = y * len(LOADS) + loads
    models = [model.id for model in MODELS]
    chosen = np.concatenate([evenly(np.flatnonzero(recording == r)) for r in range(48)])
    write("results.json", {
        "conditions": [{"id": c.id, "kind": c.kind, "size": c.size, "files": c.files} for c in CONDITIONS],
        "levels": LEVELS,
        "testWindows": len(y),
        "seeds": len(SEEDS),
        "models": [summary(name, y, recording) for name in models],
    })  # fmt: skip
    write("cloth.json", {
        "models": models,
        "levels": LEVELS,
        "threads": [
            {
                "condition": int(y[i]),
                "load": int(loads[i]),
                "peak": round(float(np.abs(x[i]).max()), 5),
                "deviation": round(float(x[i].std()), 6),
                "noiseOffset": noise_offset(int(i)),
            }
            for i in chosen
        ],
        "answers": [
            [text(np.array(answers)[chosen]) for answers in load(name, "time_split", 0)["answers"]]
            for name in models
        ],
    })  # fmt: skip
    peaks = np.abs(x[chosen]).max(1, keepdims=True)
    (PUBLIC / "waves.bin").write_bytes((x[chosen] / peaks * 127).round().astype(np.int8).tobytes())
    (PUBLIC / "noise.bin").write_bytes(POOL.tobytes())
    write("inputs.json", [example(name, x, y, loads) for name in EXAMPLES])


def evenly(indices: np.ndarray) -> np.ndarray:
    return indices[np.linspace(0, len(indices) - 1, PER_RECORDING).round().astype(int)]


def text(answers: np.ndarray) -> str:
    return "".join(LETTERS[answers])


def load(model: str, job: str, seed: int) -> dict:
    return json.loads((RUNS / f"{model}.{job}.{seed}.json").read_text())


def spread(values) -> dict:
    values = np.array(values)
    return {
        "mean": round(float(values.mean()), 2),
        "min": round(float(values.min()), 2),
        "max": round(float(values.max()), 2),
    }


def summary(name: str, y: np.ndarray, recording: np.ndarray) -> dict:
    timed = [load(name, "time_split", seed) for seed in SEEDS]
    shuffled = [load(name, "shuffled_split", seed) for seed in SEEDS]
    fresh = [load(name, "new_bearing", seed) for seed in SEEDS]
    answers = np.array([run["answers"] for run in timed])  # seed, level, window
    correct = answers == y
    cells = [
        [round(100 * float(correct[:, level, recording == r].mean())) for r in range(48)]
        for level in range(len(LEVELS))
    ]
    confusion = [
        [round(100 * float((answers[:, 0, y == a] == b).mean()), 1) for b in range(12)]
        for a in range(12)
    ]
    return {
        "id": name,
        "time": spread([run["accuracy"] for run in timed]),
        "timeKind": spread([run["kindAccuracy"] for run in timed]),
        "shuffled": spread([run["accuracy"] for run in shuffled]),
        "newBearing": {
            **spread([run["accuracy"] for run in fresh]),
            "sizes": [{"size": run["size"], "accuracy": round(run["accuracy"], 2), "recall": run["recall"]} for run in fresh],
        },
        "noise": [round(float(100 * correct[:, level].mean()), 2) for level in range(len(LEVELS))],
        "cells": cells,
        "confusion": confusion,
    }  # fmt: skip


def example(name: str, x: np.ndarray, y: np.ndarray, loads: np.ndarray) -> dict:
    """The third test window of a recording at 1 hp, in every form that a model reads."""
    label = next(i for i, c in enumerate(CONDITIONS) if c.id == name)
    window = x[(y == label) & (loads == 1)][2:3]
    return {
        "condition": label,
        "load": 1,
        "samples": [round(float(v), 4) for v in window[0]],
        "image": pixels(inputs.sample_image(window)),
        "spectrogram": pixels(inputs.spectrogram(window)),
        "features": [float(f"{v:.4g}") for v in inputs.hand_features(window)[0]],
    }


def pixels(image: np.ndarray) -> str:
    return base64.b64encode((image.ravel() * 255).round().astype(np.uint8).tobytes()).decode()


def write(name: str, content):
    (PUBLIC / name).write_text(json.dumps(content, separators=(",", ":")))


if __name__ == "__main__":
    main()
