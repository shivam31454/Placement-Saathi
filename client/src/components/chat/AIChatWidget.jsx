import React, { useState, useRef, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { MessageSquare, X, Send, Bot, User, Minimize2, Maximize2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../services/api';

const MotionDiv = motion.div;
const MotionButton = motion.button;

const AIChatWidget = () => {
    const location = useLocation();
    const isLanding = location.pathname === '/';

    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState([
        { role: 'assistant', content: "Hi! I'm your Placement Saathi AI assistant. How can I help you prepare for your career today?" }
    ]);
    const [inputValue, setInputValue] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isMinimized, setIsMinimized] = useState(false);
    const messagesEndRef = useRef(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        if (isOpen && !isMinimized) {
            scrollToBottom();
        }
    }, [messages, isOpen, isMinimized]);

    const handleSendMessage = async (e) => {
        e.preventDefault();
        if (!inputValue.trim() || isLoading) return;

        const userMessage = inputValue.trim();
        setInputValue('');

        const newMessages = [...messages, { role: 'user', content: userMessage }];
        setMessages(newMessages);
        setIsLoading(true);

        try {
            const history = newMessages.map(msg => ({
                role: msg.role,
                content: msg.content
            }));

            const response = await api.post('/ai/chat', {
                message: userMessage,
                history: history
            });

            if (response.data.success) {
                setMessages(prev => [...prev, { role: 'assistant', content: response.data.response }]);
            } else {
                setMessages(prev => [...prev, { role: 'assistant', content: response.data.message || "Sorry, I encountered an error." }]);
            }
        } catch (error) {
            console.error("Chat Error:", error);
            const errorMessage = error.response?.data?.message || "Sorry, I'm having trouble connecting right now.";
            setMessages(prev => [...prev, { role: 'assistant', content: errorMessage }]);
        } finally {
            setIsLoading(false);
        }
    };

    if (isLanding) {
        const isLight =
            typeof window !== 'undefined' &&
            localStorage.getItem('theme') === 'light' &&
            !document.documentElement.classList.contains('dark');

        return (
            <div className={`ide-scope${isLight ? ' ide-light' : ''}`} style={{ minHeight: 'auto', background: 'transparent' }}>
                <div className="ide-chat-root">
                    {isOpen && !isMinimized && (
                        <div className="ide-chat-window" role="dialog" aria-label="AI assistant chat">
                            <div className="ide-chat-bar">
                                <div className="ide-chat-title">
                                    <span className="ide-chat-dot" aria-hidden="true" />
                                    <span>ai.assistant</span>
                                </div>
                                <div style={{ display: 'flex', gap: '0.25rem' }}>
                                    <button
                                        type="button"
                                        onClick={() => setIsMinimized(true)}
                                        className="ide-chat-iconbtn"
                                        aria-label="Minimize chat"
                                        title="Minimize"
                                    >
                                        <Minimize2 className="w-4 h-4" aria-hidden="true" />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setIsOpen(false)}
                                        className="ide-chat-iconbtn"
                                        aria-label="Close chat"
                                        title="Close"
                                    >
                                        <X className="w-4 h-4" aria-hidden="true" />
                                    </button>
                                </div>
                            </div>

                            <div className="ide-chat-messages">
                                {messages.map((msg, idx) => (
                                    <div
                                        key={idx}
                                        className={`ide-chat-bubble ${msg.role === 'user' ? 'user' : 'assistant'}`}
                                    >
                                        {msg.content}
                                    </div>
                                ))}
                                {isLoading && (
                                    <div className="ide-chat-bubble assistant">Thinking…</div>
                                )}
                                <div ref={messagesEndRef} />
                            </div>

                            <form onSubmit={handleSendMessage} className="ide-chat-form">
                                <input
                                    type="text"
                                    value={inputValue}
                                    onChange={(e) => setInputValue(e.target.value)}
                                    placeholder="Ask about interviews or practice..."
                                    aria-label="Chat message"
                                    className="ide-chat-input"
                                />
                                <button
                                    type="submit"
                                    disabled={!inputValue.trim() || isLoading}
                                    aria-label="Send message"
                                    className="ide-chat-send"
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
                            className="ide-chat-launcher"
                            aria-label="Resume AI chat"
                        >
                            <span className="ide-chat-dot" aria-hidden="true" />
                            <span>ai.assistant</span>
                            <Maximize2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                    )}

                    {!isOpen && (
                        <button
                            type="button"
                            onClick={() => setIsOpen(true)}
                            className="ide-chat-launcher"
                            aria-label="Open AI chat assistant"
                        >
                            <MessageSquare className="w-4 h-4" aria-hidden="true" />
                            <span>ask ai</span>
                        </button>
                    )}
                </div>
            </div>
        );
    }

    return (
        <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end pointer-events-none">
            {/* Chat Window */}
            <AnimatePresence>
                {isOpen && !isMinimized && (
                    <MotionDiv
                        initial={{ opacity: 0, y: 20, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 20, scale: 0.95 }}
                        transition={{ duration: 0.2 }}
                        className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-[350px] sm:w-[380px] h-[500px] flex flex-col pointer-events-auto border border-gray-200 dark:border-gray-700 overflow-hidden mb-4"
                    >
                        {/* Header */}
                        <div className="bg-indigo-600 p-4 flex items-center justify-between text-white">
                            <div className="flex items-center gap-2">
                                <div className="bg-white/20 p-1.5 rounded-lg">
                                    <Bot className="w-5 h-5" />
                                </div>
                                <div>
                                    <h3 className="font-semibold text-sm">Placement Saathi AI</h3>
                                    <p className="text-xs text-indigo-100 flex items-center gap-1">
                                        <span className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse"></span>
                                        Online
                                    </p>
                                </div>
                            </div>
                            <div className="flex items-center gap-1">
                                <button
                                    onClick={() => setIsMinimized(true)}
                                    className="p-1.5 hover:bg-white/10 rounded-lg transition-colors"
                                    title="Minimize"
                                    aria-label="Minimize"
                                >
                                    <Minimize2 className="w-4 h-4" />
                                </button>
                                <button
                                    onClick={() => setIsOpen(false)}
                                    className="p-1.5 hover:bg-white/10 rounded-lg transition-colors"
                                    title="Close"
                                    aria-label="Close"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            </div>
                        </div>

                        {/* Messages Area */}
                        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50 dark:bg-gray-900/50">
                            {messages.map((msg, idx) => (
                                <div
                                    key={idx}
                                    className={`flex items-start gap-2.5 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
                                >
                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${msg.role === 'user'
                                        ? 'bg-indigo-100 text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-400'
                                        : 'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400'
                                        }`}>
                                        {msg.role === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                                    </div>
                                    <div className={`max-w-[80%] p-3 rounded-2xl text-sm ${msg.role === 'user'
                                        ? 'bg-indigo-600 text-white rounded-tr-none'
                                        : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 border border-gray-100 dark:border-gray-700 rounded-tl-none shadow-sm'
                                        }`}>
                                        <p className="whitespace-pre-wrap">{msg.content}</p>
                                    </div>
                                </div>
                            ))}
                            {isLoading && (
                                <div className="flex items-start gap-2.5">
                                    <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center flex-shrink-0">
                                        <Bot className="w-4 h-4" />
                                    </div>
                                    <div className="bg-white dark:bg-gray-800 p-3 rounded-2xl rounded-tl-none border border-gray-100 dark:border-gray-700 shadow-sm flex items-center gap-1">
                                        <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                                        <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
                                        <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce"></span>
                                    </div>
                                </div>
                            )}
                            <div ref={messagesEndRef} />
                        </div>

                        {/* Input Area */}
                        <div className="p-4 bg-white dark:bg-gray-800 border-t border-gray-100 dark:border-gray-700">
                            <form onSubmit={handleSendMessage} className="flex items-center gap-2">
                                <input
                                    type="text"
                                    value={inputValue}
                                    onChange={(e) => setInputValue(e.target.value)}
                                    placeholder="Type your message..."
                                    className="flex-1 bg-gray-100 dark:bg-gray-900 text-gray-900 dark:text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                                />
                                <button
                                    type="submit"
                                    disabled={!inputValue.trim() || isLoading}
                                    aria-label="Send message"
                                    className="p-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:hover:bg-indigo-600 text-white rounded-xl transition-colors shadow-lg shadow-indigo-500/20"
                                >
                                    <Send className="w-4 h-4" />
                                </button>
                            </form>
                        </div>
                    </MotionDiv>
                )}
            </AnimatePresence>

            {/* Minimized Tab */}
            <AnimatePresence>
                {isOpen && isMinimized && (
                    <MotionDiv
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 20 }}
                        className="mb-4 pointer-events-auto"
                    >
                        <button
                            onClick={() => setIsMinimized(false)}
                            className="bg-white dark:bg-gray-800 p-3 rounded-full shadow-lg border border-gray-200 dark:border-gray-700 text-indigo-600 dark:text-indigo-400 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors flex items-center gap-2 pr-4 group"
                        >
                            <div className="relative">
                                <Bot className="w-6 h-6" />
                                <span className="absolute top-0 right-0 w-2.5 h-2.5 bg-green-500 border-2 border-white dark:border-gray-800 rounded-full"></span>
                            </div>
                            <span className="font-medium text-sm">Resume Chat</span>
                            <Maximize2 className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity ml-1" />
                        </button>
                    </MotionDiv>
                )}
            </AnimatePresence>

            {/* Launcher Button */}
            {!isOpen && (
                <MotionButton
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setIsOpen(true)}
                    aria-label="Open AI chat assistant"
                    className="pointer-events-auto bg-indigo-600 hover:bg-indigo-700 text-white p-4 rounded-full shadow-lg shadow-indigo-600/30 flex items-center justify-center transition-colors group relative"
                >
                    <MessageSquare className="w-6 h-6" />
                    <span className="absolute right-0 top-0 flex h-3 w-3 -mt-1 -mr-1">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-3 w-3 bg-indigo-500"></span>
                    </span>

                    {/* Tooltip */}
                    <div className="absolute right-full mr-4 bg-white dark:bg-gray-800 text-gray-800 dark:text-white text-xs font-semibold px-3 py-1.5 rounded-lg shadow-md whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                        Chat with AI
                        <div className="absolute top-1/2 -right-1 w-2 h-2 bg-white dark:bg-gray-800 transform -translate-y-1/2 rotate-45"></div>
                    </div>
                </MotionButton>
            )}
        </div>
    );
};

export default AIChatWidget;
