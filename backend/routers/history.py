"""
routers/history.py — Session history: list all sessions, replay transcript
"""

from fastapi import APIRouter, HTTPException
from schemas.api_models import HistoryListResponse, SessionSummary
from services.conversation_store import ConversationStore

router = APIRouter(prefix="/api/history", tags=["History"])
store = ConversationStore()


@router.get("/sessions", response_model=HistoryListResponse)
def list_sessions():
    """Return all live sessions (newest first)."""
    sessions = store.list_sessions()
    return HistoryListResponse(
        sessions=[SessionSummary(**s) for s in sessions],
        total=len(sessions),
    )


@router.get("/sessions/{conversation_id}/transcript")
def get_transcript(conversation_id: str):
    """Return full message transcript for a session."""
    session = store.get_session(conversation_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    transcript = store.get_transcript_text(conversation_id)
    sidebar_notes = store.get_sidebar_notes(conversation_id)
    profile = store.get_profile(conversation_id)
    completeness = store.get_profile_completeness(conversation_id)

    return {
        "conversation_id": conversation_id,
        "transcript": transcript,
        "sidebar_notes": sidebar_notes,
        "profile_completeness": completeness,
        "student_name": profile.get("name"),
        "stage": session.get("stage", "onboarding"),
        "turn_count": session.get("turn_count", 0),
    }


@router.delete("/sessions/{conversation_id}")
def clear_session(conversation_id: str):
    """Clear a specific session (for privacy / reset)."""
    from services.conversation_store import sessions
    if conversation_id not in sessions:
        raise HTTPException(status_code=404, detail="Session not found")
    del sessions[conversation_id]
    return {"deleted": conversation_id}