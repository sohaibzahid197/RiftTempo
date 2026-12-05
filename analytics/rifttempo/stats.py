"""Small, dependency-free statistics helpers."""
from __future__ import annotations

import math
from statistics import median


def wilson(successes: int, n: int, z: float = 1.96) -> tuple[float, float] | None:
    """95% Wilson score interval for a proportion; None when n == 0."""
    if n <= 0:
        return None
    p = successes / n
    denom = 1 + z * z / n
    centre = (p + z * z / (2 * n)) / denom
    half = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / denom
    return (max(0.0, centre - half), min(1.0, centre + half))


def reliability(n: int) -> str:
    """Sample-size label shown next to every rate in the UI."""
    if n < 5:
        return "insufficient"
    if n < 10:
        return "low"
    if n < 25:
        return "moderate"
    return "solid"


def rate(successes: int, n: int) -> dict:
    ci = wilson(successes, n)
    return {
        "k": successes,
        "n": n,
        "rate": successes / n if n else None,
        "ci": list(ci) if ci else None,
        "reliability": reliability(n),
    }


def med(values: list[float]) -> float | None:
    vals = [v for v in values if v is not None]
    return float(median(vals)) if vals else None


def mean(values: list[float]) -> float | None:
    vals = [v for v in values if v is not None]
    return sum(vals) / len(vals) if vals else None
