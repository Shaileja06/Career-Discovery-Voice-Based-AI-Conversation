import React from "react";

const TagSection = ({ label, items, type }) => {
  if (!items || items.length === 0) return null;
  return (
    <div className="tag-group">
      <div className="tag-group-label">{label}</div>
      <div className="tag-list">
        {items.map((item, i) => (
          <span key={i} className={`tag-chip ${type || 'default'}`}>
            {item}
          </span>
        ))}
      </div>
    </div>
  );
};

const DetailField = ({ label, value }) => {
  if (!value) return null;
  return (
    <div className="detail-row">
      <span className="detail-label">{label}</span>
      <span className="detail-value">{value}</span>
    </div>
  );
};

function isProfileEmpty(profile) {
  if (!profile) return true;
  const { name, age, grade, location, interests, hobbies, preferred_subjects, strengths, personality_traits, work_style_preferences, values, dream_jobs_mentioned, learning_style } = profile;
  const hasScalar = name || age || grade || location || learning_style;
  const hasArray = [interests, hobbies, preferred_subjects, strengths, personality_traits, work_style_preferences, values, dream_jobs_mentioned].some((arr) => arr && arr.length > 0);
  return !hasScalar && !hasArray;
}

const ProfileCard = ({ profile }) => {
  if (!profile || isProfileEmpty(profile)) {
    return (
      <div className="profile-empty">
        <div className="profile-empty-icon">○</div>
        <p className="profile-empty-text">
          Your profile builds automatically as we chat.
        </p>
      </div>
    );
  }

  const initials = profile.name
    ? profile.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()
    : '?';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0' }}>
      {/* Identity */}
      {(profile.name || profile.grade || profile.age || profile.location) && (
        <div className="profile-identity" style={{ marginBottom: '12px' }}>
          <div className="profile-avatar">{initials}</div>
          <div>
            {profile.name && <div className="profile-name">{profile.name}</div>}
            <div className="profile-meta">
              {profile.grade && <span>{profile.grade}</span>}
              {profile.age && <span>{profile.age} yrs</span>}
              {profile.location && <span>{profile.location}</span>}
            </div>
          </div>
        </div>
      )}

      {/* Scalar details */}
      {profile.learning_style && (
        <DetailField label="Learning" value={profile.learning_style} />
      )}

      {/* Tag sections */}
      <div style={{ marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <TagSection label="Interests" items={profile.interests} type="interest" />
        <TagSection label="Strengths" items={profile.strengths} type="strength" />
        <TagSection label="Hobbies" items={profile.hobbies} type="default" />
        <TagSection label="Liked Subjects" items={profile.preferred_subjects} type="work" />
        <TagSection label="Work Style" items={profile.work_style_preferences} type="skill" />
        <TagSection label="Values" items={profile.values} type="default" />
        <TagSection label="Dream Jobs" items={profile.dream_jobs_mentioned} type="interest" />
        <TagSection label="Personality" items={profile.personality_traits} type="default" />
      </div>
    </div>
  );
};

export default ProfileCard;