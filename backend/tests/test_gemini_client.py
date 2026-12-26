import pytest
from pydantic import BaseModel

from app.services import gemini_client
from app.services.gemini_client import ParserError, generate_structured


class Answer(BaseModel):
    value: int


class FakeAPIError(Exception):
    def __init__(self, code):
        super().__init__(f"error {code}")
        self.code = code


def script(monkeypatch, outcomes):
    """Make each call to Gemini return or raise the next item in `outcomes`."""
    calls, sleeps = [], []

    def fake_call(*args):
        outcome = outcomes[len(calls)]
        calls.append(1)
        if isinstance(outcome, Exception):
            raise outcome
        return outcome

    monkeypatch.setattr(gemini_client, "_call", fake_call)
    monkeypatch.setattr(gemini_client.time, "sleep", sleeps.append)
    return calls, sleeps


def run():
    return generate_structured("text", "instruction", Answer, "key", "model")


def test_retries_when_busy_then_succeeds(monkeypatch):
    calls, sleeps = script(monkeypatch, [FakeAPIError(503), FakeAPIError(503), '{"value": 7}'])
    assert run() == {"value": 7}
    assert len(calls) == 3 and sleeps == [2, 5]


def test_gives_up_after_three_attempts(monkeypatch):
    calls, _ = script(monkeypatch, [FakeAPIError(503)] * 3)
    with pytest.raises(ParserError) as error:
        run()
    assert error.value.status == 503 and "busy" in str(error.value)
    assert len(calls) == 3


def test_does_not_retry_other_errors(monkeypatch):
    calls, sleeps = script(monkeypatch, [FakeAPIError(400)])
    with pytest.raises(ParserError) as error:
        run()
    assert error.value.status == 502
    assert len(calls) == 1 and sleeps == []


def test_missing_key_is_reported():
    with pytest.raises(ParserError) as error:
        generate_structured("text", "instruction", Answer, "", "model")
    assert error.value.status == 503

    