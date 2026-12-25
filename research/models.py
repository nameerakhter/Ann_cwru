"""Every model of the 2024 notebooks, behind one fit and predict interface."""

from collections.abc import Callable
from typing import NamedTuple

import numpy as np
import torch  # before xgboost, so that both use one OpenMP library
from sklearn.decomposition import PCA
from sklearn.ensemble import RandomForestClassifier
from sklearn.neighbors import NeighborhoodComponentsAnalysis
from sklearn.preprocessing import MinMaxScaler
from sklearn.svm import SVC
from sklearn.tree import DecisionTreeClassifier
from torch import nn
from xgboost import XGBClassifier

import inputs
import networks

CLASSES = 12
Predict = Callable[[np.ndarray], np.ndarray]  # windows to class indices


class Model(NamedTuple):
    id: str
    fit: Callable[[np.ndarray, np.ndarray, int], Predict]


def network(build, read) -> Callable:
    def fit(x, y, seed) -> Predict:
        trained = networks.train(build(CLASSES), read(x), y, seed)
        return lambda x_test: networks.run(trained, read(x_test)).argmax(1)

    return fit


def raw_svm(x, y, seed) -> Predict:
    return SVC(C=1.0, gamma="scale").fit(x, y).predict


def raw_forest(x, y, seed) -> Predict:
    return RandomForestClassifier(300, random_state=seed, n_jobs=4).fit(x, y).predict


def random_filters(build, read, classifier, components: int = 0) -> Callable:
    """Filters that keep their random starting weights, then a classifier that is trained.
    The 2024 notebooks call predict on these networks without a fit."""

    def fit(x, y, seed) -> Predict:
        extractors = [
            networks.initialize(nn.Sequential(*layers), seed).to(networks.DEVICE).eval()
            for layers in build()
        ]

        def features(windows):
            return np.concatenate([networks.run(e, read(windows)) for e in extractors], 1)

        trained = features(x)
        pca = PCA(components, random_state=0).fit(trained) if components else None
        project = pca.transform if pca else (lambda values: values)
        final = classifier(seed).fit(project(trained), y)
        return lambda x_test: final.predict(project(features(x_test)))

    return fit


def hand_features(x, y, seed) -> Predict:
    """14 numbers, scaled to 0..1, reduced to 6 by NCA, then a small network. NCA compares
    every pair of windows, so it is fitted on at most 1500 of them."""
    scaler = MinMaxScaler().fit(inputs.hand_features(x))
    scaled = scaler.transform(inputs.hand_features(x))
    some = np.random.default_rng(seed).permutation(len(y))[:1500]
    nca = NeighborhoodComponentsAnalysis(6, random_state=seed).fit(scaled[some], y[some])

    def reduce(windows):
        return nca.transform(scaler.transform(inputs.hand_features(windows)))

    trained = networks.train(networks.small_net(CLASSES), reduce(x), y, seed)
    return lambda x_test: networks.run(trained, reduce(x_test)).argmax(1)


def svm(seed):
    return SVC(C=1.0, gamma="scale")


def tree(seed):
    return DecisionTreeClassifier(random_state=seed)


def boosted(seed):
    return LabelledBoost(random_state=seed, n_jobs=4)


class LabelledBoost(XGBClassifier):
    """XGBoost needs the labels 0..n without gaps. The held-out bearing split has gaps."""

    def fit(self, x, y):
        self.labels, compact = np.unique(y, return_inverse=True)
        return super().fit(x, compact)

    def predict(self, x):
        return self.labels[super().predict(x)]


def short():
    return [networks.short_filters()]


def joined():
    return [
        [*networks.short_filters(), nn.Linear(4416, 128), nn.ReLU()],
        [*networks.long_filters(), nn.Linear(4416, 128), nn.ReLU()],
    ]


def trunk():
    return [networks.residual_trunk()]


MODELS = [
    Model("ann", network(networks.ann, inputs.samples)),
    Model("svm", raw_svm),
    Model("forest", raw_forest),
    Model("features", hand_features),
    Model("cnn-short", network(networks.cnn_short, inputs.samples)),
    Model("cnn-long", network(networks.cnn_long, inputs.samples)),
    Model("multiscale", network(networks.multiscale, inputs.samples)),
    Model("cnn-lstm", network(networks.cnn_lstm, inputs.samples)),
    Model("cnn-gru", network(networks.cnn_gru, inputs.samples)),
    Model("random-svm", random_filters(short, inputs.samples, svm)),
    Model("random-pca-svm", random_filters(short, inputs.samples, svm, 50)),
    Model("joined-svm", random_filters(joined, inputs.samples, svm)),
    Model("joined-tree", random_filters(joined, inputs.samples, tree)),
    Model("branches", network(networks.parallel_branches, inputs.sample_image)),
    Model("image-cnn", network(networks.image_cnn, inputs.spectrogram)),
    Model("residual", network(networks.residual, inputs.spectrogram)),
    Model("residual-svm", random_filters(trunk, inputs.spectrogram, svm)),
    Model("residual-tree", random_filters(trunk, inputs.spectrogram, tree)),
    Model("residual-boost", random_filters(trunk, inputs.spectrogram, boosted)),
]
