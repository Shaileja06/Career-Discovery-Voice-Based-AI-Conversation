import React, { useState } from "react";

const IconX = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
    <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
  </svg>
);
const IconCopy = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
  </svg>
);
const IconCheck = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
    <polyline points="20 6 9 17 4 12"/>
  </svg>
);

const SopModal = ({ text, tips = [], onClose }) => {
  const [copied, setCopied] = useState(false);
  const wordCount = text ? text.trim().split(/\s+/).length : 0;

  const handleCopy = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="overlay-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="overlay-panel sop-panel">
        <div className="overlay-header">
          <div>
            <div className="overlay-title">Generated Essay</div>
            <div className="overlay-subtitle">
              {wordCount} words · Edit and personalise before using.
            </div>
          </div>
          <button className="overlay-close" onClick={onClose}>
            <IconX />
          </button>
        </div>

        <div className="overlay-body">
          {/* Essay text */}
          <div className="sop-content-box">
            <div className="sop-text">{text}</div>
          </div>

          {/* Personalisation tips from backend */}
          {tips && tips.length > 0 && (
            <div style={{
              background: "var(--accent-muted)",
              border: "1px solid var(--accent-border)",
              borderRadius: "var(--radius-md)",
              padding: "var(--space-3) var(--space-4)",
              marginBottom: "var(--space-4)",
            }}>
              <div style={{
                fontSize: "11px",
                fontWeight: 700,
                letterSpacing: "0.6px",
                textTransform: "uppercase",
                color: "var(--accent)",
                marginBottom: "var(--space-2)",
              }}>
                Personalisation Tips
              </div>
              {tips.map((tip, i) => (
                <div key={i} style={{
                  fontSize: "12px",
                  color: "var(--text-secondary)",
                  lineHeight: 1.5,
                  marginBottom: "4px",
                  display: "flex",
                  gap: "6px",
                }}>
                  <span style={{ color: "var(--accent)", flexShrink: 0 }}>→</span>
                  <span>{tip}</span>
                </div>
              ))}
            </div>
          )}

          <button className="copy-btn" onClick={handleCopy}>
            {copied ? <IconCheck /> : <IconCopy />}
            {copied ? "Copied to clipboard" : "Copy to clipboard"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default SopModal;