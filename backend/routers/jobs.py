"""
routers/jobs.py — Job & internship finder for high school students
Uses JSearch API (real listings) with Gemini fallback.
Adds student-specific search modes: internships, shadowing, competitions.
"""

import os
import httpx
from fastapi import APIRouter
from pydantic import BaseModel
from typing import Optional, List
from schemas.api_models import JobSearchRequest, JobSearchResponse, JobResult
from services.gemini_service import GeminiService

router = APIRouter(prefix="/api/jobs", tags=["Jobs"])
ai = GeminiService()

JSEARCH_KEY = os.getenv("JSEARCH_API_KEY", "")
JSEARCH_URL = "https://jsearch.p.rapidapi.com/search"


# ── Helpers ────────────────────────────────────────────────────────────────────

def _format_salary(job: dict) -> Optional[str]:
    lo = job.get("job_min_salary")
    hi = job.get("job_max_salary")
    currency = job.get("job_salary_currency", "USD")
    period   = job.get("job_salary_period", "YEAR")
    if lo and hi:
        return f"{currency} {int(lo):,} – {int(hi):,} / {period.lower()}"
    if lo:
        return f"{currency} {int(lo):,}+ / {period.lower()}"
    return None


async def _fetch_jsearch(query: str, location: str, employment_type: str, date_posted: str) -> List[JobResult]:
    params = {
        "query": f"{query} {location}".strip(),
        "num_pages": "1",
        "date_posted": date_posted or "month",
    }
    if employment_type:
        params["employment_types"] = employment_type

    headers = {
        "X-RapidAPI-Key": JSEARCH_KEY,
        "X-RapidAPI-Host": "jsearch.p.rapidapi.com",
    }
    async with httpx.AsyncClient(timeout=10.0) as client:
        r = await client.get(JSEARCH_URL, params=params, headers=headers)
        r.raise_for_status()
        data = r.json()

    results = []
    for job in data.get("data", [])[:10]:
        results.append(JobResult(
            title=job.get("job_title", ""),
            company=job.get("employer_name", ""),
            location=job.get("job_city") or job.get("job_country") or "Remote",
            employment_type=job.get("job_employment_type"),
            salary=_format_salary(job),
            description=(job.get("job_description") or "")[:300].strip() + "…",
            apply_link=job.get("job_apply_link") or job.get("job_google_link") or "#",
            posted=job.get("job_posted_at_datetime_utc", "")[:10] or None,
            source="JSearch",
        ))
    return results


# ── Student opportunity types ─────────────────────────────────────────────────

class StudentOpportunityRequest(BaseModel):
    career_field: str
    location: Optional[str] = None
    opportunity_type: str = "internship"  # internship | shadowing | competition | volunteer | course


class StudentOpportunity(BaseModel):
    title: str
    organisation: str
    type: str
    location: str
    eligibility: str
    description: str
    apply_link: str
    deadline: Optional[str] = None
    paid: Optional[bool] = None


class StudentOpportunityResponse(BaseModel):
    opportunities: List[StudentOpportunity]
    total: int
    career_field: str
    opportunity_type: str


# ── Endpoints ──────────────────────────────────────────────────────────────────

@router.post("/search", response_model=JobSearchResponse)
async def search_jobs(request: JobSearchRequest):
    """
    Real job listings via JSearch. Falls back to AI samples.
    For high school students, recommend using /opportunities for internships.
    """
    jobs: List[JobResult] = []

    if JSEARCH_KEY:
        try:
            jobs = await _fetch_jsearch(
                query=request.query,
                location=request.location or "",
                employment_type=request.employment_type or "",
                date_posted=request.date_posted or "month",
            )
        except Exception as e:
            print(f"[JSearch error] {e}")

    if not jobs:
        raw = await ai.generate_sample_jobs(
            career=request.query,
            location=request.location or "Remote",
        )
        for item in raw:
            if isinstance(item, dict):
                try:
                    jobs.append(JobResult(**item))
                except Exception:
                    pass

    return JobSearchResponse(results=jobs, total=len(jobs), query=request.query)


@router.get("/search", response_model=JobSearchResponse)
async def search_jobs_get(
    query: str, location: str = "", employment_type: str = "", date_posted: str = "month"
):
    return await search_jobs(JobSearchRequest(
        query=query, location=location or None,
        employment_type=employment_type or None, date_posted=date_posted,
    ))


@router.post("/opportunities", response_model=StudentOpportunityResponse)
async def student_opportunities(request: StudentOpportunityRequest):
    """
    High-school-focused opportunity finder.
    Generates internships, job shadowing, competitions, volunteer roles,
    and online courses relevant to the chosen career field.
    Tailored for students aged 14-18.
    """
    type_context = {
        "internship":   "paid or unpaid summer internships for high school students aged 16-18",
        "shadowing":    "job shadowing and work experience programmes for high school students",
        "competition":  "student competitions, olympiads, hackathons relevant to this field",
        "volunteer":    "volunteer roles and community projects in this field for teens",
        "course":       "free or affordable online courses, certifications, bootcamps for high schoolers",
    }.get(request.opportunity_type, "opportunities for high school students")

    location_ctx = request.location or "worldwide / online"

    prompt = f"""
You are a high school career advisor. Generate 6 realistic opportunities for a high school student (age 14-18) interested in {request.career_field}.

Opportunity type: {type_context}
Location preference: {location_ctx}

Return strict JSON array:
[
  {{
    "title": "Opportunity title",
    "organisation": "Organisation or company name",
    "type": "{request.opportunity_type}",
    "location": "City/Country or Online/Remote",
    "eligibility": "Age/grade requirements (e.g. 'Grades 10-12, age 15+')",
    "description": "2-3 sentence description of what the student will do and learn",
    "apply_link": "https://... (real URL if known, else a relevant search URL)",
    "deadline": "Rolling / Specific month / null",
    "paid": true or false or null
  }}
]

Focus on REAL, well-known programmes where possible (e.g. Google STEP, NASA Internships, Khan Academy, Coursera, etc.).
For competitions: mention actual olympiad names, hackathons, STEM fairs.
"""

    try:
        response = ai.model.generate_content(
            prompt,
            generation_config={
                "response_mime_type": "application/json",
                "max_output_tokens": 1000,
            },
        )
        raw = ai._parse_json(response.text)
        opps = []
        for item in raw:
            if isinstance(item, dict):
                try:
                    opps.append(StudentOpportunity(**item))
                except Exception:
                    pass
    except Exception as e:
        print(f"[Opportunities error] {e}")
        opps = []

    return StudentOpportunityResponse(
        opportunities=opps,
        total=len(opps),
        career_field=request.career_field,
        opportunity_type=request.opportunity_type,
    )


@router.get("/opportunity-types")
def get_opportunity_types():
    """Returns available opportunity types for the frontend dropdown."""
    return {
        "types": [
            {"id": "internship",  "label": "Internships",         "emoji": "💼"},
            {"id": "shadowing",   "label": "Job Shadowing",        "emoji": "👁️"},
            {"id": "competition", "label": "Competitions",         "emoji": "🏆"},
            {"id": "volunteer",   "label": "Volunteer Roles",      "emoji": "🤝"},
            {"id": "course",      "label": "Courses & Bootcamps",  "emoji": "📚"},
        ]
    }