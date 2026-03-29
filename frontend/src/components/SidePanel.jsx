import React, { useState } from "react";
import ProfileCard from "./ProfileCard";
import CareerSuggestions from "./CareerSuggestions";

// ── Icons (clean SVG, no wrapper needed) ──────────────────────────────────────
const IconUser = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
    <circle cx="12" cy="7" r="4"/>
  </svg>
);
const IconStar = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
  </svg>
);
const IconNotes = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
    <polyline points="14 2 14 8 20 8"/>
    <line x1="16" y1="13" x2="8" y2="13"/>
    <line x1="16" y1="17" x2="8" y2="17"/>
  </svg>
);
const IconSparkle = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 3L13.5 8.5L19 10L13.5 11.5L12 17L10.5 11.5L5 10L10.5 8.5L12 3Z"/>
  </svg>
);
const IconChevron = ({ open }) => (
  <svg
    width="10" height="10" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
    style={{ transform: open ? "rotate(180deg)" : "rotate(0deg)", transition: "transform 0.2s ease", flexShrink: 0 }}
  >
    <polyline points="6 9 12 15 18 9"/>
  </svg>
);
const IconClose = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
    <line x1="18" y1="6" x2="6" y2="18"/>
    <line x1="6" y1="6" x2="18" y2="18"/>
  </svg>
);

// ── Section header icon container — subtle, not prominent ────────────────────
const SectionIcon = ({ children }) => (
  <div style={{
    width: 18, height: 18,
    display: "flex", alignItems: "center", justifyContent: "center",
    color: "var(--accent)",
    flexShrink: 0,
    opacity: 0.9,
  }}>
    {children}
  </div>
);

// ── Collapsible section with independent scroll ───────────────────────────────
const SideSection = ({ icon, title, badge, children, defaultOpen = true, maxHeight = "300px" }) => {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div style={{
      background: "var(--bg-elevated)",
      border: "1px solid var(--border-subtle)",
      borderRadius: "var(--radius-lg)",
      overflow: "hidden",
      flexShrink: 0,           // CRITICAL — prevents siblings from shrinking
    }}>
      {/* Header */}
      <button
        onClick={() => setOpen(o => !o)}
        style={{
          width: "100%",
          padding: "9px 12px",
          display: "flex", alignItems: "center", gap: "8px",
          cursor: "pointer", background: "transparent",
          border: "none", borderBottom: open ? "1px solid var(--border-subtle)" : "none",
          color: "var(--text-primary)", fontFamily: "var(--font-sans)",
          textAlign: "left", userSelect: "none",
          transition: "background 0.15s",
        }}
        onMouseEnter={e => e.currentTarget.style.background = "var(--bg-inset)"}
        onMouseLeave={e => e.currentTarget.style.background = "transparent"}
      >
        <SectionIcon>{icon}</SectionIcon>
        <span style={{ fontSize: 12, fontWeight: 600, flex: 1, letterSpacing: "0.1px" }}>
          {title}
        </span>
        {badge != null && badge > 0 && (
          <span style={{
            fontSize: 10, fontWeight: 700,
            background: "var(--accent-muted)", color: "var(--accent)",
            padding: "2px 7px", borderRadius: "var(--radius-full)",
            border: "1px solid var(--accent-border)", flexShrink: 0,
          }}>
            {badge}
          </span>
        )}
        <IconChevron open={open} />
      </button>

      {/* Body — scrolls independently, doesn't push siblings */}
      {open && (
        <div
          className="section-inner-scroll"
          style={{
            overflowY: "auto",
            maxHeight,
            padding: "10px 12px 12px",
          }}
        >
          {children}
        </div>
      )}
    </div>
  );
};

// ── Main SidePanel ─────────────────────────────────────────────────────────────
const SidePanel = ({
  profile,
  completeness,
  careers,
  sidebarNotes = [],
  isOpen,
  onToggle,
  profileUpdating,
  onExplore,
  conversationId,
}) => {
  return (
    <>
      {/* ── Toggle button — ALWAYS VISIBLE regardless of open state ── */}
      {/* Positioned at top-left of the entire app */}
      <button
        onClick={onToggle}
        title={isOpen ? "Close sidebar" : "Open sidebar"}
        style={{
          position: "fixed",
          top: "15px",
          left: isOpen ? "calc(var(--sidebar-width) - 14px)" : "14px",
          zIndex: 300,
          width: 28, height: 28,
          borderRadius: "50%",
          border: "1px solid var(--border-default)",
          background: "var(--bg-surface)",
          color: "var(--text-secondary)",
          cursor: "pointer",
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: "14px", fontWeight: 700,
          boxShadow: "var(--shadow-sm)",
          transition: "left 0.35s cubic-bezier(0.4,0,0.2,1), background 0.15s, color 0.15s",
        }}
        onMouseEnter={e => {
          e.currentTarget.style.background = "var(--bg-elevated)";
          e.currentTarget.style.color = "var(--accent)";
          e.currentTarget.style.borderColor = "var(--accent-border)";
        }}
        onMouseLeave={e => {
          e.currentTarget.style.background = "var(--bg-surface)";
          e.currentTarget.style.color = "var(--text-secondary)";
          e.currentTarget.style.borderColor = "var(--border-default)";
        }}
      >
        {isOpen ? <IconClose /> : "›"}
      </button>

      {/* ── Sidebar panel — width animated by React ── */}
      <div
        className="side-panel"
        style={{
          width: isOpen ? "var(--sidebar-width)" : "0px",
          opacity: isOpen ? 1 : 0,
          pointerEvents: isOpen ? "auto" : "none",
          transition: "width 0.35s cubic-bezier(0.4,0,0.2,1), opacity 0.2s ease",
          overflow: "hidden",
        }}
      >
        {/* Brand header */}
        <div className="side-panel-header">
          <div className="sidebar-brand">
            <div style={{
              width: 28, height: 28,
              borderRadius: "var(--radius-md)",
              background: "var(--accent-muted)",
              border: "1px solid var(--accent-border)",
              display: "flex", alignItems: "center", justifyContent: "center",
              flexShrink: 0,
            }}>
              <IconSparkle />
            </div>
            <span className="sidebar-brand-name">Ivy<span>.</span>ai</span>
            {profileUpdating && (
              <span className="updating-dot" title="Updating…" style={{ marginLeft: "auto" }} />
            )}
          </div>

          {/* Progress */}
          <div className="progress-section">
            <div className="progress-header">
              <span className="progress-label">Profile Complete</span>
              <span className="progress-pct">{completeness}%</span>
            </div>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${completeness}%` }} />
            </div>
          </div>
        </div>

        {/* Outer scroll container */}
        <div
          className="side-panel-outer-scroll"
          style={{
            flex: 1, overflowY: "auto",
            padding: "10px 10px 24px",
            display: "flex", flexDirection: "column",
            gap: "8px", minHeight: 0,
          }}
        >
          {/* Profile */}
          <SideSection icon={<IconUser />} title="Profile" defaultOpen maxHeight="320px">
            <ProfileCard profile={profile} />
          </SideSection>

          {/* Career Matches */}
          <SideSection
            icon={<IconStar />}
            title="Career Matches"
            badge={careers?.length || 0}
            defaultOpen={careers?.length > 0}
            maxHeight="340px"
          >
            <CareerSuggestions
              careers={careers}
              onExplore={onExplore}
              conversationId={conversationId}
            />
          </SideSection>

          {/* Session Notes */}
          {sidebarNotes.length > 0 && (
            <SideSection
              icon={<IconNotes />}
              title="Session Notes"
              badge={sidebarNotes.length}
              defaultOpen
              maxHeight="380px"
            >
              <div style={{ display: "flex", flexDirection: "column", gap: "5px" }}>
                {sidebarNotes.map((note, i) => (
                  <div key={i} style={{
                    fontSize: "11px", color: "var(--text-secondary)", lineHeight: 1.5,
                    padding: "5px 8px",
                    background: "var(--bg-surface)",
                    border: "1px solid var(--border-subtle)",
                    borderRadius: "var(--radius-sm)",
                    display: "flex", gap: "6px", alignItems: "flex-start",
                  }}>
                    <span style={{
                      color: "var(--accent)", fontFamily: "var(--font-mono)",
                      fontSize: "10px", flexShrink: 0, marginTop: "1px", minWidth: "18px",
                    }}>
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span>{note}</span>
                  </div>
                ))}
              </div>
            </SideSection>
          )}
        </div>
      </div>
    </>
  );
};

export default SidePanel;