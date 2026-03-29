"""
services/conversation_store.py
Enhanced store — adds: session history list, sidebar notes,
stage tracking, analytics counters, TTL, and career-signal deduplication.
"""

import uuid
import time
from schemas.profile_models import ConversationState, LiveProfileData

# ── In-memory DB ──────────────────────────────────────────────────────────────
# sessions[conv_id] = {
#   "history": [{role, parts}],
#   "state":   ConversationState dict,
#   "profile": LiveProfileData dict,
#   "turn_count": int,
#   "stage": str,           # onboarding | exploration | refinement | summary
#   "sidebar_notes": [str], # live notes for the side panel
#   "created_at": float,
#   "last_active": float,
#   "completeness_history": [int],
#   "stage_turn_counts": {stage: int},
# }
sessions: dict = {}

SESSION_TTL = 7_200  # 2 hours


class ConversationStore:
    # ── Lifecycle ──────────────────────────────────────────────────────────────

    def create_session(self) -> str:
        conv_id = str(uuid.uuid4())
        now = time.time()
        sessions[conv_id] = {
            "history": [],
            "state": ConversationState().dict(),
            "profile": LiveProfileData().dict(),
            "turn_count": 0,
            "stage": "onboarding",
            "sidebar_notes": [],
            "created_at": now,
            "last_active": now,
            "completeness_history": [0],
            "stage_turn_counts": {
                "onboarding": 0,
                "exploration": 0,
                "refinement": 0,
                "summary": 0,
            },
        }
        return conv_id

    def get_session(self, conv_id: str) -> dict | None:
        s = sessions.get(conv_id)
        if s is None:
            return None
        if time.time() - s["last_active"] > SESSION_TTL:
            del sessions[conv_id]
            return None
        s["last_active"] = time.time()
        return s

    def list_sessions(self) -> list[dict]:
        """Return lightweight metadata for all live sessions (history page)."""
        self._purge_expired()
        result = []
        for cid, s in sessions.items():
            profile = s.get("profile", {})
            careers = sorted(
                profile.get("career_suggestions", []),
                key=lambda x: x.get("match_score", 0),
                reverse=True,
            )
            result.append({
                "conversation_id": cid,
                "student_name": profile.get("name"),
                "grade": profile.get("grade"),
                "completeness_pct": self.get_profile_completeness(cid),
                "top_career": careers[0].get("career_path") if careers else None,
                "message_count": len(s.get("history", [])),
                "stage": s.get("stage", "onboarding"),
                "created_at": s.get("created_at", 0),
                "last_active": s.get("last_active", 0),
            })
        return sorted(result, key=lambda x: x["last_active"], reverse=True)

    def _purge_expired(self):
        expired = [k for k, v in sessions.items()
                   if time.time() - v.get("last_active", 0) > SESSION_TTL]
        for k in expired:
            del sessions[k]

    # ── Messages ───────────────────────────────────────────────────────────────

    def add_message(self, conv_id: str, role: str, content: str):
        s = sessions.get(conv_id)
        if not s:
            return
        s["history"].append({"role": role, "parts": [content]})
        if role == "user":
            s["turn_count"] += 1
            stage = s.get("stage", "onboarding")
            s["stage_turn_counts"][stage] = s["stage_turn_counts"].get(stage, 0) + 1
        s["last_active"] = time.time()

    # ── State ──────────────────────────────────────────────────────────────────

    def update_state(self, conv_id: str, new_state: dict):
        s = sessions.get(conv_id)
        if s:
            s["state"] = new_state
            # Auto-advance stage based on is_sufficient
            if new_state.get("is_sufficient") and s["stage"] != "summary":
                s["stage"] = "summary"

    def get_stage(self, conv_id: str) -> str:
        s = sessions.get(conv_id)
        return s["stage"] if s else "onboarding"

    def set_stage(self, conv_id: str, stage: str):
        s = sessions.get(conv_id)
        if s:
            s["stage"] = stage

    # ── Sidebar Notes ──────────────────────────────────────────────────────────

    def add_sidebar_note(self, conv_id: str, note: str):
        s = sessions.get(conv_id)
        if s and note and note not in s["sidebar_notes"]:
            s["sidebar_notes"].append(note)
            # Keep last 30 notes
            s["sidebar_notes"] = s["sidebar_notes"][-30:]

    def get_sidebar_notes(self, conv_id: str) -> list[str]:
        s = sessions.get(conv_id)
        return s["sidebar_notes"] if s else []

    def set_sidebar_notes(self, conv_id: str, notes: list[str]):
        s = sessions.get(conv_id)
        if s:
            s["sidebar_notes"] = notes[-30:]

    # ── Profile ────────────────────────────────────────────────────────────────

    def get_profile(self, conv_id: str) -> dict:
        s = sessions.get(conv_id)
        return s["profile"] if s else {}

    def update_profile(self, conv_id: str, profile_patch: dict):
        s = sessions.get(conv_id)
        if not s:
            return
        existing = s["profile"]
        turn = s["turn_count"]

        for key, new_value in profile_patch.items():
            if key in ("last_updated_turn", "career_suggestions"):
                continue
            if new_value is None:
                continue

            old_value = existing.get(key)

            if isinstance(old_value, list) and isinstance(new_value, list):
                merged = list(old_value)
                for item in new_value:
                    # Coerce dicts to strings — prevents Pydantic crash on raw_signals
                    if isinstance(item, dict):
                        # Only career_suggestions list allows dicts; skip dicts in string-only fields
                        if key == "career_suggestions":
                            merged.append(item)
                        else:
                            # Convert dict to a readable string for raw_signals / other text fields
                            text_val = item.get("content") or item.get("text") or item.get("parts", [""])[0] if isinstance(item.get("parts"), list) else str(item)
                            if isinstance(text_val, str) and text_val.strip():
                                text_val = text_val.strip()[:120]  # cap length
                                if text_val.lower() not in [x.lower() for x in merged if isinstance(x, str)]:
                                    merged.append(text_val)
                    elif isinstance(item, str) and item.strip():
                        if item.lower() not in [x.lower() for x in merged if isinstance(x, str)]:
                            merged.append(item)
                existing[key] = merged
            elif isinstance(new_value, str) and new_value not in (None, "", 0):
                existing[key] = new_value
            elif not isinstance(new_value, (list, dict)) and new_value not in (None, "", 0):
                existing[key] = new_value

        # Handle career suggestions separately
        if "career_suggestions" in profile_patch:
            self._merge_career_suggestions(existing, profile_patch["career_suggestions"], turn)

        existing["last_updated_turn"] = turn
        s["profile"] = existing

        # Track completeness over time
        pct = self.get_profile_completeness(conv_id)
        s["completeness_history"].append(pct)

    def _merge_career_suggestions(self, existing_profile: dict, new_suggestions: list, turn: int):
        existing_careers = existing_profile.get("career_suggestions", [])
        career_map = {}
        for c in existing_careers:
            if isinstance(c, dict) and c.get("career_path"):
                key = c["career_path"].strip().lower()
                career_map[key] = c

        for nc in new_suggestions:
            # Validate — must be a dict with at least career_path
            if not isinstance(nc, dict):
                continue
            path = nc.get("career_path", "")
            if not isinstance(path, str) or not path.strip():
                continue

            # Validate match_score is a float
            score = nc.get("match_score", 0.0)
            try:
                score = float(score)
            except (TypeError, ValueError):
                score = 0.3

            key = path.strip().lower()
            if key in career_map:
                old = career_map[key]
                old["match_score"] = score
                # Merge supporting_signals — strings only
                old_sigs = [s for s in old.get("supporting_signals", []) if isinstance(s, str)]
                for sig in nc.get("supporting_signals", []):
                    if isinstance(sig, str) and sig.strip():
                        if sig.lower() not in [s.lower() for s in old_sigs]:
                            old_sigs.append(sig.strip())
                old["supporting_signals"] = old_sigs[:5]  # cap at 5
                old["confidence"] = nc.get("confidence", old.get("confidence", "low"))
                old["cluster"] = nc.get("cluster", old.get("cluster"))
                old["last_updated_at_turn"] = turn
                career_map[key] = old
            else:
                new_entry = {
                    "career_path": path.strip(),
                    "match_score": score,
                    "supporting_signals": [
                        s for s in nc.get("supporting_signals", [])
                        if isinstance(s, str) and s.strip()
                    ][:5],
                    "confidence": nc.get("confidence", "low"),
                    "cluster": nc.get("cluster"),
                    "first_suggested_at_turn": turn,
                    "last_updated_at_turn": turn,
                }
                career_map[key] = new_entry

        existing_profile["career_suggestions"] = sorted(
            career_map.values(),
            key=lambda x: x.get("match_score", 0),
            reverse=True,
        )

    def get_top_career_suggestions(self, conv_id: str, limit: int = 5) -> list:
        s = sessions.get(conv_id)
        if not s:
            return []
        careers = s["profile"].get("career_suggestions", [])
        return sorted(careers, key=lambda x: x.get("match_score", 0), reverse=True)[:limit]

    def get_profile_completeness(self, conv_id: str) -> int:
        s = sessions.get(conv_id)
        if not s:
            return 0
        profile = s["profile"]
        weights = {
            "name": 5, "grade": 5, "board": 3, "country": 2,
            "interests": 12, "hobbies": 8,
            "preferred_subjects": 10, "strengths": 10,
            "personality_traits": 7, "work_style_preferences": 7,
            "learning_style": 5, "values": 6,
            "career_suggestions": 20,
        }
        score = 0
        for field, weight in weights.items():
            val = profile.get(field)
            if val is None:
                continue
            if field == "career_suggestions":
                high = [c for c in val if isinstance(c, dict) and c.get("match_score", 0) >= 0.5]
                if len(high) >= 2:
                    score += weight
                elif len(high) == 1:
                    score += weight * 0.6
                elif val:
                    score += weight * 0.3
            elif isinstance(val, list):
                if len(val) >= 2:
                    score += weight
                elif len(val) == 1:
                    score += weight * 0.5
            elif isinstance(val, str) and val.strip():
                score += weight
            elif isinstance(val, (int, float)) and val:
                score += weight
        return min(int(score), 100)

    # ── Transcript ─────────────────────────────────────────────────────────────

    def get_transcript_text(self, conv_id: str) -> list:
        s = sessions.get(conv_id)
        if not s:
            return []
        return [{"sender": m["role"], "text": m["parts"][0]} for m in s["history"]]

    # ── Analytics ──────────────────────────────────────────────────────────────

    def get_analytics(self, conv_id: str) -> dict:
        s = sessions.get(conv_id)
        if not s:
            return {}
        profile = s["profile"]
        careers = sorted(
            profile.get("career_suggestions", []),
            key=lambda x: x.get("match_score", 0),
            reverse=True,
        )
        started = s.get("created_at", time.time())
        last = s.get("last_active", time.time())
        return {
            "conversation_id": conv_id,
            "total_turns": s["turn_count"],
            "stage": s["stage"],
            "stage_turn_counts": s["stage_turn_counts"],
            "completeness_history": s["completeness_history"],
            "top_career": careers[0].get("career_path") if careers else None,
            "total_careers_discovered": len(careers),
            "sidebar_notes_count": len(s["sidebar_notes"]),
            "session_duration_seconds": int(last - started),
            "message_count": len(s["history"]),
        }