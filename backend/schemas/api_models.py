from pydantic import BaseModel
from typing import List, Dict, Optional, Any
from schemas.profile_models import LiveProfileData, CareerSuggestion


# ── Chat Flow ──────────────────────────────────────────────────────────────────

class StartChatResponse(BaseModel):
    conversation_id: str
    message: str
    stage: str = "onboarding"


class ChatRequest(BaseModel):
    conversation_id: str
    user_message: str = ""


class ChatResponse(BaseModel):
    reply: str
    status: str                      # active | ready_for_analysis | complete
    stage: str = "onboarding"
    profile_update_required: bool
    turn_number: int = 0


# ── Profile ────────────────────────────────────────────────────────────────────

class ProfileResponse(BaseModel):
    conversation_id: str
    profile: LiveProfileData
    completeness_pct: int
    top_career_paths: List[CareerSuggestion]
    sidebar_notes: List[str] = []    # ← NEW: live session notes


# ── Final Analysis Dashboard ───────────────────────────────────────────────────

class CareerRecommendation(BaseModel):
    career_path: str
    confidence_score: int
    why_this_fits: List[str]
    required_skills: List[str]
    next_steps: List[str]
    application_hints: List[str] = []   # ← NEW: SOP / essay readiness hints


class StudentProfile(BaseModel):
    name: Optional[str] = ""
    education_level: Optional[str] = ""
    board: Optional[str] = ""           # ← NEW: CBSE / IB / IGCSE
    country: Optional[str] = ""
    interests: List[str] = []
    hobbies: List[str] = []
    preferred_subjects: List[str] = []


class InferredTraits(BaseModel):
    strengths: List[str] = []
    work_preferences: List[str] = []
    learning_style: Optional[str] = ""
    personality_traits: List[str] = []  # ← NEW


class AnalysisResponse(BaseModel):
    student_profile: StudentProfile
    inferred_traits: InferredTraits
    career_recommendations: List[CareerRecommendation]


# ── Career Exploration ─────────────────────────────────────────────────────────

class ExploreRequest(BaseModel):
    career_path: str


class Resource(BaseModel):
    name: str
    url: Optional[str] = None
    description: Optional[str] = None


class ExploreResponse(BaseModel):
    career_path: str
    cluster: Optional[str] = None
    preparation_guide: str
    resources: List[str]
    current_trends: str
    salary_range: Optional[str] = None          # ← NEW
    top_skills_required: List[str] = []         # ← NEW
    related_paths: List[str] = []               # ← NEW
    application_hints: List[str] = []           # ← NEW


# ── SOP / Essay ────────────────────────────────────────────────────────────────

class SopRequest(BaseModel):
    conversation_id: str
    target_program: Optional[str] = None        # ← NEW: tailor to a specific program
    word_limit: int = 500


class SopResponse(BaseModel):
    sop_text: str
    word_count: int = 0                          # ← NEW
    tips: List[str] = []                         # ← NEW: personalisation hints


# ── PDF Report ─────────────────────────────────────────────────────────────────

class ReportRequest(BaseModel):
    conversation_id: str


# ── Job Search ─────────────────────────────────────────────────────────────────

class JobSearchRequest(BaseModel):
    query: str
    location: Optional[str] = None
    employment_type: Optional[str] = None       # FULLTIME | PARTTIME | INTERN
    date_posted: Optional[str] = "month"        # today | 3days | week | month


class JobResult(BaseModel):
    title: str
    company: str
    location: str
    employment_type: Optional[str] = None
    salary: Optional[str] = None
    description: str
    apply_link: str
    posted: Optional[str] = None
    source: str = "JSearch"


class JobSearchResponse(BaseModel):
    results: List[JobResult]
    total: int
    query: str


# ── Session History ────────────────────────────────────────────────────────────

class SessionSummary(BaseModel):
    conversation_id: str
    student_name: Optional[str] = None
    grade: Optional[str] = None
    completeness_pct: int
    top_career: Optional[str] = None
    message_count: int
    stage: str
    created_at: float
    last_active: float


class HistoryListResponse(BaseModel):
    sessions: List[SessionSummary]
    total: int


# ── Analytics ──────────────────────────────────────────────────────────────────

class SessionAnalytics(BaseModel):
    conversation_id: str
    total_turns: int
    stage: str
    stage_turn_counts: Dict[str, int]
    completeness_history: List[int]
    top_career: Optional[str]
    total_careers_discovered: int
    sidebar_notes_count: int
    session_duration_seconds: int
    message_count: int