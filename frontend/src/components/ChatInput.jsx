import React, { useState, useEffect } from "react";
import { FaMicrophone, FaMicrophoneSlash, FaPaperPlane } from "react-icons/fa";
import useSpeechToText from "../hooks/useSpeechToText";

const ChatInput = ({ onSend, disabled }) => {
  const [inputText, setInputText] = useState("");
  const {
    isListening,
    transcript,
    interimTranscript,
    isSupported,
    startListening,
    stopListening,
    resetTranscript,
  } = useSpeechToText();

  // When speech transcript updates, append to input
  useEffect(() => {
    if (transcript) {
      setInputText((prev) => {
        const trimmedPrev = prev.trim();
        const trimmedTranscript = transcript.trim();
        if (trimmedPrev && !trimmedPrev.endsWith(trimmedTranscript)) {
          return trimmedPrev + " " + trimmedTranscript;
        }
        return trimmedTranscript;
      });
    }
  }, [transcript]);

  const handleSend = () => {
    const text = inputText.trim();
    if (!text || disabled) return;

    onSend(text);
    setInputText("");
    resetTranscript();

    if (isListening) {
      stopListening();
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const toggleMic = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  };

  return (
    <div className="chat-input-container">
      {isListening && (
        <div className="listening-indicator">
          <div className="pulse-dot" />
          <span>Listening...</span>
          {interimTranscript && (
            <span className="interim-text">{interimTranscript}</span>
          )}
        </div>
      )}

      <div className="chat-input-row">
        {isSupported && (
          <button
            className={`mic-button ${isListening ? "active" : ""}`}
            onClick={toggleMic}
            disabled={disabled}
            title={isListening ? "Stop listening" : "Start voice input"}
          >
            {isListening ? <FaMicrophoneSlash /> : <FaMicrophone />}
          </button>
        )}

        <textarea
          className="chat-textarea"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={
            disabled ? "Please wait..." : "Type or speak your message..."
          }
          disabled={disabled}
          rows={1}
        />

        <button
          className="send-button"
          onClick={handleSend}
          disabled={disabled || !inputText.trim()}
          title="Send message"
        >
          <FaPaperPlane />
        </button>
      </div>
    </div>
  );
};

export default ChatInput;