"""The four-class setup of the 2024 notebooks, 0 hp and 0.007 inch, changed one step at a time.

It answers two questions. Do half-overlapping, shuffled windows raise the score? Does the
48 kHz normal recording raise it? Writes research/runs/original-setup.json.
"""

import json

import numpy as np

import models
from data import CONDITIONS, ROOT, WINDOW, load_mat, read_signal

IDS = ["normal", "ball-007", "inner-007", "outer-007"]
SEEDS = range(5)
FITS = {model.id: model.fit for model in models.MODELS}
TESTED = ["ann", "svm", "forest", "features", "cnn-short", "random-pca-svm", "multiscale"]


def signals(normal_rate: int) -> list[np.ndarray]:
    chosen = [next(c for c in CONDITIONS if c.id == name) for name in IDS]
    read = [read_signal(condition, 0) for condition in chosen]
    if normal_rate == 48_000:
        read[0] = load_mat(97)["X097_DE_time"].ravel()[:120_000].astype(np.float32)
    return read


def split(recordings, shuffled: bool, seed: int):
    parts = {"train": ([], []), "test": ([], [])}
    rng = np.random.default_rng(seed)
    for label, signal in enumerate(recordings):
        cut = len(signal) * 7 // 10
        starts = np.arange(0, len(signal) - WINDOW + 1, WINDOW // 2)
        if shuffled:
            rng.shuffle(starts)
            train, test = np.split(starts, [len(starts) * 7 // 10])
        else:
            train = range(0, cut - WINDOW + 1, WINDOW // 2)
            test = range(cut, len(signal) - WINDOW + 1, WINDOW)
        for part, chosen in (("train", train), ("test", test)):
            parts[part][0].extend(signal[s : s + WINDOW] for s in chosen)
            parts[part][1].extend([label] * len(chosen))
    return [np.array(values) for part in parts.values() for values in part]


def shared_share(shuffled: bool) -> float:
    """Percent of test windows that share at least one sample with a training window."""
    if not shuffled:
        return 0.0
    starts = np.arange(0, 120_000 - WINDOW + 1, WINDOW // 2)
    np.random.default_rng(0).shuffle(starts)
    train, test = np.split(starts, [len(starts) * 7 // 10])
    return 100 * float(np.mean([np.any(np.abs(train - s) < WINDOW) for s in test]))


def main():
    rows = []
    for name in TESTED:
        for rate, shuffled in ((48_000, True), (48_000, False), (12_000, True), (12_000, False)):
            recordings = signals(rate)
            scores = []
            for seed in SEEDS:
                x, y, x_test, y_test = split(recordings, shuffled, seed)
                answers = FITS[name](x, y, seed)(x_test)
                scores.append(100 * float((answers == y_test).mean()))
            rows.append({"model": name, "normalRate": rate, "shuffled": shuffled, "scores": scores})
            print(name, rate, "shuffled" if shuffled else "in time", np.round(scores, 1), flush=True)
    result = {"testWindowsThatShareSamples": shared_share(True), "rows": rows}
    (ROOT / "runs" / "original-setup.json").write_text(json.dumps(result, indent=1))
    print("test windows that share samples:", round(result["testWindowsThatShareSamples"], 1), "%")


if __name__ == "__main__":
    main()
