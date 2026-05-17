"""
WiQaya Image Model - Unit Tests
=================================
Tests for the core logic in predict.py using pytest.

No real API calls are made — the OpenRouter client is mocked so tests
run instantly without needing an API key or internet connection.

Run:
    pytest Image/src/evaluation/test_predict.py -v
"""

import pytest
from unittest.mock import MagicMock
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from predict import analyze_image


def make_client(content):
    """Create a mock OpenRouter client that returns the given string as the model response."""
    client = MagicMock()
    client.chat.completions.create.return_value.choices[0].message.content = content
    return client


def test_safe_content_clears_types():
    """Safe severity must always produce an empty types list, even if the model returns types."""
    client = make_client('{"severity": "safe", "types": ["Violence"], "reason": "normal"}')
    result = analyze_image("http://example.com/img.jpg", client)
    assert result["severity"] == "safe"
    assert result["types"] == []


def test_harmful_content_returns_types():
    """High severity content should return the correct types from the model response."""
    client = make_client('{"severity": "high", "types": ["Violence"], "reason": "harmful"}')
    result = analyze_image("http://example.com/img.jpg", client)
    assert result["severity"] == "high"
    assert result["types"] == ["Violence"]


def test_think_tags_stripped():
    """Qwen3 thinking models wrap reasoning in <think> tags — these must be stripped before parsing."""
    client = make_client('<think>reasoning</think>{"severity": "low", "types": ["Hate"], "reason": "offensive"}')
    result = analyze_image("http://example.com/img.jpg", client)
    assert result["severity"] == "low"
    assert result["error"] is None


def test_invalid_json_defaults_to_safe():
    """If the model returns unparseable output, the result must default to safe with an error message."""
    client = make_client("not valid json")
    result = analyze_image("http://example.com/img.jpg", client)
    assert result["severity"] == "safe"
    assert result["error"] == "Invalid JSON returned by model"


def test_unknown_severity_sanitized():
    """A severity label not in our defined list (model hallucination) must be sanitized to safe."""
    client = make_client('{"severity": "extreme", "types": [], "reason": "unknown"}')
    result = analyze_image("http://example.com/img.jpg", client)
    assert result["severity"] == "safe"
