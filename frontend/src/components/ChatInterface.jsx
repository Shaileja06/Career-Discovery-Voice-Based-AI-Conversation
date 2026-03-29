import React, { useState, useRef, useEffect, useCallback } from "react";
import ChatMessage from "./ChatMessage";
import VoiceOrb from "./VoiceOrb";
import SidePanel from "./SidePanel";
import AnalysisDashboard from "./AnalysisDashboard";
import useSpeechToText from "../hooks/useSpeechToText";
import useTextToSpeech from "../hooks/useTextToSpeech";
import ExploreModal from "./ExploreModal";
import SopModal from "./SopModal";
import {
  startChat,
  sendMessage,
  updateProfile,
  exploreCareer,
  generateSop,
  downloadReport,
} from "../services/api";

// ── Icons ─────────────────────────────────────────────────────────────────────
const IconSend = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
  </svg>
);
const IconMic = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/>
    <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
    <line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/>
  </svg>
);
const IconMicOff = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="1" y1="1" x2="23" y2="23"/>
    <path d="M9 9v3a3 3 0 0 0 5.12 2.12M15 9.34V4a3 3 0 0 0-5.94-.6"/>
    <path d="M17 16.95A7 7 0 0 1 5 12v-2m14 0v2a7 7 0 0 1-.11 1.23"/>
    <line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/>
  </svg>
);
const IconSun = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="5"/>
    <line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/>
    <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
    <line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/>
    <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
  </svg>
);
const IconMoon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
  </svg>
);
const IconPlus = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
    <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
  </svg>
);
const IconBarChart = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>
  </svg>
);
const IconEdit = () => (
  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
  </svg>
);
const IconSidebar = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
    <line x1="9" y1="3" x2="9" y2="21"/>
  </svg>
);

// ── Component ─────────────────────────────────────────────────────────────────
const ChatInterface = () => {

  // Theme — persisted
  const [theme, setTheme] = useState(() => localStorage.getItem("ivy-theme") || "dark");
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("ivy-theme", theme);
  }, [theme]);
  const toggleTheme = () => setTheme(t => t === "light" ? "dark" : "light");

  // Core chat state
  const [conversationId, setConversationId] = useState(null);
  const [messages, setMessages]             = useState([]);
  const [isProcessing, setIsProcessing]     = useState(false);
  const [chatStatus, setChatStatus]         = useState("idle");
  const [chatStage, setChatStage]           = useState("onboarding");
  const [turnCount, setTurnCount]           = useState(0);

  // Profile state — all new backend fields
  const [profile, setProfile]               = useState(null);
  const [completeness, setCompleteness]     = useState(0);
  const [topCareers, setTopCareers]         = useState([]);
  const [sidebarNotes, setSidebarNotes]     = useState([]);  // NEW
  const [profileUpdating, setProfileUpdating] = useState(false);

  // UI toggles
  const [sidePanelOpen, setSidePanelOpen]   = useState(true);
  const [showAnalysis, setShowAnalysis]     = useState(false);
  const [exploreData, setExploreData]       = useState(null);
  const [showSopModal, setShowSopModal]     = useState(false);
  const [sopData, setSopData]               = useState({ sop_text: "", tips: [] });
  const [isGeneratingSop, setIsGeneratingSop] = useState(false);
  const [voiceActive, setVoiceActive]       = useState(false);
  const [isDownloading, setIsDownloading]   = useState(false);
  const [inputText, setInputText]           = useState("");

  // Refs
  const messagesEndRef      = useRef(null);
  const conversationIdRef   = useRef(null);
  const voiceActiveRef      = useRef(false);
  const textareaRef         = useRef(null);
  const profileUpdatingRef  = useRef(false);

  // Keep refs in sync
  useEffect(() => { conversationIdRef.current = conversationId; }, [conversationId]);
  useEffect(() => { voiceActiveRef.current = voiceActive; },      [voiceActive]);
  useEffect(() => { profileUpdatingRef.current = profileUpdating; }, [profileUpdating]);

  // Auto-scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height =
        Math.min(textareaRef.current.scrollHeight, 120) + "px";
    }
  }, [inputText]);

  // ── TTS pause/resume ───────────────────────────────────────────────────────
  const handleTTSStart = useCallback(() => {
    sttRef.current?.pauseListening();
  }, []);
  const handleTTSEnd = useCallback(() => {
    if (voiceActiveRef.current)
      setTimeout(() => sttRef.current?.resumeListening(), 300);
  }, []);

  const tts = useTextToSpeech({ onSpeakStart: handleTTSStart, onSpeakEnd: handleTTSEnd });

  // ── Profile update — reads ALL new backend fields ─────────────────────────
  const handleProfileUpdate = useCallback(async (cid) => {
    const id = cid || conversationIdRef.current;
    if (!id || profileUpdatingRef.current) return;
    profileUpdatingRef.current = true;
    setProfileUpdating(true);
    try {
      const data = await updateProfile(id);
      if (data.profile)             setProfile(data.profile);
      if (data.completeness_pct != null) setCompleteness(data.completeness_pct);
      if (data.top_career_paths)    setTopCareers(data.top_career_paths);
      if (data.sidebar_notes)       setSidebarNotes(data.sidebar_notes);  // NEW
    } catch (err) {
      console.error("Profile update error:", err);
    } finally {
      profileUpdatingRef.current = false;
      setProfileUpdating(false);
    }
  }, []);

  // ── Voice result handler ───────────────────────────────────────────────────
  const handleVoiceResult = useCallback(async (text) => {
    if (!conversationIdRef.current || isProcessing || !text.trim()) return;
    tts.stop();
    setMessages(prev => [...prev, { id: Date.now(), role: "user", text: text.trim(), timestamp: new Date() }]);
    setIsProcessing(true);
    sttRef.current?.pauseListening();
    try {
      const res = await sendMessage(conversationIdRef.current, text.trim());
      setMessages(prev => [...prev, { id: Date.now() + 1, role: "bot", text: res.reply, timestamp: new Date() }]);
      setChatStatus(res.status);
      if (res.stage)        setChatStage(res.stage);
      if (res.turn_number)  setTurnCount(res.turn_number);
      tts.speak(res.reply);
      if (res.profile_update_required || (res.turn_number || 0) % 3 === 0)
        handleProfileUpdate(conversationIdRef.current);
    } catch {
      setMessages(prev => [...prev, { id: Date.now() + 1, role: "bot", text: "Sorry, something went wrong. Try again?", timestamp: new Date() }]);
      if (voiceActiveRef.current) setTimeout(() => sttRef.current?.resumeListening(), 300);
    } finally {
      setIsProcessing(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isProcessing, handleProfileUpdate]);

  const stt = useSpeechToText({ onFinalResult: handleVoiceResult, silenceTimeout: 2500 });
  const sttRef = useRef(stt);
  useEffect(() => { sttRef.current = stt; }, [stt]);

  // ── Init chat ──────────────────────────────────────────────────────────────
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { initChat(); }, []);

  const initChat = async () => {
    try {
      setIsProcessing(true);
      const data = await startChat();
      setConversationId(data.conversation_id);
      conversationIdRef.current = data.conversation_id;
      setChatStatus("active");
      if (data.stage) setChatStage(data.stage);
      setMessages([{ id: Date.now(), role: "bot", text: data.message, timestamp: new Date() }]);
      setTimeout(() => tts.speak(data.message), 500);
    } catch {
      setMessages([{ id: Date.now(), role: "bot", text: "Sorry, I couldn't connect. Please refresh.", timestamp: new Date() }]);
    } finally {
      setIsProcessing(false);
    }
  };

  // ── Text send ──────────────────────────────────────────────────────────────
  const handleSendText = async () => {
    const text = inputText.trim();
    if (!text || isProcessing || !conversationId) return;
    setInputText("");
    setMessages(prev => [...prev, { id: Date.now(), role: "user", text, timestamp: new Date() }]);
    setIsProcessing(true);
    try {
      const res = await sendMessage(conversationId, text);
      setMessages(prev => [...prev, { id: Date.now() + 1, role: "bot", text: res.reply, timestamp: new Date() }]);
      setChatStatus(res.status);
      if (res.stage)        setChatStage(res.stage);
      if (res.turn_number != null) setTurnCount(res.turn_number);
      const nextTurn = (res.turn_number ?? turnCount) + 1;
      // Only update on explicit flag OR every 3 turns to conserve quota
      if (res.profile_update_required || nextTurn % 3 === 0)
        handleProfileUpdate(conversationId);
    } catch {
      setMessages(prev => [...prev, { id: Date.now() + 1, role: "bot", text: "Sorry, something went wrong. Try again?", timestamp: new Date() }]);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSendText(); }
  };

  // ── Feature handlers ───────────────────────────────────────────────────────
  const handleAnalyze = () => { if (profile) setShowAnalysis(true); };

  const handleGenerateSop = async () => {
    if (!conversationIdRef.current || isGeneratingSop) return;
    setIsGeneratingSop(true);
    // DO NOT setIsProcessing — that triggers VoiceOrb "Thinking" state
    try {
      const data = await generateSop(conversationIdRef.current);
      setSopData({ sop_text: data.sop_text || "", tips: data.tips || [] });
      setShowSopModal(true);
    } catch (err) { console.error("SOP error:", err); }
    finally { setIsGeneratingSop(false); }
  };

  const handleDownloadReport = async () => {
    if (!conversationIdRef.current || isDownloading) return;
    setIsDownloading(true);
    try { await downloadReport(conversationIdRef.current); }
    catch (err) { console.error("Download error:", err); }
    finally { setIsDownloading(false); }
  };

  const [isExploring, setIsExploring] = useState(false);

  const handleExplore = async (careerPath) => {
    setShowAnalysis(false);
    setIsExploring(true);
    // DO NOT setIsProcessing — that triggers VoiceOrb "Thinking" state
    try { setExploreData(await exploreCareer(careerPath)); }
    catch (err) { console.error("Explore error:", err); }
    finally { setIsExploring(false); }
  };

  // ── Voice/mic ──────────────────────────────────────────────────────────────
  const toggleVoice = () => {
    if (voiceActive) { stt.stopListening(); tts.stop(); setVoiceActive(false); }
    else { setVoiceActive(true); if (!tts.isSpeaking) stt.startListening(); }
  };
  const toggleMic = () => { if (stt.isListening) stt.stopListening(); else stt.startListening(); };

  // ── New chat ───────────────────────────────────────────────────────────────
  const handleNewChat = () => {
    stt.stopListening(); tts.stop(); setVoiceActive(false);
    setMessages([]); setProfile(null); setCompleteness(0);
    setTopCareers([]); setSidebarNotes([]); setShowAnalysis(false);
    setExploreData(null); setShowSopModal(false);
    setSopData({ sop_text: "", tips: [] });
    setChatStatus("idle"); setChatStage("onboarding");
    setConversationId(null); setTurnCount(0); setInputText("");
    initChat();
  };

  // ── Sidebar toggle — KEY FIX ──────────────────────────────────────────────
  const toggleSidebar = useCallback(() => {
    setSidePanelOpen(prev => !prev);
  }, []);

  // Helpers
  const getVoiceStatusText = () => {
    if (tts.isSpeaking) return "Speaking";
    if (isProcessing)   return "Thinking";
    if (stt.interimTranscript || stt.currentTranscript) return "Listening";
    return "Ready";
  };

  const stageLabel = {
    onboarding:     "Getting started",
    discovery:      "Exploring you",
    recommendation: "Finding paths",
    refinement:     "Narrowing down",
    summary:        "Wrapping up",
    done:           "Complete",
  }[chatStage] || "Session active";

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="app-container" data-theme={theme}>

      {/* ── Sidebar — open/closed wired via isOpen prop ── */}
      <SidePanel
        profile={profile}
        completeness={completeness}
        careers={topCareers}
        sidebarNotes={sidebarNotes}
        onExplore={handleExplore}
        isOpen={sidePanelOpen}
        onToggle={toggleSidebar}
        profileUpdating={profileUpdating}
        conversationId={conversationId}
      />

      {/* ── Main chat ── */}
      <div className="chat-container">

        {/* Header */}
        <div className="chat-header">
          <div className="chat-header-left" style={{ paddingLeft: "40px" }}>
            <div className="session-info">
              <div className="session-title">Career Guidance</div>
              <div className="session-subtitle">
                <div className={`status-dot ${chatStatus === "active" ? "active" : ""}`} />
                {voiceActive
                  ? <span className="voice-badge">{getVoiceStatusText()}</span>
                  : <span>{stageLabel}</span>
                }
              </div>
            </div>
          </div>

          <div className="chat-header-actions">
            <button
              className="theme-toggle"
              onClick={toggleTheme}
              title={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
            >
              {theme === "light" ? <IconMoon /> : <IconSun />}
            </button>

            {profile && (
              <>
                <button
                  className="btn btn-ghost"
                  onClick={handleAnalyze}
                  style={{ gap: "6px", fontSize: "12px" }}
                >
                  <IconBarChart /> Analysis
                </button>
                <button
                  className="btn btn-ghost"
                  onClick={handleGenerateSop}
                  disabled={isGeneratingSop}
                  style={{ gap: "6px", fontSize: "12px" }}
                >
                  <IconEdit /> {isGeneratingSop ? "Writing…" : "Essay"}
                </button>
              </>
            )}

            <button
              className="btn btn-accent"
              onClick={handleNewChat}
              style={{ gap: "6px", fontSize: "12px" }}
            >
              <IconPlus /> New
            </button>
          </div>
        </div>

        {/* Messages */}
        <div className="chat-messages">
          {messages.length === 0 && !isProcessing && (
            <div style={{
              display: "flex", flexDirection: "column",
              alignItems: "center", justifyContent: "center",
              padding: "60px 20px", textAlign: "center", opacity: 0.5, flex: 1,
            }}>
              <div style={{ fontSize: "36px", marginBottom: "12px", opacity: 0.4 }}>✦</div>
              <div style={{
                fontFamily: "var(--font-display)", fontSize: "20px",
                fontWeight: 300, color: "var(--text-secondary)",
                letterSpacing: "-0.2px", fontStyle: "italic",
              }}>Start your career conversation</div>
              <div style={{ fontSize: "13px", color: "var(--text-tertiary)", marginTop: "8px" }}>
                Tell me about yourself — I'll help discover your path.
              </div>
            </div>
          )}

          {messages.map((msg) => (
            <ChatMessage key={msg.id} message={msg} />
          ))}

          {isProcessing && (
            <div className="chat-message bot">
              <div className="message-avatar" />
              <div className="message-body">
                <div className="message-sender">Ivy</div>
                <div className="typing-bubble">
                  <div className="typing-dot" />
                  <div className="typing-dot" />
                  <div className="typing-dot" />
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Live Transcript */}
        {voiceActive && !tts.isSpeaking && (stt.currentTranscript || stt.interimTranscript) && (
          <div className="live-transcript">
            <div className="live-transcript-row">
              <svg className="live-transcript-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/>
                <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
              </svg>
              <div className="live-transcript-text">
                {stt.currentTranscript && <span>{stt.currentTranscript}</span>}
                {stt.interimTranscript && <span className="interim-text"> {stt.interimTranscript}</span>}
              </div>
            </div>
            <div className="live-transcript-hint">Sending after pause…</div>
          </div>
        )}

        {/* Footer / Input */}
        <div className="chat-footer">
          <VoiceOrb
            isActive={voiceActive}
            isListening={stt.isListening}
            isSpeaking={tts.isSpeaking}
            isProcessing={isProcessing}
            isSupported={stt.isSupported}
            onToggle={toggleVoice}
          />
          <div className="voice-divider" />
          <div className="chat-input-wrapper">
            <div className="chat-input-row">
              <textarea
                ref={textareaRef}
                className="chat-textarea"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={isProcessing ? "Ivy is thinking…" : "Type your message…"}
                disabled={isProcessing}
                rows={1}
              />
              <button
                className="send-btn"
                onClick={handleSendText}
                disabled={isProcessing || !inputText.trim()}
                title="Send"
              >
                <IconSend />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ── Modals ── */}
      {showSopModal && (
        <SopModal
          text={sopData.sop_text}
          tips={sopData.tips}
          onClose={() => setShowSopModal(false)}
        />
      )}

      {showAnalysis && (
        <AnalysisDashboard
          profile={profile}
          onClose={() => setShowAnalysis(false)}
          onExplore={handleExplore}
          onDownload={handleDownloadReport}
          isDownloading={isDownloading}
        />
      )}

      {exploreData && (
        <ExploreModal data={exploreData} onClose={() => setExploreData(null)} />
      )}
    </div>
  );
};

export default ChatInterface;