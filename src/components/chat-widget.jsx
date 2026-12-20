'use client';

import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { MessageCircle, X, Send, Minimize2, Maximize2, Loader2, Bot, User } from 'lucide-react';
import { cn } from '@/utils/cn';

function getLocalAssistantHelp(question) {
    const q = question.toLowerCase();
    if (q.includes('share') || q.includes('password') || q.includes('link')) {
        return (
            'To share a file with a password:\n' +
            '1. Hover a file (or open it in the File Inspector) and click Share.\n' +
            '2. Toggle "Password protection" on and enter a password (4+ characters).\n' +
            '3. Optionally choose an expiration date, then click "Generate link".\n\n' +
            'Note: Live AI responses require GEMINI_API_KEY (or OPENAI_API_KEY) in .env.local.'
        );
    }
    if (q.includes('storage') || q.includes('limit') || q.includes('quota') || q.includes('size')) {
        return (
            'Each NimbusVault Free account includes 10 GB of private storage, with up to 50 MB per uploaded file. ' +
            'You can track usage on the Dashboard Overview card or under Plan & billing.\n\n' +
            'Note: Live AI responses require GEMINI_API_KEY (or OPENAI_API_KEY) in .env.local.'
        );
    }
    if (q.includes('restore') || q.includes('trash') || q.includes('delete')) {
        return (
            'To restore deleted files:\n' +
            '1. Open "Trash" in the left sidebar.\n' +
            '2. Click the Restore icon on any file to move it back to its original folder (or use "Empty Trash" to purge permanently).\n\n' +
            'Note: Live AI responses require GEMINI_API_KEY (or OPENAI_API_KEY) in .env.local.'
        );
    }
    if (q.includes('folder')) {
        return (
            'To create a folder, click "+ Create new" → "New folder" in the header (or the "+" button next to FOLDERS in the sidebar).\n\n' +
            'Note: Live AI responses require GEMINI_API_KEY (or OPENAI_API_KEY) in .env.local.'
        );
    }
    return (
        'Live AI chat is not configured yet because GEMINI_API_KEY (or OPENAI_API_KEY) is missing from .env.local.\n\n' +
        'Add GEMINI_API_KEY=your_gemini_api_key to .env.local and restart `npm run dev` to enable full Gemini responses. ' +
        'In the meantime, you can ask me about password sharing, storage limits, folders, or restoring Trash files.'
    );
}

export function ChatWidget() {
    const [isOpen, setIsOpen] = useState(false);
    const [isMinimized, setIsMinimized] = useState(false);
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const messagesEndRef = useRef(null);
    const inputRef = useRef(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    useEffect(() => {
        if (isOpen && !isMinimized && inputRef.current) {
            inputRef.current.focus();
        }
    }, [isOpen, isMinimized]);

    useEffect(() => {
        const handleOpenChat = (event) => {
            const prompt = event?.detail?.prompt;
            setIsOpen(true);
            setIsMinimized(false);
            if (typeof prompt === 'string' && prompt.trim()) {
                setInput(prompt);
            }
        };
        window.addEventListener('nimbus:open-chat', handleOpenChat);
        return () => window.removeEventListener('nimbus:open-chat', handleOpenChat);
    }, []);

    const suggestions = [
        'How do I share a file with a password?',
        'What is my storage limit?',
        'How to restore deleted files?',
    ];

    const sendMessageText = async (textToSend) => {
        const trimmedInput = textToSend.trim();
        if (!trimmedInput || isLoading) return;

        const userMessage = { id: Date.now().toString(), role: 'user', content: trimmedInput };
        const historyPayload = [...messages, userMessage]
            .filter((m) => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim().length > 0)
            .map(({ role, content }) => ({ role, content: content.trim() }));

        setMessages((prev) => [...prev, userMessage]);
        setInput('');
        setIsLoading(true);

        try {
            const response = await fetch('/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ messages: historyPayload }),
            });

            if (!response.ok) {
                let errMsg = 'Failed to send message';
                try {
                    const errData = await response.json();
                    if (errData?.error) errMsg = errData.error;
                } catch {}
                if (response.status === 401) {
                    errMsg = 'Please sign in to use Nimbus AI Assistant.';
                } else if (response.status === 503) {
                    setMessages((prev) => [
                        ...prev,
                        {
                            id: (Date.now() + 1).toString(),
                            role: 'assistant',
                            content: getLocalAssistantHelp(trimmedInput),
                        },
                    ]);
                    return;
                }
                throw new Error(errMsg);
            }

            if (!response.body) {
                throw new Error('Empty response from AI server.');
            }

            const reader = response.body.getReader();
            const decoder = new TextDecoder();

            const assistantMsgId = (Date.now() + 1).toString();
            setMessages((prev) => [...prev, { id: assistantMsgId, role: 'assistant', content: '' }]);

            let accumulatedContent = '';

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;

                const chunk = decoder.decode(value, { stream: true });
                accumulatedContent += chunk;

                setMessages((prev) =>
                    prev.map((msg) =>
                        msg.id === assistantMsgId ? { ...msg, content: accumulatedContent } : msg
                    )
                );
            }

            if (!accumulatedContent.trim()) {
                setMessages((prev) =>
                    prev.map((msg) =>
                        msg.id === assistantMsgId
                            ? { ...msg, content: 'No response was returned from the AI service. Please try again.' }
                            : msg
                    )
                );
            }
        } catch (error) {
            console.error('Chat error:', error);
            setMessages((prev) => [
                ...prev,
                {
                    id: (Date.now() + 1).toString(),
                    role: 'assistant',
                    content: error.message || "Sorry, I'm having trouble connecting right now. Please try again.",
                },
            ]);
        } finally {
            setIsLoading(false);
        }
    };

    const handleSendMessage = (e) => {
        e.preventDefault();
        sendMessageText(input);
    };

    if (!isOpen) {
        return (
            <Button
                onClick={() => setIsOpen(true)}
                className="fixed bottom-5 right-5 h-12 w-12 rounded-full shadow-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white z-50 transition-transform hover:scale-105"
                title="Open Nimbus AI Assistant"
            >
                <MessageCircle className="h-5 w-5" />
            </Button>
        );
    }

    return (
        <div
            className={cn(
                'fixed z-50 transition-all duration-200 shadow-2xl rounded-2xl overflow-hidden border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900',
                isMinimized
                    ? 'bottom-5 right-5 w-72 h-13'
                    : 'bottom-5 right-5 w-[340px] sm:w-[380px] h-[500px] max-h-[82vh]'
            )}
        >
            {/* Header */}
            <div
                className="bg-[#2563EB] px-4 py-3.5 flex items-center justify-between cursor-pointer select-none"
                onClick={() => setIsMinimized(!isMinimized)}
            >
                <div className="flex items-center gap-2 text-white font-medium text-xs sm:text-sm">
                    <Bot className="w-4 h-4 text-blue-100" />
                    <span>Nimbus Assistant</span>
                </div>
                <div className="flex items-center gap-1 text-white/80">
                    <button
                        onClick={(e) => {
                            e.stopPropagation();
                            setIsMinimized(!isMinimized);
                        }}
                        className="p-1 hover:bg-white/15 rounded-md transition-colors"
                        title={isMinimized ? 'Maximize' : 'Minimize'}
                    >
                        {isMinimized ? (
                            <Maximize2 className="w-3.5 h-3.5 text-white" />
                        ) : (
                            <Minimize2 className="w-3.5 h-3.5 text-white" />
                        )}
                    </button>
                    <button
                        onClick={(e) => {
                            e.stopPropagation();
                            setIsOpen(false);
                        }}
                        className="p-1 hover:bg-white/15 rounded-md transition-colors"
                        title="Close"
                    >
                        <X className="w-3.5 h-3.5 text-white" />
                    </button>
                </div>
            </div>

            {!isMinimized && (
                <div className="flex flex-col h-[calc(100%-50px)]">
                    <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-[#F7F8FA] dark:bg-slate-950/50">
                        {messages.length === 0 && (
                            <div className="text-center text-slate-500 dark:text-slate-400 mt-4 space-y-3">
                                <div className="w-11 h-11 bg-blue-50 dark:bg-blue-950/60 text-[#2563EB] rounded-xl flex items-center justify-center mx-auto">
                                    <Bot className="w-5 h-5" />
                                </div>
                                <div>
                                    <h4 className="font-semibold text-slate-900 dark:text-slate-100 text-sm">
                                        How can I help?
                                    </h4>
                                    <p className="text-xs text-slate-400 mt-1 max-w-xs mx-auto">
                                        Ask about your files, storage limits, or protected sharing.
                                    </p>
                                </div>

                                <div className="pt-2 space-y-1.5">
                                    {suggestions.map((prompt, idx) => (
                                        <button
                                            key={idx}
                                            onClick={() => sendMessageText(prompt)}
                                            className="w-full text-left text-xs bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 px-3 py-2 rounded-lg text-slate-600 dark:text-slate-300 hover:border-[#2563EB] transition-colors"
                                        >
                                            {prompt}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}

                        {messages.map((m) => (
                            <div
                                key={m.id}
                                className={cn('flex gap-2.5 max-w-[88%]', m.role === 'user' ? 'ml-auto flex-row-reverse' : '')}
                            >
                                <div
                                    className={cn(
                                        'w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-xs font-medium',
                                        m.role === 'user'
                                            ? 'bg-[#2563EB] text-white'
                                            : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                                    )}
                                >
                                    {m.role === 'user' ? <User className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5" />}
                                </div>
                                <div
                                    className={cn(
                                        'p-2.5 rounded-xl text-xs leading-relaxed whitespace-pre-wrap',
                                        m.role === 'user'
                                            ? 'bg-[#2563EB] text-white rounded-tr-xs'
                                            : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 rounded-tl-xs border border-slate-200/80 dark:border-slate-800'
                                    )}
                                >
                                    {m.content}
                                </div>
                            </div>
                        ))}

                        {isLoading && (
                            <div className="flex gap-2.5 max-w-[85%]">
                                <div className="w-7 h-7 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 rounded-full flex items-center justify-center shrink-0">
                                    <Bot className="w-3.5 h-3.5" />
                                </div>
                                <div className="bg-white dark:bg-slate-900 px-3 py-2.5 rounded-xl rounded-tl-xs border border-slate-200/80 dark:border-slate-800 flex items-center gap-1">
                                    <span className="w-1.5 h-1.5 bg-[#2563EB] rounded-full animate-bounce [animation-delay:-0.3s]" />
                                    <span className="w-1.5 h-1.5 bg-[#2563EB] rounded-full animate-bounce [animation-delay:-0.15s]" />
                                    <span className="w-1.5 h-1.5 bg-[#2563EB] rounded-full animate-bounce" />
                                </div>
                            </div>
                        )}
                        <div ref={messagesEndRef} />
                    </div>

                    <div className="p-3 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800">
                        <form onSubmit={handleSendMessage} className="flex gap-2 relative">
                            <Input
                                className="pr-10 bg-[#F7F8FA] dark:bg-slate-800 border-slate-200/80 dark:border-slate-700 text-xs rounded-lg h-9 focus-visible:ring-[#2563EB]"
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                placeholder="Ask Nimbus Assistant..."
                                ref={inputRef}
                            />
                            <Button
                                type="submit"
                                size="icon"
                                className="absolute right-1 top-1 h-7 w-7 hover:bg-[#2563EB] hover:text-white text-slate-400 bg-transparent shadow-none rounded-md transition-colors"
                                disabled={isLoading || !input.trim()}
                            >
                                {isLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                            </Button>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
