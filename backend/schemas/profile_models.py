from pydantic import BaseModel, Field
from typing import List, Optional, Dict


class ConversationState(BaseModel):
    covered_dimensions: Dict[str, bool] = Field(
        default={
            "identity": False,      # name, grade, board, country
            "interests": False,
            "subjects": False,
            "hobbies": False,
            "strengths": False,
            "work_style": False,
            "personality": False,
            "constraints": False,   # indoor/outdoor, travel, team/solo
            "values": False,
        }
    )
    confidence_levels: Dict[str, float] = Field(
        default={
            "interests": 0.0,
            "strengths": 0.0,
            "work_style": 0.0,
            "career_fit": 0.0,
        }
    )
    next_conversational_goal: str = "introduction"
    current_phase: str = "discovery"        # discovery | recommendation | refinement | done
    is_sufficient: bool = False
    turns_without_new_info: int = 0


class AgentReasoning(BaseModel):
    """Hidden output from the LLM to manage conversation state."""
    updated_state: ConversationState
    internal_thought: str
    reply_to_user: str
    profile_update_required: bool = False
    sidebar_note: Optional[str] = None     # ← NEW: note to add to side panel


class CareerSuggestion(BaseModel):
    career_path: str
    match_score: float = 0.0
    supporting_signals: List[str] = []
    confidence: str = "low"                # low | medium | high
    cluster: Optional[str] = None         # ← NEW: Engineering | Design | Healthcare …
    scenario_question: Optional[str] = None  # ← NEW: probing scenario for refinement
    first_suggested_at_turn: int = 0
    last_updated_at_turn: int = 0


class LiveProfileData(BaseModel):
    """Incrementally built candidate profile."""
    # Identity
    name: Optional[str] = None
    age: Optional[int] = None
    grade: Optional[str] = None
    board: Optional[str] = None            # ← NEW: CBSE | IGCSE | IB | A-Level
    country: Optional[str] = None         # ← NEW
    location: Optional[str] = None

    # Academic
    preferred_subjects: List[str] = []
    disliked_subjects: List[str] = []
    academic_strengths: List[str] = []    # ← NEW

    # Personal
    interests: List[str] = []
    hobbies: List[str] = []
    extracurriculars: List[str] = []      # ← NEW: clubs, sports, volunteering

    # Psychological
    strengths: List[str] = []
    weaknesses: List[str] = []
    personality_traits: List[str] = []
    learning_style: Optional[str] = None

    # Work preferences
    work_style_preferences: List[str] = []
    work_environment: List[str] = []      # ← NEW: indoor | outdoor | remote | travel
    values: List[str] = []
    motivated_by: List[str] = []         # ← NEW: money | impact | creativity | freedom
    avoid_if_possible: List[str] = []    # ← NEW: dislikes in work context

    # Career signals
    dream_jobs_mentioned: List[str] = []
    role_models: List[str] = []
    career_suggestions: List[CareerSuggestion] = []

    # Raw signals for transparency
    raw_signals: List[str] = []
    last_updated_turn: int = 0