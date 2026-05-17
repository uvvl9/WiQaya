"""
WiQaya Text Pipeline - Unit Tests
====================================
Tests for the core logic in pipeline_predict.py using pytest.

No real models are loaded — the tokenizer and model are mocked so tests
run instantly without needing the fine-tuned MARBERT weights.

Run:
    pytest Text/src/evaluation/test_pipeline_predict.py -v
"""

import pytest
import torch
from unittest.mock import MagicMock
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pipeline_predict import predict_level, run_pipeline


def make_mocks(probs):
    """
    Create a mock tokenizer and model that return the given probability distribution.
    Uses log(probs) as logits so that softmax recovers the original probs exactly.
    """
    tokenizer = MagicMock()
    tokenizer.return_value = {"input_ids": torch.zeros(1, 5, dtype=torch.long)}
    mock_output = MagicMock()
    mock_output.logits = torch.log(torch.tensor([probs]))
    model = MagicMock()
    model.return_value = mock_output
    return tokenizer, model


def test_safe_prediction():
    """When the safe class has the highest probability, the result must be safe."""
    tokenizer, model = make_mocks([0.80, 0.10, 0.05, 0.05])
    label, _ = predict_level("hello", tokenizer, model)
    assert label == "safe"


def test_high_confidence_harmful():
    """When a harmful class clearly dominates and passes both thresholds, it must be returned as-is."""
    tokenizer, model = make_mocks([0.05, 0.05, 0.10, 0.80])
    label, _ = predict_level("harmful text", tokenizer, model)
    assert label == "high"


def test_low_confidence_overrides_to_safe():
    """If the top harmful class is below the confidence threshold (0.65), override the result to safe."""
    tokenizer, model = make_mocks([0.20, 0.15, 0.50, 0.15])
    label, _ = predict_level("ambiguous", tokenizer, model)
    assert label == "safe"


def test_pipeline_skips_type_for_safe():
    """Safe content must exit the pipeline early — the type model should never be called."""
    level_tok, level_mod = make_mocks([0.90, 0.03, 0.04, 0.03])
    type_tok, type_mod = MagicMock(), MagicMock()
    result = run_pipeline("safe text", level_tok, level_mod, type_tok, type_mod)
    assert result["level"] == "safe"
    assert result["type"] is None
    type_mod.assert_not_called()


def test_pipeline_runs_type_for_harmful():
    """Harmful content must run both the level model and the type model and return full results."""
    level_tok, level_mod = make_mocks([0.05, 0.05, 0.10, 0.80])
    type_tok, type_mod = make_mocks([0.70, 0.10, 0.05, 0.10, 0.05])
    result = run_pipeline("harmful", level_tok, level_mod, type_tok, type_mod)
    assert result["level"] == "high"
    assert result["type"] is not None
    assert result["type_probs"] is not None
