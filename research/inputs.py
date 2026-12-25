"""What each model reads: the samples, an image of the samples, a spectrogram, or 14 numbers."""

import numpy as np
from scipy.stats import entropy, kurtosis, skew

FFT = 128
HOP = 14
SIDE = 64

FEATURES = [
    "mean",
    "rms",
    "standard deviation",
    "shape factor",
    "kurtosis",
    "skewness",
    "peak",
    "crest factor",
    "impulse factor",
    "power to variance",
    "variance",
    "energy",
    "entropy",
    "margin factor",
]


def samples(x: np.ndarray) -> np.ndarray:
    """(windows, 1, 1024), in g."""
    return x[:, None].astype(np.float32)


def sample_image(x: np.ndarray) -> np.ndarray:
    """1024 samples written row by row into 32 x 32 pixels, each window scaled to 0..1."""
    low, high = x.min(1, keepdims=True), x.max(1, keepdims=True)
    return ((x - low) / (high - low)).reshape(-1, 1, 32, 32).astype(np.float32)


def spectrogram(x: np.ndarray) -> np.ndarray:
    """STFT magnitude, 64 frequencies x 64 time steps, each window scaled to 0..1."""
    hann = 0.5 - 0.5 * np.cos(2 * np.pi * np.arange(FFT) / FFT)
    starts = np.arange(SIDE) * HOP
    frames = x[:, starts[:, None] + np.arange(FFT)] * hann
    magnitude = np.abs(np.fft.rfft(frames, axis=2))[:, :, :SIDE].transpose(0, 2, 1)
    low = magnitude.min((1, 2), keepdims=True)
    high = magnitude.max((1, 2), keepdims=True)
    return ((magnitude - low) / (high - low))[:, None].astype(np.float32)


def hand_features(x: np.ndarray) -> np.ndarray:
    """The 14 numbers of the 2024 notebook, with its definitions."""
    x = x.astype(np.float64)
    size = np.abs(x)
    mean, rms, std = x.mean(1), np.sqrt((x**2).mean(1)), x.std(1)
    peak = size.max(1)
    return np.stack(
        [
            mean,
            rms,
            std,
            rms / mean,
            kurtosis(x, axis=1),
            skew(x, axis=1),
            peak,
            peak / rms,
            peak / size.mean(1),
            10 * np.log10(rms**2 / std**2),
            std**2,
            (x**2).sum(1),
            entropy(size, axis=1),
            x.max(1) / rms,
        ],
        axis=1,
    )
