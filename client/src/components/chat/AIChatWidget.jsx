import React, { useState, useRef, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { MessageSquare, X, Send, Minimize2, Maximize2 } from 'lucide-react';
import api from '../../services/api';

const AIChatWidget = () => {
  const location = useLocation();
  const isHidden =
    location.pathname === '/mock-interview' ||
    /^\/test\/[^/]+\/live\/?$/.test(location.pathname);

  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content:
        "Hi! I'm your Placement Saathi AI assistant. How can I help you prepare for your career today?",
    },
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen && !isMinimized) {
      scrollToBottom();
    }
  }, [messages, isOpen, isMinimized]);

  if (isHidden) {
    return null;
  }

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!inputValue.trim() || isLoading) return;

    const userMessage = inputValue.trim();
    setInputValue('');

    const newMessages = [...messages, { role: 'user', content: userMessage }];
    setMessages(newMessages);
    setIsLoading(true);

    try {
      const history = newMessages.map((msg) => ({
        role: msg.role,
        content: msg.content,
      }));

      const response = await api.post('/ai/chat', {
        message: userMessage,
        history,
      });

      if (response.data.success) {
        setMessages((prev) => [
          ...prev,
          { role: 'assistant', content: response.data.response },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            role: 'assistant',
            content: response.data.message || 'Sorry, I encountered an error.',
          },
        ]);
      }
    } catch (error) {
      console.error('Chat Error:', error);
      const status = error.response?.status;
      const retryAfter = error.response?.data?.retryAfter;
      let errorMessage =
        error.response?.data?.error ||
        error.response?.data?.message ||
        "Sorry, I'm having trouble connecting right now.";

      if (status === 429) {
        errorMessage = retryAfter
          ? `Rate limit reached. Please try again in ${retryAfter} seconds.`
          : error.response?.data?.error || 'Too many requests right now. Please wait a moment and try again.';
      } else if (status === 503) {
        errorMessage = error.response?.data?.error || 'AI is temporarily unavailable. Please try again shortly.';
      }

      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: errorMessage },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-[45] flex flex-col items-end pointer-events-none">
      {isOpen && !isMinimized && (
        <div
          role="dialog"
          aria-label="AI assistant chat"
          className="pointer-events-auto w-[min(370px,calc(100vw-2rem))] h-[480px] mb-3 bg-panel border border-line rounded-xl shadow-window flex flex-col overflow-hidden"
        >
          <div className="px-3.5 py-2.5 bg-panel-2 border-b border-line flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-mono text-xs text-ink">
              <span className="w-2 h-2 rounded-full bg-good shrink-0" aria-hidden="true" />
              <span>ai.assistant</span>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setIsMinimized(true)}
                aria-label="Minimize chat"
                title="Minimize"
                className="p-1.5 rounded text-muted hover:text-ink hover:bg-panel transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close chat"
                title="Close"
                className="p-1.5 rounded text-muted hover:text-ink hover:bg-panel transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3 bg-canvas">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`max-w-[85%] px-3.5 py-2.5 rounded-lg border font-sans text-sm leading-relaxed whitespace-pre-wrap ${
                  msg.role === 'user'
                    ? 'self-end bg-panel-2 border-accent text-ink'
                    : 'self-start bg-panel border-line text-ink'
                }`}
              >
                {msg.content}
              </div>
            ))}
            {isLoading && (
              <div className="self-start px-3.5 py-2.5 rounded-lg border border-line bg-panel font-mono text-xs text-muted">
                Thinking...
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <form
            onSubmit={handleSendMessage}
            className="p-3 bg-panel-2 border-t border-line flex items-center gap-2"
          >
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Ask about interviews or practice..."
              aria-label="Chat message"
              className="flex-1 bg-canvas text-ink border border-line rounded-lg px-3 py-2 font-sans text-sm placeholder:text-muted focus:outline-none focus:border-accent"
            />
            <button
              type="submit"
              disabled={!inputValue.trim() || isLoading}
              aria-label="Send message"
              className="p-2.5 rounded-lg bg-accent text-accent-ink border border-accent disabled:opacity-50 disabled:cursor-not-allowed transition-transform hover:-translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>
        </div>
      )}

      {isOpen && isMinimized && (
        <button
          type="button"
          onClick={() => setIsMinimized(false)}
          aria-label="Resume AI chat"
          className="pointer-events-auto inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-panel text-ink border border-line font-mono text-xs font-bold shadow-window hover:border-accent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <span className="w-2 h-2 rounded-full bg-good shrink-0" aria-hidden="true" />
          <span>ai.assistant</span>
          <Maximize2 className="w-3.5 h-3.5 text-muted" aria-hidden="true" />
        </button>
      )}

      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Open AI chat assistant"
          className="pointer-events-auto inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-panel text-ink border border-line font-mono text-xs font-bold shadow-window hover:border-accent hover:-translate-y-px transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <MessageSquare className="w-4 h-4 text-accent" aria-hidden="true" />
          <span>ask ai</span>
        </button>
      )}
    </div>
  );
};

export default AIChatWidget;
