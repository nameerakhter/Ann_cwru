"""The 2024 network architectures in PyTorch, and one training recipe for all of them."""

import numpy as np
import torch
from torch import nn

EPOCHS = 30
BATCH = 64
RATE = 1e-3
DEVICE = "mps" if torch.backends.mps.is_available() else "cpu"


class SamePool(nn.Module):
    """Max pooling with the Keras "same" rule: output length is ceil(length / stride)."""

    def __init__(self, width: int, stride: int):
        super().__init__()
        self.width, self.stride = width, stride

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        length = x.shape[-1]
        steps = -(-length // self.stride)
        pad = max((steps - 1) * self.stride + self.width - length, 0)
        padded = nn.functional.pad(x, (pad // 2, pad - pad // 2), value=-1e9)
        return nn.functional.max_pool1d(padded, self.width, self.stride)


class Recurrent(nn.Module):
    """Stacked recurrent layers over time. Returns the last state of the last layer."""

    def __init__(self, cell: type[nn.LSTM] | type[nn.GRU], sizes: list[int]):
        super().__init__()
        self.layers = nn.ModuleList(
            cell(inputs, outputs, batch_first=True) for inputs, outputs in zip(sizes, sizes[1:])
        )

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        x = x.transpose(1, 2)
        for layer in self.layers:
            x, _ = layer(x)
        return x[:, -1]


class Branches(nn.Module):
    """Parallel paths over the same input, joined channel by channel."""

    def __init__(self, *paths: nn.Module):
        super().__init__()
        self.paths = nn.ModuleList(paths)

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        return torch.cat([path(x) for path in self.paths], 1)


class Residual(nn.Module):
    def __init__(self, *layers: nn.Module):
        super().__init__()
        self.body = nn.Sequential(*layers)

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        return torch.relu(self.body(x) + x)


class GlobalMean(nn.Module):
    def forward(self, x: torch.Tensor) -> torch.Tensor:
        return x.flatten(2).mean(2)


def same(inputs: int, outputs: int, width: int) -> list[nn.Module]:
    return [
        nn.ConstantPad1d(((width - 1) // 2, width // 2), 0.0),
        nn.Conv1d(inputs, outputs, width),
        nn.ReLU(),
    ]


def valid(inputs: int, outputs: int, width: int) -> list[nn.Module]:
    return [nn.Conv1d(inputs, outputs, width), nn.ReLU()]


def short_filters() -> list[nn.Module]:
    """Filters 3 samples long. 4416 outputs."""
    return [*same(1, 32, 3), SamePool(2, 5), *same(32, 64, 3), SamePool(2, 3), nn.Flatten()]


def long_filters() -> list[nn.Module]:
    """The 2024 "2D CNN". Its 20 x 3 filters run over a strip one sample wide, so only the
    middle column meets data and the layer equals a 1D filter 20 samples long. 4416 outputs."""
    return [*same(1, 32, 20), SamePool(20, 5), *same(32, 64, 10), SamePool(10, 3), nn.Flatten()]


def deep_filters() -> list[nn.Module]:
    """The six convolutions in front of the LSTM and the GRU. 30 channels, 241 steps."""
    return [
        *valid(1, 50, 20),
        *valid(50, 30, 10),
        nn.MaxPool1d(2, 1),
        *valid(30, 50, 6),
        *valid(50, 40, 6),
        nn.MaxPool1d(2),
        *valid(40, 30, 6),
        *valid(30, 30, 6),
        nn.MaxPool1d(2),
    ]


def image_filters(inputs: int, outputs: int, width: int, padding: int) -> list[nn.Module]:
    """Keras order: ReLU inside the convolution, then batch normalization."""
    return [
        nn.Conv2d(inputs, outputs, width, padding=padding),
        nn.ReLU(),
        nn.BatchNorm2d(outputs, eps=1e-3, momentum=0.05),
    ]


def residual_trunk() -> list[nn.Module]:
    """32 outputs."""
    return [
        *image_filters(1, 32, 3, 0),
        nn.MaxPool2d(2),
        *image_filters(32, 64, 2, 0),
        nn.MaxPool2d(2),
        Residual(*image_filters(64, 64, 3, 1), *image_filters(64, 64, 3, 1)),
        nn.Flatten(),
        nn.Linear(64 * 15 * 15, 32),
        nn.ReLU(),
    ]


def ann(classes: int):
    return nn.Sequential(
        nn.Flatten(), nn.Linear(1024, 256), nn.ReLU(), nn.Linear(256, 128), nn.ReLU(),
        nn.Linear(128, classes),
    )  # fmt: skip


def cnn_short(classes: int):
    return nn.Sequential(*short_filters(), nn.Linear(4416, 128), nn.ReLU(), nn.Linear(128, classes))


def cnn_long(classes: int):
    return nn.Sequential(*long_filters(), nn.Linear(4416, 128), nn.ReLU(), nn.Linear(128, classes))


def cnn_lstm(classes: int):
    return nn.Sequential(*deep_filters(), Recurrent(nn.LSTM, [30, 60, 30]), nn.Linear(30, classes))


def cnn_gru(classes: int):
    return nn.Sequential(
        *deep_filters(), Recurrent(nn.GRU, [30, 60, 30, 15]), nn.Linear(15, classes)
    )


def multiscale(classes: int):
    paths = [nn.Sequential(*same(1, 64, width)) for width in (9, 17, 33, 65)]
    return nn.Sequential(
        Branches(*paths), nn.MaxPool1d(5), GlobalMean(), nn.Linear(256, 100), nn.ReLU(),
        nn.Linear(100, classes),
    )  # fmt: skip


def parallel_branches(classes: int):
    paths = [nn.Sequential(*image_filters(1, 64, 3, 1)) for _ in range(4)]
    return nn.Sequential(Branches(*paths), GlobalMean(), nn.Linear(256, classes))


def image_cnn(classes: int):
    return nn.Sequential(
        *image_filters(1, 32, 3, 0), nn.MaxPool2d(2), *image_filters(32, 64, 2, 0),
        nn.MaxPool2d(2), nn.Flatten(), nn.Linear(64 * 15 * 15, 32), nn.ReLU(),
        nn.Linear(32, classes),
    )  # fmt: skip


def residual(classes: int):
    return nn.Sequential(*residual_trunk(), nn.Linear(32, classes))


def small_net(classes: int):
    return nn.Sequential(
        nn.Linear(6, 64), nn.ReLU(), nn.Linear(64, 32), nn.ReLU(), nn.Linear(32, classes)
    )


def initialize(network: nn.Module, seed: int) -> nn.Module:
    """Keras starting weights: Glorot uniform, and orthogonal between recurrent states."""
    torch.manual_seed(seed)
    for layer in network.modules():
        if isinstance(layer, nn.Conv1d | nn.Conv2d | nn.Linear):
            nn.init.xavier_uniform_(layer.weight)
            nn.init.zeros_(layer.bias)
        if isinstance(layer, nn.LSTM | nn.GRU):
            nn.init.xavier_uniform_(layer.weight_ih_l0)
            nn.init.orthogonal_(layer.weight_hh_l0)
            nn.init.zeros_(layer.bias_ih_l0)
            nn.init.zeros_(layer.bias_hh_l0)
            if isinstance(layer, nn.LSTM):
                nn.init.ones_(layer.bias_ih_l0[layer.hidden_size : 2 * layer.hidden_size])
    return network


def train(network: nn.Module, x: np.ndarray, y: np.ndarray, seed: int) -> nn.Module:
    """Adam, 30 epochs, batches of 64, learning rate from 0.001 to 0 along a cosine."""
    initialize(network, seed).to(DEVICE).train()
    inputs = torch.tensor(x, dtype=torch.float32, device=DEVICE)
    labels = torch.tensor(y, device=DEVICE)
    order = torch.Generator().manual_seed(seed)
    steps = EPOCHS * -(-len(y) // BATCH)
    optimizer = torch.optim.Adam(network.parameters(), RATE, eps=1e-7)
    schedule = torch.optim.lr_scheduler.CosineAnnealingLR(optimizer, steps)
    for _ in range(EPOCHS):
        for batch in torch.randperm(len(y), generator=order).to(DEVICE).split(BATCH):
            loss = nn.functional.cross_entropy(network(inputs[batch]), labels[batch])
            optimizer.zero_grad()
            loss.backward()
            nn.utils.clip_grad_norm_(network.parameters(), 1.0)
            optimizer.step()
            schedule.step()
    return network.eval()


def run(network: nn.Module, x: np.ndarray) -> np.ndarray:
    device = next(network.parameters()).device
    with torch.no_grad():
        parts = [
            network(torch.tensor(part, dtype=torch.float32, device=device)).cpu().numpy()
            for part in np.array_split(x, max(len(x) // 512, 1))
        ]
    return np.concatenate(parts)
