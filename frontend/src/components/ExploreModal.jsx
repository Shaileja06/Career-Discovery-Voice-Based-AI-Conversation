import React from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

const IconX = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
    <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
  </svg>
);
const IconBook = () => (
  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>
  </svg>
);
const IconTrend = () => (
  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>
  </svg>
);
const IconGlobe = () => (
  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
  </svg>
);
const IconExt = () => (
  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>
  </svg>
);

const ExploreModal = ({ data, onClose }) => {
  if (!data) return null;

  return (
    <div className="overlay-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="overlay-panel explore-panel">
        <div className="overlay-header">
          <div>
            <div className="overlay-title">Career Deep Dive</div>
            <div className="explore-role-label">{data.career_path}</div>
          </div>
          <button className="overlay-close" onClick={onClose}>
            <IconX />
          </button>
        </div>

        <div className="overlay-body">
          <div className="explore-section">
            <div className="explore-section-title"><IconBook /> How to Prepare</div>
            <div className="markdown-content">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{data.preparation_guide}</ReactMarkdown>
            </div>
          </div>

          <div className="explore-section">
            <div className="explore-section-title"><IconTrend /> Industry Trends</div>
            <div className="markdown-content">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{data.current_trends}</ReactMarkdown>
            </div>
          </div>

          {data.resources && data.resources.length > 0 && (
            <div className="explore-section">
              <div className="explore-section-title"><IconGlobe /> Recommended Resources</div>
              <div className="resources-grid">
                {data.resources.map((res, index) => {
                  const parts = res.split(': http');
                  const label = parts[0];
                  const link = parts.length > 1 ? 'http' + parts[1] : null;
                  return (
                    <div key={index} className="resource-item">
                      {link ? (
                        <a href={link} target="_blank" rel="noopener noreferrer" className="resource-link">
                          <span>{label}</span>
                          <IconExt className="resource-link-icon" />
                        </a>
                      ) : (
                        <span style={{ fontSize: '13px', color: 'var(--text-primary)' }}>{res}</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ExploreModal;