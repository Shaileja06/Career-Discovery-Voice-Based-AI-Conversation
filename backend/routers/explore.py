"""
routers/explore.py — Career exploration, SOP, PDF report, career detail
"""

import io
from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from typing import Optional
from schemas.api_models import (
    ExploreRequest, ExploreResponse,
    SopRequest, SopResponse,
    ReportRequest,
)
from services.conversation_store import ConversationStore
from services.gemini_service import GeminiService
from services.report_service import ReportService
from services.search_service import SearchService

router = APIRouter(prefix="/api/career", tags=["Career"])

ai = GeminiService()
search_service = SearchService()
store = ConversationStore()
report_service = ReportService()


# ── Helpers ────────────────────────────────────────────────────────────────────

def _format_resources_list(value) -> list[str]:
    if not isinstance(value, list):
        return []
    out = []
    for item in value:
        if isinstance(item, str):
            out.append(item)
        elif isinstance(item, dict):
            name = item.get("name") or item.get("title", "")
            url  = item.get("url")  or item.get("link", "")
            desc = item.get("description", "")
            if name and url:
                out.append(f"{name}: {url}")
            elif name and desc:
                out.append(f"{name} — {desc}")
            elif name:
                out.append(name)
    return out


def _format_guide(raw) -> str:
    if isinstance(raw, str):
        return raw
    if not isinstance(raw, list):
        return ""
    md = ""
    for i, item in enumerate(raw):
        if isinstance(item, dict):
            title = item.get("title") or item.get("step_name") or f"Step {i + 1}"
            desc  = item.get("description") or item.get("details", "")
            steps = item.get("actionable_steps") or item.get("sub_steps") or []
            md += f"### {title}\n"
            if desc:
                md += f"{desc}\n\n"
            for s in steps:
                md += f"- {s}\n"
            md += "\n"
        else:
            md += f"- {item}\n"
    return md


def _format_trends(raw) -> str:
    if isinstance(raw, str):
        return raw
    if not isinstance(raw, list):
        return ""
    md = ""
    for item in raw:
        if isinstance(item, dict):
            trend = item.get("trend") or item.get("title", "")
            desc  = item.get("description", "")
            if trend:
                md += f"**• {trend}**\n"
            if desc:
                md += f"  {desc}\n\n"
        else:
            md += f"• {item}\n"
    return md


# ── Schemas ────────────────────────────────────────────────────────────────────

class CareerDetailRequest(BaseModel):
    career_path: str
    conversation_id: Optional[str] = None   # to personalise with student profile


# ── Endpoints ──────────────────────────────────────────────────────────────────

@router.post("/explore", response_model=ExploreResponse)
async def explore_career_path(request: ExploreRequest):
    web_context = search_service.search_career_resources(request.career_path)
    raw = await ai.explore_career(request.career_path, web_context)

    raw_guide     = raw.get("preparation_guide", "")
    raw_resources = raw.get("resources", [])
    raw_trends    = raw.get("current_trends", "")

    extra_resources = []
    if isinstance(raw_guide, dict) and "beginner_resources" in raw_guide:
        extra_resources = raw_guide.pop("beginner_resources", [])
        raw_guide = raw_guide.get("immediate_actionable_steps", raw_guide)

    return ExploreResponse(
        career_path=request.career_path,
        cluster=raw.get("cluster"),
        preparation_guide=_format_guide(raw_guide),
        resources=_format_resources_list(raw_resources + extra_resources),
        current_trends=_format_trends(raw_trends),
        salary_range=raw.get("salary_range"),
        top_skills_required=raw.get("top_skills_required", []),
        related_paths=raw.get("related_paths", []),
        application_hints=raw.get("application_hints", []),
    )


@router.post("/detail")
async def career_detail(request: CareerDetailRequest):
    """
    Rich, personalised career breakdown — shown when clicking a career card.
    Includes day-in-life, education path, internship opportunities, resources.
    """
    student_profile = {}
    if request.conversation_id:
        session = store.get_session(request.conversation_id)
        if session:
            student_profile = session.get("profile", {})

    data = await ai.get_career_detail(request.career_path, student_profile)
    return data


@router.post("/generate-sop", response_model=SopResponse)
async def generate_sop(request: SopRequest):
    session = store.get_session(request.conversation_id)
    if not session:
        raise HTTPException(status_code=404, detail="Conversation not found")

    profile = session.get("profile")
    if not profile:
        raise HTTPException(status_code=400, detail="Profile is empty — chat more first.")

    data = await ai.generate_sop(
        profile=profile,
        target_program=request.target_program or "a competitive university program",
        word_limit=request.word_limit,
    )
    return SopResponse(
        sop_text=data.get("sop_text", ""),
        word_count=data.get("word_count", 0),
        tips=data.get("tips", []),
    )


@router.post("/download-report")
async def download_report(request: ReportRequest):
    session = store.get_session(request.conversation_id)
    if not session:
        raise HTTPException(status_code=404, detail="Conversation not found")

    profile = session.get("profile")
    history = session.get("history", [])
    if not profile:
        raise HTTPException(status_code=400, detail="Profile data is missing.")

    report_content = await ai.generate_pdf_content(profile, history)
    if "error" in report_content:
        raise HTTPException(status_code=500, detail=report_content["error"])

    pdf_bytes = report_service.generate_pdf(profile, report_content)
    buffer    = io.BytesIO(pdf_bytes)
    name      = report_content.get("student_name", "Student").replace(" ", "_")
    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="Career_Report_{name}.pdf"'},
    )