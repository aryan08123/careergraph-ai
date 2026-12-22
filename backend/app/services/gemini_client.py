import logging

from google import genai
from google.genai import types

logger = logging.getLogger(__name__)


class ParserError(Exception):
    def __init__(self, message, status=502):
        super().__init__(message)
        self.status = status


def generate_structured(contents, instruction, schema, api_key, model):
    """Ask Gemini for JSON that matches a Pydantic schema."""
    if not api_key:
        raise ParserError("The Gemini API key is not configured.", 503)

    try:
        with genai.Client(api_key=api_key) as client:
            response = client.models.generate_content(
                model=model,
                contents=contents,
                config=types.GenerateContentConfig(
                    system_instruction=instruction,
                    response_mime_type="application/json",
                    response_schema=schema,
                ),
            )
        return schema.model_validate_json(response.text).model_dump(mode="json")
    except Exception as error:
        # Log the error type only, so user text never reaches the logs
        logger.error("Gemini call failed: %s %s", type(error).__name__, getattr(error, "code", ""))
        raise ParserError("The AI service could not process the text. Please try again.") from error

    