import pytest

from app.services.resume_parser import ParserError, is_written_in, parse_resume


def test_only_written_skills_count():
    text = "Skills: C++, JavaScript"
    assert is_written_in("C++", text)
    assert not is_written_in("C", text)
    assert not is_written_in("Java", text)


def test_missing_key_is_reported():
    with pytest.raises(ParserError) as error:
        parse_resume("text", "", "any-model")
    assert error.value.status == 503

    