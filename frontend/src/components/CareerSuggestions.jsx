import React, { useState } from "react";
import CareerDetailModal from "./CareerDetailModal";

const CareerSuggestions = ({ careers, onExplore, conversationId }) => {
  const [selected, setSelected] = useState(null); // { careerPath, matchScore }

  const hasData = careers && careers.length > 0;

  if (!hasData) {
    return (
      <div style={{
        padding: "20px 8px", display: "flex", flexDirection: "column",
        alignItems: "center", gap: "8px", textAlign: "center",
      }}>
        <p style={{ fontSize: "12px", color: "var(--text-tertiary)", lineHeight: 1.5 }}>
          Career matches will appear as we learn more about you.
        </p>
      </div>
    );
  }

  return (
    <>
      <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
        {careers.map((career, index) => {
          const pct  = Math.round((career.match_score || 0) * 100);
          const isHigh = pct >= 70;
          const isMed  = pct >= 40 && pct < 70;
          const scoreColor = isHigh ? "var(--green)" : isMed ? "var(--yellow)" : "var(--text-tertiary)";
          const barColor = isHigh
            ? "linear-gradient(90deg, var(--green), #6BDB9E)"
            : isMed
            ? "linear-gradient(90deg, var(--yellow), #EFD080)"
            : "var(--text-tertiary)";

          return (
            <div
              key={index}
              onClick={() => setSelected({ careerPath: career.career_path, matchScore: career.match_score })}
              style={{
                padding: "10px 12px", background: "var(--bg-surface)",
                border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-md)",
                cursor: "pointer", transition: "all 0.2s",
              }}
              onMouseEnter={e => {
                e.currentTarget.style.borderColor = "var(--accent-border)";
                e.currentTarget.style.transform = "translateX(2px)";
              }}
              onMouseLeave={e => {
                e.currentTarget.style.borderColor = "var(--border-subtle)";
                e.currentTarget.style.transform = "translateX(0)";
              }}
            >
              {/* Header row */}
              <div style={{ display: "flex", alignItems: "center", marginBottom: "6px", gap: "6px" }}>
                <span style={{
                  fontSize: "9px", fontWeight: 700, fontFamily: "var(--font-mono)",
                  background: "var(--accent-muted)", color: "var(--accent)",
                  padding: "1px 6px", borderRadius: "var(--radius-sm)", flexShrink: 0,
                }}>
                  #{index + 1}
                </span>
                <span style={{
                  fontSize: "12px", fontWeight: 600, color: "var(--text-primary)",
                  flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                }}>
                  {career.career_path}
                </span>
                <span style={{
                  fontSize: "11px", fontWeight: 700, fontFamily: "var(--font-mono)",
                  color: scoreColor, flexShrink: 0,
                }}>
                  {pct}%
                </span>
              </div>

              {/* Score bar */}
              <div style={{ height: "2px", background: "var(--bg-inset)", borderRadius: "2px", overflow: "hidden", marginBottom: "6px" }}>
                <div style={{ width: `${pct}%`, height: "100%", background: barColor, borderRadius: "2px", transition: "width 0.8s ease" }} />
              </div>

              {/* Signals */}
              {career.supporting_signals?.length > 0 && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: "3px" }}>
                  {career.supporting_signals.slice(0, 2).map((s, i) => (
                    <span key={i} style={{
                      fontSize: "10px", background: "var(--bg-inset)",
                      padding: "1px 6px", borderRadius: "4px", color: "var(--text-tertiary)",
                    }}>
                      {s}
                    </span>
                  ))}
                </div>
              )}

              {/* Click hint */}
              <div style={{ fontSize: "10px", color: "var(--accent)", marginTop: "6px", opacity: 0.7 }}>
                Tap for full career details →
              </div>
            </div>
          );
        })}
      </div>

      {/* Career Detail Modal */}
      {selected && (
        <CareerDetailModal
          careerPath={selected.careerPath}
          matchScore={selected.matchScore}
          conversationId={conversationId}
          onClose={() => setSelected(null)}
        />
      )}
    </>
  );
};

export default CareerSuggestions;