import uuid

from sqlalchemy import delete, func, select

from app.models.analysis import Analysis

MAX_PER_CLIENT = 50
MAX_TEXT = 200


class HistoryError(Exception):
    def __init__(self, message, status):
        super().__init__(message)
        self.status = status


def parse_client_id(value):
    try:
        return str(uuid.UUID(value or ""))
    except ValueError as error:
        raise HistoryError("Missing or invalid X-Client-Id header.", 400) from error


def is_number(value):
    return isinstance(value, (int, float)) and not isinstance(value, bool)


def clip(value):
    if isinstance(value, str) and value.strip():
        return value.strip()[:MAX_TEXT]
    return None


def check_match(match):
    summary = match.get("summary") if isinstance(match, dict) else None
    valid = (
        isinstance(summary, dict)
        and is_number(summary.get("score"))
        and isinstance(summary.get("counts"), dict)
        and isinstance(match.get("matrix"), list)
        and isinstance(match.get("gaps"), list)
    )
    if not valid:
        raise HistoryError("The match result is missing or has an unexpected format.", 400)


def check_optional(data, name):
    value = data.get(name)
    if value is not None and not isinstance(value, dict):
        raise HistoryError(f"{name} must be an object or null.", 400)
    return value


def summary_of(row):
    return {
        "id": row.id,
        "job_title": row.job_title,
        "company": row.company,
        "score": row.score,
        "counts": row.counts,
        "has_roadmap": row.roadmap is not None,
        "has_interview": row.interview is not None,
        "created_at": row.created_at.isoformat() + "Z",
        "updated_at": row.updated_at.isoformat() + "Z",
    }


def detail_of(row):
    return {**summary_of(row), "match": row.match, "roadmap": row.roadmap, "interview": row.interview}


def find(session, client_id, analysis_id):
    row = session.scalar(
        select(Analysis).where(Analysis.id == analysis_id, Analysis.client_id == client_id)
    )
    if row is None:
        raise HistoryError("Analysis not found.", 404)  # also used for other people's ids, so nothing leaks
    return row


def create(session, client_id, data):
    check_match(data.get("match"))
    roadmap = check_optional(data, "roadmap")
    interview = check_optional(data, "interview")

    count = session.scalar(
        select(func.count()).select_from(Analysis).where(Analysis.client_id == client_id)
    )
    if count >= MAX_PER_CLIENT:
        raise HistoryError(f"History is full ({MAX_PER_CLIENT} analyses). Delete an old one first.", 409)

    match = data["match"]
    row = Analysis(
        client_id=client_id,
        job_title=clip(data.get("job_title")),
        company=clip(data.get("company")),
        score=float(match["summary"]["score"]),
        counts=match["summary"]["counts"],
        match=match,
        roadmap=roadmap,
        interview=interview,
    )
    session.add(row)
    session.flush()  # fills in the id and timestamps
    return row


def update(session, client_id, analysis_id, data):
    roadmap = check_optional(data, "roadmap")
    interview = check_optional(data, "interview")
    if roadmap is None and interview is None:
        raise HistoryError("Send a roadmap or interview to save.", 400)

    row = find(session, client_id, analysis_id)
    if roadmap is not None:
        row.roadmap = roadmap
    if interview is not None:
        row.interview = interview
    session.flush()
    return row


def list_for(session, client_id):
    query = select(Analysis).where(Analysis.client_id == client_id).order_by(Analysis.updated_at.desc())
    return session.scalars(query).all()


def delete_one(session, client_id, analysis_id):
    session.delete(find(session, client_id, analysis_id))


def delete_all(session, client_id):
    return session.execute(delete(Analysis).where(Analysis.client_id == client_id)).rowcount