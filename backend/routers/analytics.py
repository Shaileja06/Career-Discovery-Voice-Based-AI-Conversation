"""
routers/analytics.py — Per-session engagement analytics
"""

from fastapi import APIRouter, HTTPException
from schemas.api_models import SessionAnalytics
from services.conversation_store import ConversationStore

router = APIRouter(prefix="/api/analytics", tags=["Analytics"])
store = ConversationStore()


@router.get("/{conversation_id}", response_model=SessionAnalytics)
def get_session_analytics(conversation_id: str):
    """
    Returns engagement analytics for a session:
    - Turn counts per stage
    - Profile completeness growth over time
    - Total careers discovered, notes generated
    - Session duration
    """
    session = store.get_session(conversation_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    data = store.get_analytics(conversation_id)
    return SessionAnalytics(**data)


@router.get("/")
def get_global_stats():
    """Aggregate stats across all active sessions."""
    sessions = store.list_sessions()
    if not sessions:
        return {"total_sessions": 0, "avg_completeness": 0, "avg_turns": 0}

    avg_comp = sum(s["completeness_pct"] for s in sessions) / len(sessions)
    avg_turns = sum(s["message_count"] for s in sessions) / len(sessions)
    stages = {}
    for s in sessions:
        stage = s.get("stage", "onboarding")
        stages[stage] = stages.get(stage, 0) + 1

    return {
        "total_sessions": len(sessions),
        "avg_completeness": round(avg_comp, 1),
        "avg_turns": round(avg_turns, 1),
        "sessions_by_stage": stages,
    }