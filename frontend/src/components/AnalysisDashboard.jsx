import React from "react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell,
  PieChart, Pie
} from 'recharts';

const COLORS = ['#C4821A', '#2A7A4B', '#2E5FA3', '#B07D20', '#8B5CF6'];

// Icons
const IconX = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
    <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
  </svg>
);
const IconBrain = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
    <path d="M9.5 2A2.5 2.5 0 0 1 12 4.5v15a2.5 2.5 0 0 1-4.96-.46 2.5 2.5 0 0 1-1.7-4.5 3.5 3.5 0 0 1 1.16-6.54A2.5 2.5 0 0 1 9.5 2Z"/>
    <path d="M14.5 2A2.5 2.5 0 0 0 12 4.5v15a2.5 2.5 0 0 0 4.96-.46 2.5 2.5 0 0 0 1.7-4.5 3.5 3.5 0 0 0-1.16-6.54A2.5 2.5 0 0 0 14.5 2Z"/>
  </svg>
);
const IconTrend = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>
  </svg>
);
const IconUser = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
  </svg>
);
const IconArrow = () => (
  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
    <line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>
  </svg>
);
const IconDownload = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
  </svg>
);

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div style={{
        background: 'var(--bg-surface)',
        border: '1px solid var(--border-default)',
        borderRadius: '8px',
        padding: '8px 12px',
        fontSize: '12px',
        boxShadow: 'var(--shadow-md)'
      }}>
        <div style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: '2px' }}>
          {label || payload[0].name}
        </div>
        <div style={{ color: 'var(--accent)' }}>
          {payload[0].value}{typeof payload[0].value === 'number' && payload[0].name !== 'value' ? '%' : ''}
        </div>
      </div>
    );
  }
  return null;
};

const AnalysisDashboard = ({ profile, onClose, onExplore, onDownload, isDownloading }) => {
  if (!profile) return null;

  const suggestions = profile.career_suggestions || [];
  const careerData = suggestions
    .sort((a, b) => (b.match_score || 0) - (a.match_score || 0))
    .slice(0, 5)
    .map(rec => ({
      name: rec.career_path,
      score: Math.round((rec.match_score || 0) * 100),
      shortName: rec.career_path.split(' ').slice(0, 2).join(' ')
    }));

  const traitDistribution = [
    { name: 'Interests', value: (profile.interests || []).length || 1 },
    { name: 'Strengths', value: (profile.strengths || []).length || 1 },
    { name: 'Preferences', value: (profile.work_style_preferences || []).length || 1 },
    { name: 'Values', value: (profile.values || []).length || 1 },
  ];

  return (
    <div className="overlay-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="overlay-panel">
        <div className="overlay-header">
          <div>
            <div className="overlay-title">Career Analysis</div>
            <div className="overlay-subtitle">
              Your profile snapshot — {suggestions.length} career matches found
            </div>
          </div>
          <button className="overlay-close" onClick={onClose}>
            <IconX />
          </button>
        </div>

        <div className="overlay-body">
          {/* Row 1: Charts */}
          <div className="dashboard-grid-2">
            {/* Profile DNA Pie */}
            <div className="analysis-card">
              <div className="analysis-card-title">
                <IconBrain /> Profile DNA
              </div>
              <div className="chart-container" style={{ height: '180px' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={traitDistribution}
                      innerRadius={50}
                      outerRadius={70}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {traitDistribution.map((entry, index) => (
                        <Cell key={index} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '8px' }}>
                {traitDistribution.map((entry, index) => (
                  <div key={index} style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '11px', color: 'var(--text-secondary)' }}>
                    <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: COLORS[index], flexShrink: 0 }} />
                    <span>{entry.name}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Candidate Summary */}
            <div className="analysis-card">
              <div className="analysis-card-title">
                <IconUser /> Candidate Summary
              </div>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <div className="summary-field">
                  <span className="summary-field-label">Name</span>
                  <span className="summary-field-value">{profile.name || "—"}</span>
                </div>
                <div className="summary-field">
                  <span className="summary-field-label">Grade</span>
                  <span className="summary-field-value">{profile.grade || "—"}</span>
                </div>
                <div className="summary-field">
                  <span className="summary-field-label">Top Strengths</span>
                  <span className="summary-field-value" style={{ fontSize: '11px', color: 'var(--green)' }}>
                    {(profile.strengths || []).slice(0, 2).join(', ') || "—"}
                  </span>
                </div>
                <div className="summary-field">
                  <span className="summary-field-label">Interests</span>
                  <span className="summary-field-value" style={{ fontSize: '11px' }}>
                    {(profile.interests || []).slice(0, 2).join(', ') || "—"}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Career Match Bar Chart */}
          {careerData.length > 0 && (
            <div className="analysis-card" style={{ marginBottom: 'var(--space-5)' }}>
              <div className="analysis-card-title">
                <IconTrend /> Top Career Matches
              </div>
              <div className="chart-container" style={{ height: '220px' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={careerData} layout="vertical" margin={{ top: 0, right: 30, left: 20, bottom: 0 }}>
                    <XAxis type="number" domain={[0, 100]} hide />
                    <YAxis
                      type="category"
                      dataKey="shortName"
                      tick={{ fill: 'var(--text-secondary)', fontSize: 11, fontFamily: 'Sora, sans-serif' }}
                      width={110}
                    />
                    <Tooltip content={<CustomTooltip />} cursor={{ fill: 'var(--bg-inset)' }} />
                    <Bar dataKey="score" barSize={14} radius={[0, 4, 4, 0]}>
                      {careerData.map((entry, index) => (
                        <Cell
                          key={index}
                          fill={entry.score >= 70 ? '#2A7A4B' : entry.score >= 45 ? '#B07D20' : '#6B7280'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Detailed Cards */}
          {suggestions.length > 0 && (
            <>
              <div className="section-heading">Detailed Breakdown</div>
              <div className="recommendations-grid">
                {suggestions.slice(0, 3).map((rec, index) => {
                  const score = Math.round((rec.match_score || 0) * 100);
                  const scoreClass = score >= 70 ? 'high' : score >= 45 ? 'medium' : 'low';
                  return (
                    <div key={index} className="rec-card">
                      <div className="rec-card-header">
                        <span className="rec-card-number">#{index + 1}</span>
                        <span className="rec-card-title">{rec.career_path}</span>
                        <span className={`rec-card-score ${scoreClass}`}>{score}%</span>
                      </div>
                      <ul className="rec-signals">
                        {(rec.supporting_signals || []).slice(0, 3).map((s, i) => (
                          <li key={i}>{s}</li>
                        ))}
                      </ul>
                      <button
                        className="rec-explore-btn"
                        onClick={() => { onClose(); onExplore(rec.career_path); }}
                      >
                        Explore path <IconArrow />
                      </button>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {/* Footer */}
          <div className="dashboard-footer">
            <button
              className="download-btn"
              onClick={onDownload}
              disabled={isDownloading}
            >
              <IconDownload />
              {isDownloading ? "Generating…" : "Download Report"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AnalysisDashboard;