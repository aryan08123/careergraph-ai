import logging
import time

from google import genai
from google.genai import types

logger = logging.getLogger(__name__)

RETRY_CODES = {429, 500, 502, 503, 504}  # busy or rate-limited: worth trying again
DELAYS = (2, 5)  # seconds to wait before the 2nd and 3rd attempt


class ParserError(Exception):
    def __init__(self, message, status=502):
        super().__init__(message)
        self.status = status


def _call(contents, instruction, schema, api_key, model) -> str:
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
    return response.text


def generate_structured(contents, instruction, schema, api_key, model):
    """Ask Gemini for JSON that matches a Pydantic schema, retrying when the service is busy."""
    if not api_key:
        raise ParserError("The Gemini API key is not configured.", 503)

    for attempt in range(len(DELAYS) + 1):
        try:
            text = _call(contents, instruction, schema, api_key, model)
            return schema.model_validate_json(text).model_dump(mode="json")
        except Exception as error:
            code = getattr(error, "code", None)
            # Log the error type only, so user text never reaches the logs
            logger.error("Gemini call failed (attempt %d): %s %s", attempt + 1, type(error).__name__, code or "")

            if code in RETRY_CODES:
                if attempt < len(DELAYS):
                    time.sleep(DELAYS[attempt])
                    continue
                raise ParserError("The AI service is busy right now. Please try again in a minute.", 503) from error
            raise ParserError("The AI service could not process the text. Please try again.") from error

        