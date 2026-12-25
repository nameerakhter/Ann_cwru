"""Collect the numbers printed in the eight 2024 notebooks into public/data/notebooks.json.

Every value is read from a saved cell output in research/original. The data column follows from
the size of the test set: 280 windows is the CWRU set at 0 hp. 1198 and 899 windows are the
NoiseLab sets with four and three classes. A printed accuracy fits only one of these sizes.
"""

import json
import re

from data import CONDITIONS, PUBLIC, ROOT

ORIGINAL = ROOT / "original"
CWRU, CWRU_48, CWRU_ALL, NOISELAB = "cwru", "cwru48", "cwru47", "noiselab"

# notebook, first commit, then (cell, model, data, test windows, pattern)
RUNS = [
    ("ann_cnn_combine_faults", "2024-02-02", [
        (27, "Dense network, 5 layers", CWRU_ALL, 3286, r"test data: ([\d.]+)%"),
        (60, "1D CNN", CWRU_ALL, 3286, r"Validation Accuracy: ([\d.]+)%"),
        (50, "Long-filter CNN", CWRU_ALL, 3286, r"Validation Accuracy: ([\d.]+)%"),
        (71, "2D CNN on a 32 × 32 image", CWRU_ALL, 3286, r"Validation Accuracy: ([\d.]+)%"),
    ]),
    ("1dcnn_lstm", "2024-02-12", [
        (21, "Dense network", CWRU, 280, r"Testing Accuracy: ([\d.]+)%"),
        (33, "1D CNN", CWRU, 280, r"Validation Accuracy: ([\d.]+)%"),
        (51, "1D CNN and LSTM", NOISELAB, 1198, r"Test Accuracy: +([\d.]+)%"),
        (66, "1D CNN and GRU", NOISELAB, 1198, r"Test Accuracy: +([\d.]+)%"),
        (79, "Random forest", CWRU, 280, r"Accuracy: (0[\d.]+)"),
        (83, "SVM on raw samples", CWRU, 280, r"SVM Accuracy: ([\d.]+)%"),
        (89, "CNN filters and SVM", NOISELAB, 899, r"Accuracy: (0[\d.]+)"),
        (97, "CNN filters, PCA and SVM", NOISELAB, 899, r"after PCA: (0[\d.]+)"),
    ]),
    ("1dcnn_svm", "2024-02-26", [
        (12, "CNN filters and SVM", CWRU, 280, r"Accuracy: (1\.0)"),
        (19, "CNN filters, PCA and SVM", CWRU, 280, r"after PCA: (1\.0)"),
    ]),
    ("svm_dt_xgboost", "2024-02-29", [
        (16, "1D and 2D filters, SVM", NOISELAB, 1198, r"Accuracy: ([\d.]+)%"),
        (29, "1D and 2D filters, decision tree", NOISELAB, 1198, r"Accuracy: ([\d.]+)%"),
    ]),
    ("manual_feature_extraction", "2024-03-01", [
        (15, "Hand-made features", CWRU, 280, r"Test Accuracy: (1\.0)"),
    ]),
    ("residual_network", "2024-03-11", [
        (24, "Spectrogram CNN", CWRU, 280, r"Test accuracy: (1\.0)"),
        (32, "Residual network", CWRU, 280, r"Test accuracy: ([\d.]+)%"),
        (50, "Residual filters and SVM", CWRU, 280, r"Accuracy: ([\d.]+)%"),
        (51, "Residual filters and decision tree", CWRU, 280, r"\(Decision Tree\): ([\d.]+)%"),
        (52, "Residual filters and XGBoost", CWRU, 280, r"XGBoost Accuracy: ([\d.]+)%"),
    ]),
    ("feature_alignment_cnn", "2024-04-15", [
        (12, "Multiscale CNN", CWRU, 280, r"Test Accuracy: (1\.0)"),
    ]),
    ("Pooling_layer_comb", "2024-04-17", [
        (52, "Parallel branches", CWRU_48, 140, r"Test Accuracy: (0[\d.]+)"),
    ]),
]  # fmt: skip

LETTER = {"B": "ball", "IR": "inner", "OR": "outer"}


def main():
    notebooks = [
        {
            "file": f"{name}.ipynb",
            "added": added,
            "runs": [
                {"model": model, "data": data, "accuracy": read(name, cell, windows, pattern)}
                for cell, model, data, windows, pattern in runs
            ],
        }
        for name, added, runs in RUNS
    ]
    atlas = {
        "dense": per_class(38, r"Fault Type: (.+?), Accuracy: ([\d.]+)%"),
        "cnn": per_class(54, r"Accuracy for (.+?): ([\d.]+)%"),
        "image": per_class(74, r"Accuracy for (.+?): ([\d.]+)%"),
    }
    content = json.dumps({"notebooks": notebooks, "atlas": atlas}, separators=(",", ":"))
    (PUBLIC / "notebooks.json").write_text(content)


def output(name: str, cell: int) -> str:
    notebook = json.loads((ORIGINAL / f"{name}.ipynb").read_text())
    return "".join("".join(o.get("text", [])) for o in notebook["cells"][cell]["outputs"])


def read(name: str, cell: int, windows: int, pattern: str) -> float:
    match = re.search(pattern, output(name, cell))
    if not match:
        raise SystemExit(f"{name}, cell {cell}: {pattern} is not in the output")
    value = float(match[1])
    accuracy = round(value * 100 if value <= 1 else value, 2)
    nearest = round(accuracy * windows / 100) / windows * 100
    if abs(nearest - accuracy) > 0.006:
        raise SystemExit(f"{name}, cell {cell}: {accuracy} does not fit {windows} test windows")
    return accuracy


def per_class(cell: int, pattern: str) -> list[float | None]:
    """In the order of the website's 48 recordings. Normal at 2 hp has no value."""
    printed = {name: float(value) for name, value in re.findall(pattern, output("ann_cnn_combine_faults", cell))}
    if len(printed) != 47:
        raise SystemExit(f"cell {cell} has {len(printed)} classes")
    values = []
    for condition in CONDITIONS:
        for load in range(4):
            if condition.kind == "normal":
                name = f"Normal {load}"
            else:
                letter = next(key for key, kind in LETTER.items() if kind == condition.kind)
                place = "@6" if letter == "OR" else ""
                name = f"{letter}{condition.size:03d}{place} {load}"
            values.append(printed.get(name))
    return values


if __name__ == "__main__":
    main()
