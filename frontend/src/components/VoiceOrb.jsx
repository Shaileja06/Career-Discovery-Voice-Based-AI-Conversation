import React from "react";

const VoiceOrb = ({
  isActive,
  isListening,
  isSpeaking,
  isProcessing,
  isSupported,use
  onToggle,
}) => {
  if (!isSupported) {
    return (
      <div className="voice-orb-container">
        <div className="voice-unsupported">Voice N/A</div>
      </div>
    );
  }

  const showAnimation = isActive && (isListening || isSpeaking || isProcessing);
  const animSrc = "/images/Ivy_animation.gif";
  const staticSrc = "Ivy_static.png";

  const getOrbClass = () => {
    if (!isActive) return "";
    if (isSpeaking) return "speaking";
    if (isListening) return "listening";
    return "";
  };

  const getLabel = () => {
    if (!isActive) return "Tap to speak";
    if (isProcessing) return "Thinking…";
    if (isSpeaking) return "Speaking…";
    if (isListening) return "Listening…";
    return "Ready";
  };

  return (
    <div className="voice-orb-container">
      <button
        className={`voice-orb ${getOrbClass()}`}
        onClick={onToggle}
        aria-label={isActive ? "Stop voice" : "Start voice"}
        title={isActive ? "Stop conversation" : "Start voice conversation"}
      >
        <div className="voice-orb-ring" />
        <img
          src={showAnimation ? animSrc : staticSrc}
          alt="Ivy"
        />
      </button>
      <span className="orb-label">{getLabel()}</span>
    </div>
  );
};

export default VoiceOrb;