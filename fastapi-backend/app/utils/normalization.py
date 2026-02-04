"""
Normalization utilities for environmental data.
"""
from typing import Optional


def clamp(value: float, min_val: float = 0.0, max_val: float = 1.0) -> float:
    """Clamp value between min and max."""
    return max(min_val, min(max_val, value))


def normalize_range(value: Optional[float], min_val: float, max_val: float) -> Optional[float]:
    """Normalize value from [min_val, max_val] to [0, 1]."""
    if value is None:
        return None
    normalized = (value - min_val) / (max_val - min_val)
    return clamp(normalized)


def safe_divide(numerator: float, denominator: float, default: float = 0.0) -> float:
    """Safe division with default value for zero denominator."""
    if denominator == 0:
        return default
    return numerator / denominator
