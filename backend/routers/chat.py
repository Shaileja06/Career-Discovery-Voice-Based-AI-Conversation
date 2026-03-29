"""
routers/chat.py — Enhanced chat endpoints
"""

from fastapi import APIRouter, HTTPException
from schemas.api_models import (
    StartChatResponse, ChatRequest, ChatResponse,
    AnalysisResponse, ProfileResponse,
)
from schemas.profile_models import LiveProfileData, CareerSuggestion
from services.conversation_store import ConversationStore
from services.gemini_service import GeminiService

router = APIRouter(prefix="/api/chat", tags=["Chat"])

store = ConversationStore()
ai = GeminiService()


def _sanitize_profile(profile: dict) -> dict:
    """
    Ensures all list fields contain only strings (not dicts).
    Prevents Pydantic ValidationError when LLM puts message objects into raw_signals.
    """
    STRING_LIST_FIELDS = [
        "interests", "hobbies", "extracurriculars",
        "preferred_subjects", "disliked_subjects", "academic_strengths",
        "strengths", "weaknesses", "personality_traits",
        "work_style_preferences", "work_environment", "values",
        "motivated_by", "avoid_if_possible", "dream_jobs_mentioned",
        "role_models", "raw_signals",
    ]
    cleaned = dict(profile)
    for field in STRING_LIST_FIELDS:
        raw = cleaned.get(field)
        if not isinstance(raw, list):
            continue
        safe = []
        for item in raw:
            if isinstance(item, str) and item.strip():
                safe.append(item.strip())
            elif isinstance(item, dict):
                # Extract text from common dict shapes the LLM returns
                text = (
                    item.get("content")
                    or item.get("text")
                    or item.get("signal")
                    or item.get("value")
                    or (item.get("parts", [""])[0] if isinstance(item.get("parts"), list) else None)
                )
                if isinstance(text, str) and text.strip():
                    safe.append(text.strip()[:150])
        cleaned[field] = safe
    return cleaned


@router.post("/start", response_model=StartChatResponse)
async def start_chat():
    conv_id = store.create_session()

    greeting = (
        "Hi! I'm Ivy, your personal career guide 👋 "
        "I'll ask you a few questions to help uncover career paths that truly fit you — "
        "no right or wrong answers here! To start: what's your name and what grade are you in?"
    )

    store.add_message(conv_id, "model", greeting)
    store.add_sidebar_note(conv_id, "Session started")

    return StartChatResponse(
        conversation_id=conv_id,
        message=greeting,
        stage="onboarding",
    )


@router.post("/message", response_model=ChatResponse)
async def send_message(request: ChatRequest):
    session = store.get_session(request.conversation_id)
    if not session:
        raise HTTPException(status_code=404, detail="Conversation not found")

    store.add_message(request.conversation_id, "user", request.user_message)

    agent_output = await ai.generate_counselor_response(
        history=session["history"],
        current_state=session["state"],
    )

    store.update_state(request.conversation_id, agent_output.updated_state.dict())
    store.add_message(request.conversation_id, "model", agent_output.reply_to_user)

    # Persist sidebar note if the AI generated one
    if agent_output.sidebar_note:
        store.add_sidebar_note(request.conversation_id, agent_output.sidebar_note)

    turn = session["turn_count"]
    status = "ready_for_analysis" if agent_output.updated_state.is_sufficient else "active"
    stage = agent_output.updated_state.current_phase

    return ChatResponse(
        reply=agent_output.reply_to_user,
        status=status,
        stage=stage,
        profile_update_required=agent_output.profile_update_required,
        turn_number=turn,
    )


@router.post("/profile/update", response_model=ProfileResponse)
async def update_profile(request: ChatRequest):
    session = store.get_session(request.conversation_id)
    if not session:
        raise HTTPException(status_code=404, detail="Conversation not found")

    existing_profile = store.get_profile(request.conversation_id)

    # Extract new signals + career suggestions
    patch = await ai.extract_profile_patch(
        history=session["history"],
        existing_profile=existing_profile,
    )

    # Sidebar notes extracted by the profile extractor
    extracted_notes = patch.pop("sidebar_notes", [])
    for note in extracted_notes:
        store.add_sidebar_note(request.conversation_id, note)

    store.update_profile(request.conversation_id, patch)

    updated_profile = store.get_profile(request.conversation_id)
    completeness = store.get_profile_completeness(request.conversation_id)
    top_careers = store.get_top_career_suggestions(request.conversation_id, limit=5)
    sidebar_notes = store.get_sidebar_notes(request.conversation_id)

    career_models = []
    for c in top_careers:
        try:
            career_models.append(CareerSuggestion(**c))
        except Exception:
            pass

    return ProfileResponse(
        conversation_id=request.conversation_id,
        profile=LiveProfileData(**_sanitize_profile(updated_profile)),
        completeness_pct=completeness,
        top_career_paths=career_models,
        sidebar_notes=sidebar_notes,
    )


@router.get("/profile/{conversation_id}", response_model=ProfileResponse)
async def get_profile(conversation_id: str):
    session = store.get_session(conversation_id)
    if not session:
        raise HTTPException(status_code=404, detail="Conversation not found")

    profile = store.get_profile(conversation_id)
    completeness = store.get_profile_completeness(conversation_id)
    top_careers = store.get_top_career_suggestions(conversation_id, limit=5)
    sidebar_notes = store.get_sidebar_notes(conversation_id)

    career_models = []
    for c in top_careers:
        try:
            career_models.append(CareerSuggestion(**c))
        except Exception:
            pass

    return ProfileResponse(
        conversation_id=conversation_id,
        profile=LiveProfileData(**_sanitize_profile(profile)),
        completeness_pct=completeness,
        top_career_paths=career_models,
        sidebar_notes=sidebar_notes,
    )


@router.post("/analyze", response_model=AnalysisResponse)
async def analyze_chat(request: ChatRequest):
    session = store.get_session(request.conversation_id)
    if not session:
        raise HTTPException(status_code=404, detail="Conversation not found")

    transcript = store.get_transcript_text(request.conversation_id)
    return await ai.analyze_transcript(transcript)