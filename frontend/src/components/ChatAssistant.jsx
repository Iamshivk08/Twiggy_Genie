import React, { useEffect, useRef, useState } from "react";
import {
  Sparkles,
  X,
  Send,
  RotateCcw,
  ArrowUpRight,
  MessageCircle,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";

import { sendMessage } from "../services/aiService";
import "../ChatAssistant.css";
const STORAGE_KEY = "twiggy_genie_chat";

const WELCOME_MESSAGE = {
  id: "welcome",
  role: "assistant",
  text: "Hello! I'm Genie, your personal food companion. What are you craving today?",
  time: new Date().toISOString(),
};

const SUGGESTIONS = [
  "Recommend vegetarian food",
  "Find meals under ₹200",
  "Show me high-protein food",
  "Suggest Jain-friendly dishes",
];

function getSavedMessages() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (saved) {
      const parsed = JSON.parse(saved);

      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch (error) {
    console.error("Unable to load Genie chat history:", error);
  }

  return [WELCOME_MESSAGE];
}

function formatTime(time) {
  if (!time) return "";

  return new Date(time).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getAssistantReply(result) {
  if (typeof result === "string") {
    return result;
  }

  if (result && typeof result === "object") {
    const reply =
      result.reply ?? result.response ?? result.answer ?? result.message;

    if (typeof reply === "string") {
      return reply;
    }
  }

  return "I couldn't generate a response. Please try again.";
}

export default function ChatAssistant({ chatOpen, setChatOpen }) {
  const [chatMessages, setChatMessages] = useState(getSavedMessages);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);

  const chatEndRef = useRef(null);
  const chatInputRef = useRef(null);
  const requestInProgress = useRef(false);

  // Save conversation history
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(chatMessages));
    } catch (error) {
      console.error("Unable to save Genie chat history:", error);
    }
  }, [chatMessages]);

  // Automatically scroll to the latest message
  useEffect(() => {
    if (chatOpen) {
      chatEndRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "end",
      });
    }
  }, [chatMessages, chatLoading, chatOpen]);

  // Focus input when chat opens
  useEffect(() => {
    if (chatOpen) {
      const timer = setTimeout(() => {
        chatInputRef.current?.focus();
      }, 250);

      return () => clearTimeout(timer);
    }
  }, [chatOpen]);

  // Send message to existing AI backend
  const handleSendMessage = async (event, suggestedMessage = "") => {
    event?.preventDefault();

    const message = (suggestedMessage || chatInput).trim();

    if (!message || requestInProgress.current) {
      return;
    }

    requestInProgress.current = true;

    const userMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      text: message,
      time: new Date().toISOString(),
    };

    setChatMessages((previous) => [...previous, userMessage]);

    setChatInput("");
    setChatLoading(true);

    try {
      const result = await sendMessage(message);
      const reply = getAssistantReply(result);

      const assistantMessage = {
        id: `assistant-${Date.now()}`,
        role: "assistant",
        text: reply,
        time: new Date().toISOString(),
      };

      setChatMessages((previous) => [...previous, assistantMessage]);
    } catch (error) {
      console.error("Genie AI request failed:", error);

      const errorMessage = {
        id: `error-${Date.now()}`,
        role: "assistant",
        text: "I'm having trouble connecting right now. Please check your connection and try again.",
        time: new Date().toISOString(),
      };

      setChatMessages((previous) => [...previous, errorMessage]);
    } finally {
      setChatLoading(false);
      requestInProgress.current = false;

      setTimeout(() => {
        chatInputRef.current?.focus();
      }, 100);
    }
  };

  // Clear chat history
  const clearChatHistory = () => {
    if (requestInProgress.current) return;

    const welcome = {
      ...WELCOME_MESSAGE,
      id: `welcome-${Date.now()}`,
      time: new Date().toISOString(),
    };

    setChatMessages([welcome]);

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([welcome]));
    } catch (error) {
      console.error("Unable to clear chat history:", error);
    }
  };

  // Enter sends; Shift + Enter creates a new line
  const handleKeyDown = (event) => {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      handleSendMessage(event);
    }
  };

  return (
    <>
      {/* Floating Genie Button */}
      <motion.button
        type="button"
        className="tg-genie-floating-button"
        onClick={() => setChatOpen((previous) => !previous)}
        whileHover={{ scale: 1.06 }}
        whileTap={{ scale: 0.94 }}
        aria-label="Open Genie AI assistant"
      >
        {chatOpen ? (
          <X size={23} />
        ) : (
          <>
            <Sparkles size={23} />
            <span className="tg-genie-button-pulse" />
          </>
        )}
      </motion.button>

      {/* Chat Window */}
      <AnimatePresence>
        {chatOpen && (
          <motion.div
            className="tg-chat-panel"
            initial={{
              opacity: 0,
              y: 25,
              scale: 0.96,
            }}
            animate={{
              opacity: 1,
              y: 0,
              scale: 1,
            }}
            exit={{
              opacity: 0,
              y: 25,
              scale: 0.96,
            }}
            transition={{
              duration: 0.25,
              ease: "easeOut",
            }}
          >
            {/* Header */}
            <div className="tg-chat-header">
              <div className="tg-chat-brand">
                <div className="tg-chat-avatar">
                  <Sparkles size={23} />
                  <span className="tg-online-dot" />
                </div>

                <div className="tg-chat-brand-info">
                  <h3>Genie</h3>

                  <span>
                    <span className="tg-status-dot" />
                    Your AI food companion
                  </span>
                </div>
              </div>

              <div className="tg-chat-header-actions">
                <button
                  type="button"
                  className="tg-chat-icon-btn"
                  onClick={clearChatHistory}
                  disabled={chatLoading}
                  title="Clear conversation"
                  aria-label="Clear conversation"
                >
                  <RotateCcw size={17} />
                </button>

                <button
                  type="button"
                  className="tg-chat-icon-btn"
                  onClick={() => setChatOpen(false)}
                  title="Close chat"
                  aria-label="Close chat"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            {/* Introduction */}
            <div className="tg-chat-intro">
              <div className="tg-chat-intro-label">
                <Sparkles size={13} />
                YOUR PERSONAL FOOD ASSISTANT
              </div>

              <h2>Cravings? Let's fix that.</h2>

              <p>
                Tell me what you're in the mood for. I'll help you discover
                something delicious.
              </p>
            </div>

            {/* Suggested Prompts */}
            {chatMessages.length <= 1 && (
              <div className="tg-chat-suggestions">
                <span className="tg-suggestion-heading">TRY ASKING</span>

                <div className="tg-suggestion-list">
                  {SUGGESTIONS.map((prompt) => (
                    <button
                      type="button"
                      key={prompt}
                      className="tg-suggestion-chip"
                      disabled={chatLoading}
                      onClick={() => handleSendMessage(null, prompt)}
                    >
                      {prompt}
                      <ArrowUpRight size={14} />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Messages */}
            <div className="tg-chat-messages">
              {chatMessages.map((message) => (
                <div
                  key={message.id}
                  className={`tg-message-row ${message.role}`}
                >
                  {message.role === "assistant" && (
                    <div className="tg-message-avatar">
                      <Sparkles size={15} />
                    </div>
                  )}

                  <div className="tg-message-content">
                    <div className="tg-message-bubble">{message.text}</div>

                    <span className="tg-message-time">
                      {formatTime(message.time)}
                    </span>
                  </div>
                </div>
              ))}

              {/* Typing Indicator */}
              {chatLoading && (
                <div className="tg-message-row assistant">
                  <div className="tg-message-avatar">
                    <Sparkles size={15} />
                  </div>

                  <div className="tg-typing-bubble">
                    <span />
                    <span />
                    <span />
                  </div>
                </div>
              )}

              <div ref={chatEndRef} />
            </div>

            {/* Message Input */}
            <form className="tg-chat-form" onSubmit={handleSendMessage}>
              <div className="tg-chat-input-wrapper">
                <textarea
                  ref={chatInputRef}
                  value={chatInput}
                  onChange={(event) => setChatInput(event.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Ask Genie about your cravings..."
                  rows={1}
                  disabled={chatLoading}
                  aria-label="Message Genie"
                />

                <button
                  type="submit"
                  className="tg-chat-send"
                  disabled={!chatInput.trim() || chatLoading}
                  aria-label="Send message"
                >
                  <Send size={18} />
                </button>
              </div>

              <div className="tg-chat-footer">
                <span>
                  <Sparkles size={12} />
                  Powered by Twiggy Genie AI
                </span>

                <span>Enter to send · Shift + Enter for a new line</span>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
