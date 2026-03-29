"""
services/gemini_service.py
- NO sleeping on quota errors — instant model rotation
- Uses only models confirmed available on free tier
- Correct model string identifiers
"""

import os
import json
import time
import asyncio
import hashlib
import logging
from typing import Optional

import google.generativeai as genai
import google.api_core.exceptions

from schemas.profile_models import AgentReasoning
from schemas.api_models import AnalysisResponse
from utils.prompts import (
    COUNSELOR_SYSTEM_PROMPT,
    ANALYSIS_SYSTEM_PROMPT,
    EXPLORE_SYSTEM_PROMPT,
    PROFILE_EXTRACTION_PROMPT,
    SOP_GENERATION_PROMPT,
    PDF_REPORT_GENERATION_PROMPT,
    JOB_FALLBACK_PROMPT,
)
from dotenv import load_dotenv

load_dotenv()
log = logging.getLogger(__name__)

# ── Model list — confirmed free-tier available, highest quota first ────────────
# gemini-1.5-flash: 1500/day free — PRIMARY
# gemini-1.5-flash-8b: 1500/day free — very fast, good fallback
# gemini-2.0-flash-lite: confirmed available
# gemini-2.0-flash: 200/day free — last resort
# Confirmed working model names for Gemini API v1beta (no -latest suffix)
# Quota (free tier, per day per project):
#   gemini-1.5-flash     → 1500 req/day  ← PRIMARY, highest quota
#   gemini-1.5-flash-8b  → 1500 req/day  ← fast & cheap
#   gemini-2.0-flash-lite → varies
#   gemini-2.0-flash     → 200 req/day
_MODEL_PRIORITY = [
    "gemini-2.5-pro",  # 1000 req/day free — highest quota
    "gemini-2.5-flash",                      # 250 req/day free
    "gemini-2.5-flash-lite",                        # 100 req/day free — last resort
]
# ── Collect all API keys from env ─────────────────────────────────────────────
_API_KEYS: list[str] = []
for i in range(1, 10):
    suffix = "" if i == 1 else f"_{i}"
    key = os.getenv(f"GOOGLE_API_KEY{suffix}", "")
    if key:
        _API_KEYS.append(key)

if not _API_KEYS:
    raise ValueError("GOOGLE_API_KEY not set in .env")

log.info(f"[GeminiService] {len(_API_KEYS)} key(s), models: {_MODEL_PRIORITY}")

# ── Response cache (explore + detail only) ────────────────────────────────────
_cache: dict[str, tuple] = {}
_CACHE_TTL = 3600


def _cache_get(key: str) -> Optional[dict]:
    e = _cache.get(key)
    if e and (time.time() - e[1]) < _CACHE_TTL:
        return e[0]
    return None


def _cache_set(key: str, val):
    _cache[key] = (val, time.time())
    if len(_cache) > 100:
        oldest = sorted(_cache.items(), key=lambda x: x[1][1])[:30]
        for k, _ in oldest:
            del _cache[k]


def _ck(text: str) -> str:
    return hashlib.md5(text.encode()).hexdigest()


# ── Token budgets ─────────────────────────────────────────────────────────────
_T = {
    "counselor": 4096,   # increased — full state JSON + reply was hitting 1500 limit
    "profile":   2048,   # needs room for career_suggestions array
    "explore":   2000,
    "detail":    2000,
    "analysis":  1500,
    "sop":       1500,
    "pdf":       2500,
    "jobs":      1000,
}


# ── Core call — NO sleeping, instant rotation ─────────────────────────────────

async def _call(prompt: str, max_tokens: int) -> str:
    """
    Tries every (model, key) combination WITHOUT sleeping.
    On quota error: immediately try next key, then next model.
    Returns text or raises RuntimeError if all exhausted.
    """
    errors = []

    for model_name in _MODEL_PRIORITY:
        for key in _API_KEYS:
            try:
                genai.configure(api_key=key)
                model = genai.GenerativeModel(model_name)
                resp = model.generate_content(
                    prompt,
                    generation_config={
                        "response_mime_type": "application/json",
                        "max_output_tokens": max_tokens,
                    },
                )
                log.info(f"[OK] {model_name}")
                return resp.text

            except google.api_core.exceptions.ResourceExhausted:
                log.warning(f"[Quota] {model_name} key ...{key[-4:]} — skipping")
                continue  # instantly try next key

            except google.api_core.exceptions.NotFound:
                log.warning(f"[NotFound] {model_name} — skipping model")
                break  # model doesn't exist, skip all keys for this model

            except google.api_core.exceptions.InvalidArgument as e:
                log.warning(f"[InvalidArg] {model_name}: {e}")
                break

            except Exception as e:
                log.error(f"[Error] {model_name}: {e}")
                errors.append(str(e))
                continue

    raise RuntimeError(f"All models exhausted. Last errors: {errors[-3:]}")


def _parse_json(text: str):
    """Parse JSON; auto-repairs truncated LLM responses."""
    clean = text.strip()
    for fence in ("```json", "```"):
        if clean.startswith(fence):
            clean = clean[len(fence):]
    if clean.endswith("```"):
        clean = clean[:-3]
    clean = clean.strip()
    try:
        return json.loads(clean)
    except json.JSONDecodeError:
        pass
    # Repair truncated JSON (hit by max_output_tokens)
    repaired = _repair_json(clean)
    try:
        return json.loads(repaired)
    except json.JSONDecodeError as e:
        raise ValueError(f"JSON unrecoverable: {e} | snippet: {clean[:200]}")


def _repair_json(text: str) -> str:
    """Close unclosed strings/arrays/objects from truncated LLM output."""
    result = []
    in_string = False
    escape_next = False
    for ch in text:
        if escape_next:
            result.append(ch)
            escape_next = False
            continue
        if ch == chr(92):          # backslash
            escape_next = True
            result.append(ch)
            continue
        if ch == chr(34):          # double-quote
            in_string = not in_string
        result.append(ch)
    if in_string:
        result.append(chr(34))     # close unterminated string

    partial = "".join(result).rstrip().rstrip(",")

    stack = []
    in_str = False
    esc = False
    for ch in partial:
        if esc:
            esc = False
            continue
        if ch == chr(92):
            esc = True
            continue
        if ch == chr(34):
            in_str = not in_str
            continue
        if not in_str:
            if ch in ("{", "["):
                stack.append("}" if ch == "{" else "]")
            elif ch in ("}", "]"):
                if stack and stack[-1] == ch:
                    stack.pop()
    partial += "".join(reversed(stack))
    return partial


def _ck(text: str) -> str:
    return hashlib.md5(text.encode()).hexdigest()


# ── Token budgets ─────────────────────────────────────────────────────────────
_T = {
    "counselor": 2048,   # increased — full state JSON + reply was hitting 1500 limit
    "profile":   2048,   # needs room for career_suggestions array
    "explore":   2000,
    "detail":    2000,
    "analysis":  1500,
    "sop":       1500,
    "pdf":       2500,
    "jobs":      1000,
}


# ── Core call — NO sleeping, instant rotation ─────────────────────────────────

async def _call(prompt: str, max_tokens: int) -> str:
    """
    Tries every (model, key) combination WITHOUT sleeping.
    On quota error: immediately try next key, then next model.
    Returns text or raises RuntimeError if all exhausted.
    """
    errors = []

    for model_name in _MODEL_PRIORITY:
        for key in _API_KEYS:
            try:
                genai.configure(api_key=key)
                model = genai.GenerativeModel(model_name)
                resp = model.generate_content(
                    prompt,
                    generation_config={
                        "response_mime_type": "application/json",
                        "max_output_tokens": max_tokens,
                    },
                )
                log.info(f"[OK] {model_name}")
                return resp.text

            except google.api_core.exceptions.ResourceExhausted:
                log.warning(f"[Quota] {model_name} key ...{key[-4:]} — skipping")
                continue  # instantly try next key

            except google.api_core.exceptions.NotFound:
                log.warning(f"[NotFound] {model_name} — skipping model")
                break  # model doesn't exist, skip all keys for this model

            except google.api_core.exceptions.InvalidArgument as e:
                log.warning(f"[InvalidArg] {model_name}: {e}")
                break

            except Exception as e:
                log.error(f"[Error] {model_name}: {e}")
                errors.append(str(e))
                continue

    raise RuntimeError(f"All models exhausted. Last errors: {errors[-3:]}")


def _parse_json(text: str) -> dict | list:
    """Parse JSON with automatic repair for truncated LLM responses."""
    clean = text.strip()
    # Strip markdown fences
    for fence in ("```json", "```"):
        if clean.startswith(fence):
            clean = clean[len(fence):]
    if clean.endswith("```"):
        clean = clean[:-3]
    clean = clean.strip()

    # Try direct parse first
    try:
        return json.loads(clean)
    except json.JSONDecodeError:
        pass

    # Attempt to repair truncated JSON by closing open brackets/braces
    repaired = _repair_json(clean)
    try:
        return json.loads(repaired)
    except json.JSONDecodeError as e:
        raise ValueError(f"JSON parse failed even after repair: {e}\nRaw (first 300): {clean[:300]}")


def _repair_json(text: str) -> str:
    """
    Closes unclosed JSON strings, arrays, and objects.
    Handles the common case of LLM output being cut off by max_output_tokens.
    """
    # Close any unclosed string (odd number of unescaped quotes)
    result = []
    in_string = False
    escape_next = False

    for char in text:
        if escape_next:
            result.append(char)
            escape_next = False
            continue
        if char == "\\":
            escape_next = True
            result.append(char)
            continue
        if char == '"':
            in_string = not in_string
        result.append(char)

    if in_string:
        result.append('"')  # close unterminated string

    partial = "".join(result).rstrip().rstrip(",")

    # Count open brackets and braces to close them
    stack = []
    in_str = False
    esc = False
    for ch in partial:
        if esc:
            esc = False
            continue
        if ch == "\\":
            esc = True
            continue
        if ch == '"':
            in_str = not in_str
            continue
        if not in_str:
            if ch in ("{", "["):
                stack.append("}" if ch == "{" else "]")
            elif ch in ("}", "]"):
                if stack and stack[-1] == ch:
                    stack.pop()

    # Append closers in reverse order
    partial += "".join(reversed(stack))
    return partial


def _trim(history: list, n: int) -> list:
    return history[-n:] if len(history) > n else history


def _compact(profile: dict) -> dict:
    return {
        k: v for k, v in profile.items()
        if v not in (None, [], "", 0)
        and k not in ("raw_signals", "last_updated_turn")
    }


# ── GeminiService ──────────────────────────────────────────────────────────────

class GeminiService:
    def __init__(self):
        genai.configure(api_key=_API_KEYS[0])

    # ── Counselor ──────────────────────────────────────────────────────────────

    async def generate_counselor_response(
        self, history: list, current_state: dict
    ) -> AgentReasoning:
        # Trim to last 10 messages (5 exchanges) to save input tokens
        trimmed = _trim(history, 10)
        dims = current_state.get("covered_dimensions", {})
        covered = [k for k, v in dims.items() if v]
        phase = current_state.get("current_phase", "discovery")
        sufficient = current_state.get("is_sufficient", False)
        # Compact state — saves ~100 input tokens vs full dict serialization
        state_str = f"phase={phase} covered=[{','.join(covered) or 'none'}] sufficient={sufficient}"

        # Compact history — only role + text, strip "parts" wrapper
        compact_history = []
        for m in trimmed:
            role = m.get("role", "")
            parts = m.get("parts", [])
            text = parts[0] if parts else m.get("content", "")
            if isinstance(text, str):
                compact_history.append({"r": role[0], "t": text[:500]})  # "u" or "m", capped text

        prompt = (
            f"{COUNSELOR_SYSTEM_PROMPT}\n\n"
            f"STATE: {state_str}\n"
            f"HISTORY:{json.dumps(compact_history, separators=(',',':'))}\n"
            "Output compact JSON only."
        )

        try:
            text = await _call(prompt, _T["counselor"])
            data = _parse_json(text)
            return AgentReasoning(**data)
        except RuntimeError:
            return AgentReasoning(
                updated_state=current_state,
                internal_thought="All models quota exhausted",
                reply_to_user="I'm catching my breath! Please type your message again.",
                profile_update_required=False,
                sidebar_note=None,
            )
        except Exception as e:
            log.error(f"[Counselor parse] {e}")
            # Last-ditch: try to extract reply_to_user with regex if JSON is broken
            import re
            try:
                # Try to grab reply_to_user even from malformed JSON
                match = re.search(r'"reply_to_user"\s*:\s*"((?:[^"\\]|\\.)*)"', text, re.DOTALL)
                reply = match.group(1) if match else "Could you tell me a bit more about that?"
                # Unescape basic sequences
                reply = reply.replace("\\n", " ").replace('\\"', '"')
            except Exception:
                reply = "Could you tell me a bit more about that?"
            return AgentReasoning(
                updated_state=current_state,
                internal_thought=f"Parse error: {e}",
                reply_to_user=reply,
                profile_update_required=False,
                sidebar_note=None,
            )

    # ── Profile extraction ─────────────────────────────────────────────────────

    async def extract_profile_patch(
        self, history: list, existing_profile: dict
    ) -> dict:
        """
        Restores original behaviour: sends full profile + recent history,
        asks Gemini to proactively suggest 2-5 career matches based on all signals.
        """
        # Last 6 messages for context (same as original code)
        recent_history = history[-6:] if len(history) > 6 else history

        # Compact profile — strip raw_signals to keep tokens down but keep everything else
        compact_profile = {
            k: v for k, v in existing_profile.items()
            if k != "raw_signals" and v not in (None, [], "", 0)
        }

        prompt = f"""
{PROFILE_EXTRACTION_PROMPT}

EXISTING PROFILE (do NOT repeat unless correcting. UPDATE career scores if new info changes them):
{json.dumps(compact_profile)}

RECENT CONVERSATION:
{json.dumps(recent_history)}

Extract new information AND provide updated career_suggestions with match_scores.
Consider the FULL existing profile + new signals when scoring careers.
Suggest 2-5 career paths proactively based on ALL profile signals collected so far.
Even if the student hasn't explicitly named a career, infer from their interests/strengths.
"""

        try:
            text = await _call(prompt, _T["profile"])
            patch = _parse_json(text)
            if not isinstance(patch, dict):
                return {}
            # Ensure career_suggestions is always a valid list
            if "career_suggestions" in patch:
                if not isinstance(patch["career_suggestions"], list):
                    patch["career_suggestions"] = []
            return patch
        except Exception as e:
            log.error(f"[Profile extract] {e}")
            return {}
    # ── Analysis ───────────────────────────────────────────────────────────────

    async def analyze_transcript(self, transcript: list) -> AnalysisResponse:
        trimmed = transcript[-20:]
        prompt = f"{ANALYSIS_SYSTEM_PROMPT}\n\nTRANSCRIPT:\n{json.dumps(trimmed)}"
        text = await _call(prompt, _T["analysis"])
        return AnalysisResponse(**_parse_json(text))

    # ── Career exploration (cached) ────────────────────────────────────────────

    async def explore_career(self, career: str, search_context: str) -> dict:
        ck = _ck(f"explore:{career}")
        cached = _cache_get(ck)
        if cached:
            return cached

        ctx = search_context[:500]
        prompt = (
            f"{EXPLORE_SYSTEM_PROMPT}\n\n"
            f"CAREER: {career}\nCONTEXT:\n{ctx}\nReturn JSON."
        )

        try:
            text = await _call(prompt, _T["explore"])
            result = _parse_json(text)
            _cache_set(ck, result)
            return result
        except Exception as e:
            log.error(f"[Explore] {e}")
            return {}

    # ── Career detail (cached) ─────────────────────────────────────────────────

    async def get_career_detail(self, career_path: str, student_profile: dict) -> dict:
        ck = _ck(f"detail:{career_path}")
        cached = _cache_get(ck)
        if cached:
            return cached

        compact = _compact(student_profile)
        prompt = f"""You are a career advisor for high school students.
STUDENT: {json.dumps(compact)}
CAREER: {career_path}

Return JSON:
{{
  "career_path": "{career_path}",
  "tagline": "one sentence",
  "cluster": "Engineering|Design|Business|Healthcare|Social Sciences|Arts|Law|Education|Other",
  "why_perfect_for_student": "2-3 sentences",
  "day_in_life": "3-4 sentences",
  "salary_range": "entry to senior",
  "growth_outlook": "1 sentence",
  "top_skills": ["s1","s2","s3","s4","s5"],
  "education_path": [
    {{"stage":"High School","action":"what to do now"}},
    {{"stage":"Undergraduate","action":"best degrees"}},
    {{"stage":"Early Career","action":"first steps"}}
  ],
  "internship_opportunities": [
    {{"org":"org name","type":"Internship","how_to_find":"where to look"}},
    {{"org":"org name","type":"Programme","how_to_find":"where to look"}},
    {{"org":"org name","type":"Competition","how_to_find":"where to look"}}
  ],
  "resources": [
    {{"name":"name","url":"https://...","type":"Course|Book|Community|YouTube"}},
    {{"name":"name","url":"https://...","type":"Course|Book|Community|YouTube"}},
    {{"name":"name","url":"https://...","type":"Course|Book|Community|YouTube"}}
  ],
  "related_careers": ["c1","c2","c3"],
  "application_hints": ["hint1","hint2","hint3"]
}}"""

        try:
            text = await _call(prompt, _T["detail"])
            result = _parse_json(text)
            _cache_set(ck, result)
            return result
        except Exception as e:
            log.error(f"[Detail] {e}")
            return {"error": str(e), "career_path": career_path}

    # ── SOP ────────────────────────────────────────────────────────────────────

    async def generate_sop(
        self,
        profile: dict,
        target_program: str = "a competitive university program",
        word_limit: int = 500,
    ) -> dict:
        compact = _compact(profile)
        prompt = SOP_GENERATION_PROMPT.format(
            profile_json=json.dumps(compact),
            target_program=target_program,
            word_limit=word_limit,
        )
        try:
            text = await _call(prompt, _T["sop"])
            data = _parse_json(text)
            if "sop_text" in data and not data.get("word_count"):
                data["word_count"] = len(data["sop_text"].split())
            return data
        except RuntimeError:
            return {
                "sop_text": "Essay generation temporarily unavailable. Please wait a minute and retry.",
                "word_count": 0,
                "tips": []
            }
        except Exception as e:
            return {"sop_text": f"Error: {e}", "word_count": 0, "tips": []}

    # ── PDF ────────────────────────────────────────────────────────────────────

    async def generate_pdf_content(self, profile: dict, history: list) -> dict:
        recent = history[-14:]
        compact = _compact(profile)
        prompt = PDF_REPORT_GENERATION_PROMPT.format(
            profile_json=json.dumps(compact),
            history_json=json.dumps(recent),
        )
        try:
            text = await _call(prompt, _T["pdf"])
            return _parse_json(text)
        except Exception as e:
            return {"error": str(e)}

    # ── Job fallback ───────────────────────────────────────────────────────────

    async def generate_sample_jobs(self, career: str, location: str) -> list:
        ck = _ck(f"jobs:{career}:{location}")
        cached = _cache_get(ck)
        if cached:
            return cached

        prompt = JOB_FALLBACK_PROMPT.format(
            career=career,
            location=location or "Remote"
        )
        try:
            text = await _call(prompt, _T["jobs"])
            result = _parse_json(text)
            _cache_set(ck, result)
            return result
        except Exception as e:
            return []