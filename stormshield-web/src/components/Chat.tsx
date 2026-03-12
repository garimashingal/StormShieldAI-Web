'use client';

import { useChat } from 'ai/react';
import { Send, Shield, Bot, User } from 'lucide-react';
import { useEffect, useRef } from 'react';

export default function Chat() {
    const { messages, input, handleInputChange, handleSubmit, isLoading } = useChat({
        api: '/api/chat',
        onError: (err) => {
            console.error("Chat Hook Error:", err);
            alert("Sorry, I encountered an error connecting to StormShield AI. Please try again.");
        },
        initialMessages: [
            {
                id: 'welcome-message',
                role: 'assistant',
                content: 'Hello! I am StormShield AI. How can I help you understand the current weather conditions, flood risks, or emergency procedures in Montgomery today?',
            },
        ],
    });

    const messagesEndRef = useRef<HTMLDivElement>(null);

    // Auto-scroll to bottom
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    return (
        <div className="flex flex-col h-[600px] glass-panel rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-xl">
            {/* Chat Header */}
            <div className="bg-slate-100/80 dark:bg-blue-950/80 border-b border-slate-200 dark:border-blue-800/50 p-4 flex items-center gap-3">
                <div className="p-2 bg-blue-500/10 rounded-lg">
                    <Shield className="w-5 h-5 text-blue-500" />
                </div>
                <div>
                    <h3 className="font-bold text-slate-800 dark:text-white">StormShield AI Assistant</h3>
                    <p className="text-xs text-slate-500 dark:text-cyan-200/70">Powered by Gemini 2.5 Flash</p>
                </div>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {messages.map((m) => (
                    <div
                        key={m.id}
                        className={`flex w-full ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                        <div className={`flex max-w-[80%] gap-3 ${m.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>

                            {/* Avatar */}
                            <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${m.role === 'user' ? 'bg-indigo-500 text-white' : 'bg-blue-500/20 text-blue-500 border border-blue-500/30'}`}>
                                {m.role === 'user' ? <User size={16} /> : <Bot size={16} />}
                            </div>

                            {/* Message Bubble */}
                            <div
                                className={`p-3 rounded-2xl text-sm leading-relaxed ${m.role === 'user'
                                    ? 'bg-blue-600 text-white rounded-tr-sm'
                                    : 'bg-white dark:bg-blue-900/40 text-slate-700 dark:text-white border border-slate-200 dark:border-blue-800/50 rounded-tl-sm shadow-sm'
                                    }`}
                            >
                                {/* Very basic markdown rendering for the assistant */}
                                {m.content.split('\n').map((line, i) => (
                                    <span key={i}>
                                        {line}
                                        <br />
                                    </span>
                                ))}
                            </div>
                        </div>
                    </div>
                ))}
                {isLoading && (
                    <div className="flex justify-start">
                        <div className="flex gap-3">
                            <div className="w-8 h-8 rounded-full bg-blue-500/20 text-blue-500 flex items-center justify-center flex-shrink-0">
                                <Bot size={16} />
                            </div>
                            <div className="p-3 bg-white dark:bg-blue-900/40 rounded-2xl rounded-tl-sm border border-slate-200 dark:border-blue-800/50 flex items-center gap-1">
                                <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce"></div>
                                <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                                <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
                            </div>
                        </div>
                    </div>
                )}
                <div ref={messagesEndRef} />
            </div>

            {/* Input Area */}
            <div className="p-4 bg-white/50 dark:bg-slate-900/50 border-t border-slate-200 dark:border-slate-800">
                <form onSubmit={handleSubmit} className="relative flex items-center">
                    <input
                        className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 rounded-full pl-4 pr-12 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all shadow-sm"
                        value={input}
                        placeholder="Ask about flood zones, weather conditions, or preparedness..."
                        onChange={handleInputChange}
                        disabled={isLoading}
                    />
                    <button
                        type="submit"
                        disabled={isLoading || !(input || '').trim()}
                        className="absolute right-2 p-2 bg-blue-500 text-white rounded-full hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                        <Send size={16} className={isLoading ? "opacity-0" : "opacity-100"} />
                        {isLoading && <div className="absolute inset-0 flex items-center justify-center"><div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin"></div></div>}
                    </button>
                </form>
                <p className="text-center text-[10px] text-slate-500 dark:text-slate-400 mt-2">
                    AI can make mistakes. For official emergency instructions, follow Montgomery EMA channels.
                </p>
            </div>
        </div>
    );
}
