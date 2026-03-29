"""
services/search_service.py — Web search for career context
"""

import logging
from duckduckgo_search import DDGS


class SearchService:
    def __init__(self):
        self.ddgs = DDGS()

    def search_career_resources(self, query: str) -> str:
        """
        Fetch web context for the career exploration endpoint.
        Searches for both current trends and learning resources.
        Returns a formatted string for the LLM to consume.
        """
        try:
            trend_results = self.ddgs.text(
                f"{query} career trends 2025 job market",
                max_results=3,
            )
            learn_results = self.ddgs.text(
                f"how to become {query} learning path courses",
                max_results=3,
            )
            salary_results = self.ddgs.text(
                f"{query} average salary entry level senior 2025",
                max_results=2,
            )

            lines = []
            if trend_results:
                lines.append("=== TRENDS ===")
                lines += [f"- {r['title']}: {r['body']}" for r in trend_results]
            if learn_results:
                lines.append("=== LEARNING PATH ===")
                lines += [f"- {r['title']}: {r['body']}" for r in learn_results]
            if salary_results:
                lines.append("=== SALARY ===")
                lines += [f"- {r['title']}: {r['body']}" for r in salary_results]

            return "\n".join(lines) if lines else "No web results. Use general knowledge."

        except Exception as e:
            logging.warning(f"[SearchService] DuckDuckGo error: {e}")
            return "Web search unavailable. Use general knowledge for this career."