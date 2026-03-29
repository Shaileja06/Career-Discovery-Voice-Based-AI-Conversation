import React, { useState, useEffect } from "react";
import axios from "axios";

const API_BASE = process.env.REACT_APP_API_URL || "http://localhost:8000";

// ── Icons ─────────────────────────────────────────────────────────────────────
const IconX = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
    <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
  </svg>
);
const IconStar = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
  </svg>
);
const IconBriefcase = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>
  </svg>
);
const IconBook = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>
  </svg>
);
const IconTrend = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>
  </svg>
);
const IconGlobe = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <circle cx="12" cy="12" r="10"/>
    <line x1="2" y1="12" x2="22" y2="12"/>
    <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
  </svg>
);
const IconUser = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
  </svg>
);
const IconExt = () => (
  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
    <polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>
  </svg>
);
const IconPath = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <circle cx="12" cy="12" r="10"/>
    <polyline points="12 6 12 12 16 14"/>
  </svg>
);

// ── Sub-components ─────────────────────────────────────────────────────────────
const Section = ({ icon, title, children, accent = false }) => (
  <div style={{
    background: accent ? "var(--accent-muted)" : "var(--bg-elevated)",
    border: `1px solid ${accent ? "var(--accent-border)" : "var(--border-subtle)"}`,
    borderRadius: "var(--radius-xl)",
    padding: "var(--space-5)",
    marginBottom: "var(--space-4)",
  }}>
    <div style={{
      fontSize: "11px", fontWeight: 700, letterSpacing: "0.8px",
      textTransform: "uppercase",
      color: accent ? "var(--accent)" : "var(--text-tertiary)",
      marginBottom: "var(--space-3)",
      display: "flex", alignItems: "center", gap: "6px",
    }}>
      <span style={{ color: "var(--accent)" }}>{icon}</span>
      {title}
    </div>
    {children}
  </div>
);

const SkillTag = ({ label }) => (
  <span style={{
    fontSize: "11px", fontWeight: 500, padding: "3px 10px",
    background: "var(--bg-inset)", color: "var(--text-secondary)",
    borderRadius: "var(--radius-full)", border: "1px solid var(--border-subtle)",
    display: "inline-block",
  }}>{label}</span>
);

const ScoreBar = ({ score }) => {
  const pct = score != null ? Math.round(score * 100) : null;
  if (pct == null) return null;
  const color = pct >= 70 ? "var(--green)" : pct >= 45 ? "var(--yellow)" : "var(--text-tertiary)";
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
      <div style={{ flex: 1, height: "3px", background: "var(--bg-inset)", borderRadius: "2px" }}>
        <div style={{ width: `${pct}%`, height: "100%", background: color, borderRadius: "2px", transition: "width 1s ease" }} />
      </div>
      <span style={{ fontSize: "13px", fontWeight: 700, fontFamily: "var(--font-mono)", color, minWidth: "36px" }}>
        {pct}%
      </span>
    </div>
  );
};

// ── Stat card ──────────────────────────────────────────────────────────────────
const StatCard = ({ label, value, color }) => (
  <div style={{
    background: "var(--bg-elevated)", border: "1px solid var(--border-subtle)",
    borderRadius: "var(--radius-lg)", padding: "14px",
  }}>
    <div style={{ fontSize: "10px", fontWeight: 700, letterSpacing: "0.6px", textTransform: "uppercase", color: "var(--text-tertiary)", marginBottom: "4px" }}>
      {label}
    </div>
    <div style={{ fontSize: "13px", fontWeight: 600, color: color || "var(--text-primary)", lineHeight: 1.4 }}>
      {value}
    </div>
  </div>
);

// ── Supporting signals from sidebar (shown at top for context) ─────────────────
const SignalsRow = ({ signals, confidence, cluster }) => {
  if (!signals?.length && !cluster) return null;
  const confColor = confidence === "high" ? "var(--green)" : confidence === "medium" ? "var(--yellow)" : "var(--text-tertiary)";
  return (
    <div style={{
      display: "flex", flexWrap: "wrap", gap: "6px", marginBottom: "16px",
      padding: "10px 14px",
      background: "var(--bg-inset)", borderRadius: "var(--radius-md)",
      border: "1px solid var(--border-subtle)",
    }}>
      {cluster && (
        <span style={{ fontSize: "11px", fontWeight: 700, padding: "2px 8px", background: "var(--blue-muted)", color: "var(--blue)", borderRadius: "var(--radius-full)" }}>
          {cluster}
        </span>
      )}
      {confidence && (
        <span style={{ fontSize: "11px", fontWeight: 600, padding: "2px 8px", background: "var(--bg-elevated)", color: confColor, borderRadius: "var(--radius-full)", border: `1px solid ${confColor}40` }}>
          {confidence} match
        </span>
      )}
      {signals?.slice(0, 4).map((s, i) => (
        <span key={i} style={{ fontSize: "11px", padding: "2px 8px", background: "var(--bg-elevated)", color: "var(--text-secondary)", borderRadius: "var(--radius-full)", border: "1px solid var(--border-subtle)" }}>
          {s}
        </span>
      ))}
    </div>
  );
};

// ── Main component ─────────────────────────────────────────────────────────────
const CareerDetailModal = ({
  careerPath,
  matchScore,
  supportingSignals,
  confidence,
  cluster: clusterProp,
  conversationId,
  onClose,
}) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState("overview"); // overview | roadmap | opportunities | resources

  useEffect(() => {
    const fetchDetail = async () => {
      try {
        const res = await axios.post(`${API_BASE}/api/career/detail`, {
          career_path: careerPath,
          conversation_id: conversationId || null,
        });
        setData(res.data);
      } catch (err) {
        setError("Could not load career details. Please try again.");
      } finally {
        setLoading(false);
      }
    };
    fetchDetail();
  }, [careerPath, conversationId]);

  const tabs = [
    { id: "overview", label: "Overview" },
    { id: "roadmap", label: "Roadmap" },
    { id: "opportunities", label: "Opportunities" },
    { id: "resources", label: "Resources" },
  ];

  return (
    <div className="overlay-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="overlay-panel" style={{ maxWidth: "800px" }}>

        {/* ── Sticky header ── */}
        <div className="overlay-header">
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: "11px", fontWeight: 700, letterSpacing: "0.8px", textTransform: "uppercase", color: "var(--accent)", marginBottom: "4px" }}>
              {data?.cluster || clusterProp || "Career"}
            </div>
            <div className="overlay-title" style={{ fontSize: "20px" }}>{careerPath}</div>
            {data?.tagline && (
              <div className="overlay-subtitle" style={{ marginTop: "4px", fontStyle: "italic" }}>
                {data.tagline}
              </div>
            )}
            {matchScore != null && (
              <div style={{ marginTop: "10px", maxWidth: "220px" }}>
                <ScoreBar score={matchScore} />
              </div>
            )}
          </div>
          <button className="overlay-close" onClick={onClose}><IconX /></button>
        </div>

        {/* ── Tab nav ── */}
        {!loading && !error && (
          <div style={{
            display: "flex", borderBottom: "1px solid var(--border-subtle)",
            padding: "0 var(--space-8)", gap: "4px",
            background: "var(--bg-surface)", position: "sticky", top: "var(--header-height)", zIndex: 4,
          }}>
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  padding: "10px 14px", fontSize: "12px", fontWeight: 600,
                  border: "none", background: "transparent", cursor: "pointer",
                  color: activeTab === tab.id ? "var(--accent)" : "var(--text-tertiary)",
                  borderBottom: activeTab === tab.id ? "2px solid var(--accent)" : "2px solid transparent",
                  fontFamily: "var(--font-sans)", transition: "color 0.15s",
                  marginBottom: "-1px",
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}

        {/* ── Body ── */}
        <div className="overlay-body">
          {loading && (
            <div style={{ textAlign: "center", padding: "60px 20px", color: "var(--text-tertiary)" }}>
              <div style={{ fontSize: "28px", marginBottom: "12px", animation: "spin 1.5s linear infinite", display: "inline-block" }}>⟳</div>
              <div style={{ fontSize: "14px" }}>Building your personalised career breakdown…</div>
            </div>
          )}

          {error && (
            <div style={{ textAlign: "center", padding: "40px", color: "var(--red)", background: "var(--red-muted)", borderRadius: "var(--radius-lg)" }}>
              {error}
            </div>
          )}

          {data && !loading && (
            <>
              {/* Signals row — always shown at top */}
              <SignalsRow
                signals={supportingSignals}
                confidence={confidence}
                cluster={data.cluster || clusterProp}
              />

              {/* ── OVERVIEW TAB ── */}
              {activeTab === "overview" && (
                <>
                  {/* Why it fits */}
                  {data.why_perfect_for_student && (
                    <Section icon={<IconStar />} title="Why This Fits You" accent>
                      <p style={{ fontSize: "14px", lineHeight: 1.7, color: "var(--text-primary)" }}>
                        {data.why_perfect_for_student}
                      </p>
                    </Section>
                  )}

                  {/* Quick stats */}
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "16px" }}>
                    {data.salary_range && <StatCard label="Salary Range" value={data.salary_range} color="var(--green)" />}
                    {data.growth_outlook && <StatCard label="2025 Job Market" value={data.growth_outlook} />}
                  </div>

                  {/* Day in life */}
                  {data.day_in_life && (
                    <Section icon={<IconBriefcase />} title="A Day in the Life">
                      <p style={{ fontSize: "13px", lineHeight: 1.7, color: "var(--text-secondary)" }}>
                        {data.day_in_life}
                      </p>
                    </Section>
                  )}

                  {/* Top skills */}
                  {data.top_skills?.length > 0 && (
                    <Section icon={<IconTrend />} title="Key Skills to Develop">
                      <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                        {data.top_skills.map((s, i) => <SkillTag key={i} label={s} />)}
                      </div>
                    </Section>
                  )}

                  {/* Related careers */}
                  {data.related_careers?.length > 0 && (
                    <div style={{ marginTop: "8px" }}>
                      <div style={{ fontSize: "11px", fontWeight: 700, letterSpacing: "0.6px", textTransform: "uppercase", color: "var(--text-tertiary)", marginBottom: "8px" }}>
                        Related Careers
                      </div>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                        {data.related_careers.map((c, i) => (
                          <span key={i} style={{ fontSize: "12px", padding: "4px 12px", background: "var(--bg-elevated)", border: "1px solid var(--border-default)", borderRadius: "var(--radius-full)", color: "var(--text-secondary)", cursor: "default" }}>
                            {c}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}

              {/* ── ROADMAP TAB ── */}
              {activeTab === "roadmap" && (
                <>
                  {data.education_path?.length > 0 && (
                    <Section icon={<IconBook />} title="Education Roadmap">
                      <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                        {data.education_path.map((step, i) => (
                          <div key={i} style={{ display: "flex", gap: "14px", alignItems: "flex-start" }}>
                            <div style={{
                              width: "32px", height: "32px", borderRadius: "50%", flexShrink: 0,
                              background: "var(--accent-muted)", border: "2px solid var(--accent-border)",
                              display: "flex", alignItems: "center", justifyContent: "center",
                              fontSize: "12px", fontWeight: 700, fontFamily: "var(--font-mono)", color: "var(--accent)",
                            }}>
                              {i + 1}
                            </div>
                            <div style={{ flex: 1 }}>
                              <div style={{ fontSize: "13px", fontWeight: 700, color: "var(--accent)", marginBottom: "4px" }}>
                                {step.stage}
                              </div>
                              <div style={{ fontSize: "13px", color: "var(--text-secondary)", lineHeight: 1.6 }}>
                                {step.action}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </Section>
                  )}

                  {data.application_hints?.length > 0 && (
                    <Section icon={<IconPath />} title="Application & Essay Hints">
                      <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                        {data.application_hints.map((hint, i) => (
                          <div key={i} style={{ display: "flex", gap: "8px", alignItems: "flex-start", fontSize: "13px", color: "var(--text-secondary)", lineHeight: 1.5 }}>
                            <span style={{ color: "var(--accent)", flexShrink: 0, fontWeight: 700 }}>→</span>
                            <span>{hint}</span>
                          </div>
                        ))}
                      </div>
                    </Section>
                  )}
                </>
              )}

              {/* ── OPPORTUNITIES TAB ── */}
              {activeTab === "opportunities" && (
                <>
                  {data.internship_opportunities?.length > 0 ? (
                    <Section icon={<IconUser />} title="Internships & Exploration for High Schoolers">
                      <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                        {data.internship_opportunities.map((opp, i) => (
                          <div key={i} style={{
                            padding: "12px 14px", background: "var(--bg-surface)",
                            border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-md)",
                            transition: "border-color 0.2s",
                          }}
                            onMouseEnter={e => e.currentTarget.style.borderColor = "var(--accent-border)"}
                            onMouseLeave={e => e.currentTarget.style.borderColor = "var(--border-subtle)"}
                          >
                            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "4px" }}>
                              <span style={{ fontSize: "13px", fontWeight: 700, color: "var(--text-primary)" }}>
                                {opp.org}
                              </span>
                              <span style={{ fontSize: "10px", fontWeight: 700, padding: "2px 8px", background: "var(--blue-muted)", color: "var(--blue)", borderRadius: "var(--radius-full)" }}>
                                {opp.type}
                              </span>
                            </div>
                            <div style={{ fontSize: "12px", color: "var(--text-tertiary)", lineHeight: 1.5 }}>
                              {opp.how_to_find}
                            </div>
                          </div>
                        ))}
                      </div>
                    </Section>
                  ) : (
                    <div style={{ textAlign: "center", padding: "40px", color: "var(--text-tertiary)", fontSize: "13px" }}>
                      No specific opportunities found for this career yet.
                    </div>
                  )}
                </>
              )}

              {/* ── RESOURCES TAB ── */}
              {activeTab === "resources" && (
                <>
                  {data.resources?.length > 0 && (
                    <Section icon={<IconGlobe />} title="Recommended Resources">
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: "8px" }}>
                        {data.resources.map((res, i) => (
                          <div key={i} style={{
                            background: "var(--bg-surface)", border: "1px solid var(--border-subtle)",
                            borderRadius: "var(--radius-md)", padding: "10px 12px",
                            transition: "border-color 0.2s",
                          }}
                            onMouseEnter={e => e.currentTarget.style.borderColor = "var(--accent-border)"}
                            onMouseLeave={e => e.currentTarget.style.borderColor = "var(--border-subtle)"}
                          >
                            <div style={{ fontSize: "10px", fontWeight: 700, color: "var(--accent)", marginBottom: "4px", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                              {res.type || "Resource"}
                            </div>
                            {res.url ? (
                              <a href={res.url} target="_blank" rel="noopener noreferrer" style={{
                                textDecoration: "none", color: "var(--text-primary)",
                                fontSize: "12px", fontWeight: 500,
                                display: "flex", alignItems: "center", justifyContent: "space-between", gap: "4px",
                              }}>
                                <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{res.name}</span>
                                <IconExt />
                              </a>
                            ) : (
                              <span style={{ fontSize: "12px", color: "var(--text-primary)", fontWeight: 500 }}>{res.name}</span>
                            )}
                          </div>
                        ))}
                      </div>
                    </Section>
                  )}
                </>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default CareerDetailModal;