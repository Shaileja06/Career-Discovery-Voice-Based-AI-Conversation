import React from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

const IconUser = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
  </svg>
);

const ChatMessage = ({ message }) => {
  const isBot = message.role === "bot";
  const timeStr = new Date(message.timestamp).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <div className={`chat-message ${isBot ? "bot" : "user"}`}>
      <div className="message-avatar">
        {!isBot && <IconUser />}
      </div>
      <div className="message-body">
        <div className="message-sender">{isBot ? "Ivy" : "You"}</div>
        <div className="message-bubble">
          {isBot ? (
            <div className="message-text markdown-body">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {message.text}
              </ReactMarkdown>
            </div>
          ) : (
            <div className="message-text">{message.text}</div>
          )}
        </div>
        <div className="message-time">{timeStr}</div>
      </div>
    </div>
  );
};

export default ChatMessage;