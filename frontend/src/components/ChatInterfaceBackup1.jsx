import React, { useState, useRef, useEffect, useCallback } from "react";
import ChatMessage from "./ChatMessage";
import VoiceOrb from "./VoiceOrb";
import SidePanel from "./SidePanel";
import AnalysisDashboard from "./AnalysisDashboard";
import useSpeechToText from "../hooks/useSpeechToText";
import useTextToSpeech from "../hooks/useTextToSpeech";
import {
  startChat,
  sendMessage,
  updateProfile,
  analyzeChat,
  exploreCareer,
} from "../services/api";

const ChatInterface = () => {
  const [conversationId, setConversationId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [chatStatus, setChatStatus] = useState("idle");

  const [profile, setProfile] = useState(null);
  const [completeness, setCompleteness] = useState(0);
  const [topCareers, setTopCareers] = useState([]);
  const [profileUpdating, setProfileUpdating] = useState(false);

  const [sidePanelOpen, setSidePanelOpen] = useState(true);
  const [analysis, setAnalysis] = useState(null);
  const [showAnalysis, setShowAnalysis] = useState(false);
  const [voiceActive, setVoiceActive] = useState(false);

  const messagesEndRef = useRef(null);
  const conversationIdRef = useRef(null);
  const voiceActiveRef = useRef(false);

  useEffect(() => {
    conversationIdRef.current = conversationId;
  }, [conversationId]);

  useEffect(() => {
    voiceActiveRef.current = voiceActive;
  }, [voiceActive]);

  // ── TTS callbacks: pause/resume mic ──
  const handleTTSStart = useCallback(() => {
    // Pause mic when bot starts speaking
    sttRef.current?.pauseListening();
  }, []);

  const handleTTSEnd = useCallback(() => {
    // Resume mic when bot finishes speaking (only if voice mode is on)
    if (voiceActiveRef.current) {
      setTimeout(() => {
        sttRef.current?.resumeListening();
      }, 300); // small delay to avoid catching tail-end audio
    }
  }, []);

  // ── Hooks ──
  const tts = useTextToSpeech({
    onSpeakStart: handleTTSStart,
    onSpeakEnd: handleTTSEnd,
  });

  const handleVoiceResult = useCallback(
    async (text) => {
      if (!conversationIdRef.current || isProcessing || !text.trim()) return;

      // Stop TTS if somehow still speaking
      tts.stop();

      const userMsg = {
        id: Date.now(),
        role: "user",
        text: text.trim(),
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, userMsg]);
      setIsProcessing(true);

      // Pause listening during API call
      sttRef.current?.pauseListening();

      try {
        const response = await sendMessage(
          conversationIdRef.current,
          text.trim()
        );

        const botMsg = {
          id: Date.now() + 1,
          role: "bot",
          text: response.reply,
          timestamp: new Date(),
        };
        setMessages((prev) => [...prev, botMsg]);
        setChatStatus(response.status);

        // Speak reply — mic stays paused until TTS finishes (handleTTSEnd)
        tts.speak(response.reply);

        if (response.profile_update_required) {
          handleProfileUpdate();
        }
      } catch (error) {
        console.error("Failed to send message:", error);
        const errorMsg = {
          id: Date.now() + 1,
          role: "bot",
          text: "Sorry, something went wrong. Could you try again?",
          timestamp: new Date(),
        };
        setMessages((prev) => [...prev, errorMsg]);

        // Resume listening on error since TTS won't fire
        if (voiceActiveRef.current) {
          setTimeout(() => sttRef.current?.resumeListening(), 300);
        }
      } finally {
        setIsProcessing(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isProcessing]
  );

  const stt = useSpeechToText({
    onFinalResult: handleVoiceResult,
    silenceTimeout: 2500,
  });

  // Store stt ref so TTS callbacks can access it
  const sttRef = useRef(stt);
  useEffect(() => {
    sttRef.current = stt;
  }, [stt]);

  // ── REMOVE the old useEffect that stopped TTS on interim speech ──
  // (No longer needed — mic is off while bot speaks)

  // Auto-scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    initChat();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const initChat = async () => {
    try {
      setIsProcessing(true);
      const data = await startChat();
      setConversationId(data.conversation_id);
      conversationIdRef.current = data.conversation_id;
      setChatStatus("active");

      const greeting = {
        id: Date.now(),
        role: "bot",
        text: data.message,
        timestamp: new Date(),
      };
      setMessages([greeting]);

      // Speak greeting — mic will resume after via handleTTSEnd
      setTimeout(() => tts.speak(data.message), 500);
    } catch (error) {
      console.error("Failed to start chat:", error);
      setMessages([
        {
          id: Date.now(),
          role: "bot",
          text: "Sorry, I couldn't connect. Please refresh.",
          timestamp: new Date(),
        },
      ]);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleProfileUpdate = async () => {
    if (!conversationIdRef.current || profileUpdating) return;
    setProfileUpdating(true);
    try {
      const profileData = await updateProfile(conversationIdRef.current);
      setProfile(profileData.profile);
      setCompleteness(profileData.completeness_pct);
      setTopCareers(profileData.top_career_paths || []);
    } catch (error) {
      console.error("Failed to update profile:", error);
    } finally {
      setProfileUpdating(false);
    }
  };

  const handleAnalyze = async () => {
    if (!conversationId) return;
    setIsProcessing(true);
    try {
      const result = await analyzeChat(conversationId);
      setAnalysis(result);
      setShowAnalysis(true);
    } catch (error) {
      console.error("Failed to analyze:", error);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleExplore = async (careerPath) => {
    try {
      const data = await exploreCareer(careerPath);
      const exploreMsg = {
        id: Date.now(),
        role: "bot",
        text: `📚 ${data.career_path}\n\n${data.preparation_guide}\n\nResources:\n${data.resources.map((r) => `• ${r}`).join("\n")}\n\nTrends:\n${data.current_trends}`,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, exploreMsg]);
      tts.speak(
        `Here's what I found about ${data.career_path}. ${data.preparation_guide}`
      );
    } catch (error) {
      console.error("Failed to explore:", error);
    }
  };

  const toggleVoice = () => {
    if (voiceActive) {
      stt.stopListening();
      tts.stop();
      setVoiceActive(false);
    } else {
      setVoiceActive(true);
      // If bot is not speaking, start listening immediately
      if (!tts.isSpeaking) {
        stt.startListening();
      }
      // If bot IS speaking, mic will auto-resume when TTS ends (handleTTSEnd)
    }
  };

  const handleNewChat = () => {
    stt.stopListening();
    tts.stop();
    setVoiceActive(false);
    setMessages([]);
    setProfile(null);
    setCompleteness(0);
    setTopCareers([]);
    setAnalysis(null);
    setShowAnalysis(false);
    setChatStatus("idle");
    setConversationId(null);
    initChat();
  };

  return (
    <div className="app-container">
      <SidePanel
        profile={profile}
        completeness={completeness}
        careers={topCareers}
        onExplore={handleExplore}
        isOpen={sidePanelOpen}
        onToggle={() => setSidePanelOpen(!sidePanelOpen)}
        profileUpdating={profileUpdating}
      />

      <div className={`chat-container ${sidePanelOpen ? "with-panel" : ""}`}>
        <div className="chat-header">
          <div className="chat-header-left">
            <div className={`header-dot ${voiceActive ? "active" : ""}`} />
            <h1>Career AI Guide</h1>
            {voiceActive && (
              <span className="voice-status">
                {tts.isSpeaking
                  ? "🔊 Speaking..."
                  : isProcessing
                    ? "⏳ Thinking..."
                    : stt.interimTranscript || stt.currentTranscript
                      ? "👂 Hearing you..."
                      : "🎙️ Listening..."}
              </span>
            )}
          </div>
          <div className="chat-header-right">
            {chatStatus === "ready_for_analysis" && (
              <button className="analyze-button" onClick={handleAnalyze}>
                🎯 View Analysis
              </button>
            )}
            <button className="new-chat-button" onClick={handleNewChat}>
              + New
            </button>
          </div>
        </div>

        <div className="chat-messages">
          {messages.map((msg) => (
            <ChatMessage key={msg.id} message={msg} />
          ))}

          {isProcessing && (
            <div className="chat-message bot">
              <div className="message-avatar">🤖</div>
              <div className="message-content">
                <div className="typing-indicator">
                  <span></span>
                  <span></span>
                  <span></span>
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {voiceActive &&
          !tts.isSpeaking &&
          (stt.currentTranscript || stt.interimTranscript) && (
            <div className="live-transcript">
              <div className="live-transcript-text">
                {stt.currentTranscript && (
                  <span className="final-text">{stt.currentTranscript}</span>
                )}
                {stt.interimTranscript && (
                  <span className="interim-text"> {stt.interimTranscript}</span>
                )}
              </div>
              <div className="transcript-hint">Sending after pause...</div>
            </div>
          )}

        <VoiceOrb
          isActive={voiceActive}
          isListening={stt.isListening}
          isSpeaking={tts.isSpeaking}
          isProcessing={isProcessing}
          isSupported={stt.isSupported}
          onToggle={toggleVoice}
        />
      </div>

      {showAnalysis && (
        <AnalysisDashboard
          analysis={analysis}
          onClose={() => setShowAnalysis(false)}
          onExplore={handleExplore}
        />
      )}
    </div>
  );
};

export default ChatInterface;