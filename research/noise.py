"""White noise at a fixed ratio to each window. The website repeats the same noise."""

import numpy as np

from data import WINDOW

LEVELS = [None, 20, 15, 10, 5, 0, -5, -10]  # signal to noise ratio in dB, None is as recorded
POOL = np.clip(np.random.default_rng(2024).normal(0, 32, 65_536).round(), -127, 127).astype(np.int8)


def noise_offset(window: int) -> int:
    return window * 7919 % (len(POOL) - WINDOW)


def add_noise(x: np.ndarray, level: int | None) -> np.ndarray:
    if level is None:
        return x
    noise = np.stack([POOL[noise_offset(i) :][:WINDOW] for i in range(len(x))]).astype(np.float64)
    noise /= noise.std(1, keepdims=True)
    return (x + noise * x.std(1, keepdims=True) * 10 ** (-level / 20)).astype(np.float32)
