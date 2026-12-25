"""CWRU recordings: file numbers, reading, and the split in time."""

from pathlib import Path
from typing import NamedTuple

import numpy as np
import scipy.io
from scipy.signal import resample_poly

ROOT = Path(__file__).parent
DATA = ROOT / "data"
PUBLIC = ROOT.parent / "public" / "data"


class Condition(NamedTuple):
    id: str
    kind: str
    size: int  # fault diameter in thousandths of an inch
    files: tuple[int, int, int, int]  # CWRU file number at 0, 1, 2 and 3 hp


# Drive end bearing. Outer race faults sit at 6 o'clock.
CONDITIONS = [
    Condition("normal", "normal", 0, (97, 98, 99, 100)),
    Condition("ball-007", "ball", 7, (118, 119, 120, 121)),
    Condition("ball-014", "ball", 14, (185, 186, 187, 188)),
    Condition("ball-021", "ball", 21, (222, 223, 224, 225)),
    Condition("ball-028", "ball", 28, (3005, 3006, 3007, 3008)),
    Condition("inner-007", "inner", 7, (105, 106, 107, 108)),
    Condition("inner-014", "inner", 14, (169, 170, 171, 172)),
    Condition("inner-021", "inner", 21, (209, 210, 211, 212)),
    Condition("inner-028", "inner", 28, (3001, 3002, 3003, 3004)),
    Condition("outer-007", "outer", 7, (130, 131, 132, 133)),
    Condition("outer-014", "outer", 14, (197, 198, 199, 200)),
    Condition("outer-021", "outer", 21, (234, 235, 236, 237)),
]
KINDS = ["normal", "ball", "inner", "outer"]
LOADS = range(4)
RATE = 12_000  # Hz
NORMAL_RATE = 48_000  # the four normal files use this rate
SAMPLES = 120_000  # at most, after resampling
WINDOW = 1024


def load_mat(number: int) -> dict:
    return scipy.io.loadmat(DATA / f"{number}.mat")


def read_signal(condition: Condition, load: int) -> np.ndarray:
    """Drive end acceleration in g at 12 kHz."""
    number = condition.files[load]
    mat = load_mat(number)
    drive_end = [name for name in mat if name.endswith("_DE_time")]
    # 99.mat also contains the X098 signal. Files 3001 to 3008 hold one signal, X048 to X059
    name = drive_end[0] if len(drive_end) == 1 else f"X{number:03d}_DE_time"
    signal = mat[name].ravel()
    if condition.kind == "normal":
        signal = resample_poly(signal, 1, NORMAL_RATE // RATE)
    return signal[:SAMPLES].astype(np.float32)


def windows(split: str, conditions=CONDITIONS, seed: int = 0):
    """Return train and test sets as (samples, condition index, load).

    time: first 70 % of each recording trains, last 30 % tests. No sample is in both.
    shuffled: the 2024 split. Half-overlapping windows of the full recording, shuffled 70/30.
    """
    parts = {"train": ([], [], []), "test": ([], [], [])}

    def add(part: str, signal: np.ndarray, starts, label: int, load: int):
        x, y, loads = parts[part]
        for start in starts:
            x.append(signal[start : start + WINDOW])
            y.append(label)
            loads.append(load)

    for label, condition in enumerate(CONDITIONS):
        if condition not in conditions:
            continue
        for load in LOADS:
            signal = read_signal(condition, load)
            cut = len(signal) * 7 // 10
            if split == "time":
                add("train", signal, range(0, cut - WINDOW + 1, WINDOW // 2), label, load)
                add("test", signal, range(cut, len(signal) - WINDOW + 1, WINDOW), label, load)
            else:
                starts = np.arange(0, len(signal) - WINDOW + 1, WINDOW // 2)
                rng = np.random.default_rng([seed, label, load])
                rng.shuffle(starts)
                first_test = len(starts) * 7 // 10
                add("train", signal, starts[:first_test], label, load)
                add("test", signal, starts[first_test:], label, load)
    return tuple(tuple(np.array(column) for column in parts[p]) for p in ("train", "test"))
