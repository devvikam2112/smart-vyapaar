'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Bot, Check, Copy, MessageSquareText, Send, Sparkles, X } from 'lucide-react';
import { useWorkspace } from '@/components/ui/WorkspaceContext';
import { Badge } from '@/components/ui/Badge';
import { UI_STRINGS } from '@/lib/i18n/labels';
import type { SupportedLanguage } from '@/lib/types/domain';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  aiPowered?: boolean;
}

const WELCOME_MSG: Record<SupportedLanguage, string> = {
  en: 'Namaste! I am **SmartVyapaar AI**. Ask me anything about your live inventory — expiring items, restock orders, product prices, category comparisons, or today’s sales strategy.',
  hi: 'नमस्ते! मैं **SmartVyapaar AI** हूँ। आप मुझसे अपने लाइव स्टॉक के बारे में कुछ भी पूछ सकते हैं — एक्सपायरी, कम स्टॉक, किसी प्रोडक्ट की कीमत, या बिक्री बढ़ाने का प्लान।',
  mr: 'नमस्कार! मी **SmartVyapaar AI** आहे. तुम्ही दुकानातील स्टॉकबद्दल काहीही विचारू शकता — एक्सपायरी, कमी माल, दर किंवा विक्री वाढवण्याचा प्लॅन.',
};

const QUICK_PROMPTS: Record<SupportedLanguage, string[]> = {
  en: [
    'Which items are expiring soon?',
    'Give me a plan to boost sales today',
    'What is running low and my reorder budget?',
  ],
  hi: [
    'कौन से प्रोडक्ट जल्दी एक्सपायर हो रहे हैं?',
    'बिक्री बढ़ाने के लिए आज का प्लान बताओ',
    'मेरी दुकान का कुल स्टॉक मूल्य कितना है?',
  ],
  mr: [
    'कोणती उत्पादने लवकर एक्सपायर होणार आहेत?',
    'आज विक्री वाढवण्यासाठी सर्वोत्तम प्लॅन सांगा',
    'एकूण स्टॉक मूल्य किती आहे?',
  ],
};

function renderInlineMarkdown(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*.*?\*\*|\*[^*]+\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-bold text-[#0B2545]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={idx} className="italic text-slate-700">
          {part.slice(1, -1)}
        </em>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function FormattedAssistantText({ content }: { content: string }) {
  const lines = content.split('\n');
  return (
    <div className="space-y-1.5">
      {lines.map((line, i) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={i} className="h-1" />;
        if (trimmed.startsWith('• ') || trimmed.startsWith('- ')) {
          return (
            <div key={i} className="flex items-start gap-2 pl-1">
              <span className="text-[#15803D] font-bold mt-0.5">•</span>
              <span className="flex-1">{renderInlineMarkdown(trimmed.slice(2))}</span>
            </div>
          );
        }
        return (
          <p key={i} className="leading-relaxed">
            {renderInlineMarkdown(trimmed)}
          </p>
        );
      })}
    </div>
  );
}

export function VyapaarAssistant() {
  const { language, profile } = useWorkspace();
  const strings = UI_STRINGS[language];
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);

  const listEndRef = useRef<HTMLDivElement | null>(null);
  const displayMessages: Message[] =
    messages.length > 0
      ? messages
      : [{ id: 'welcome', role: 'assistant', content: WELCOME_MSG[language] }];

  useEffect(() => {
    const reduceMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    listEndRef.current?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
  }, [messages, open]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  async function sendQuestion(text: string) {
    const trimmed = text.trim();
    if (!trimmed || sending) return;

    const userMsg: Message = {
      id: `u-${crypto.randomUUID().slice(0, 8)}`,
      role: 'user',
      content: trimmed,
    };

    const nextHistory = [...displayMessages, userMsg]
      .filter((m) => m.id !== 'welcome')
      .slice(-10)
      .map((m) => ({ role: m.role, content: m.content }));

    setMessages((prev) => [
      ...(prev.length > 0
        ? prev
        : [{ id: 'welcome', role: 'assistant' as const, content: WELCOME_MSG[language] }]),
      userMsg,
    ]);
    setInput('');
    setSending(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          language,
          history: nextHistory,
        }),
      });
      const data = (await res.json()) as {
        reply?: string;
        aiPowered?: boolean;
        error?: string;
      };

      const replyMsg: Message = {
        id: `a-${crypto.randomUUID().slice(0, 8)}`,
        role: 'assistant',
        content: data.reply || data.error || 'Could not answer right now. Please try again.',
        aiPowered: data.aiPowered,
      };
      setMessages((prev) => [...prev, replyMsg]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${crypto.randomUUID().slice(0, 8)}`,
          role: 'assistant',
          content: 'Network error contacting SmartVyapaar Assistant. Please retry.',
        },
      ]);
    } finally {
      setSending(false);
    }
  }

  function handleCopy(id: string, text: string) {
    void navigator.clipboard?.writeText(text).then(() => {
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    });
  }

  return (
    <div className="no-print">
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open SmartVyapaar AI Chat Assistant"
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2.5 rounded-full bg-gradient-to-r from-[#0B2545] to-[#15803D] hover:opacity-95 text-white px-5 py-3.5 shadow-xl border border-white/20 transition"
        >
          <span
            className="w-2.5 h-2.5 rounded-full bg-emerald-300 animate-pulse motion-reduce:animate-none"
            aria-hidden="true"
          />
          <MessageSquareText className="w-5 h-5 text-white" aria-hidden="true" />
          <span className="text-sm font-bold">{strings.askVyapaarAi}</span>
        </button>
      )}

      {open && (
        <aside
          role="dialog"
          aria-modal="false"
          aria-label="SmartVyapaar AI Store Assistant"
          className="fixed bottom-4 right-4 z-50 w-[calc(100vw-2rem)] sm:w-[440px] h-[600px] max-h-[84vh] bg-white rounded-2xl border border-slate-300 shadow-2xl flex flex-col overflow-hidden"
        >
          <div className="bg-gradient-to-r from-[#0B2545] to-[#0E3A2F] text-white px-4 py-3.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="p-2 rounded-xl bg-white/15 text-emerald-300">
                <Bot className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold truncate">{strings.aiAdvisorTitle}</p>
                <p className="text-xs text-emerald-200 truncate">
                  {profile?.businessName || strings.liveStoreContext}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close AI chat"
              className="p-1.5 rounded-lg hover:bg-white/10 text-slate-200"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div aria-live="polite" className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-[#F4F7FB]">
            {displayMessages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[90%] rounded-2xl px-4 py-3 text-sm ${
                    m.role === 'user'
                      ? 'bg-[#15803D] text-white rounded-br-sm font-medium'
                      : 'bg-white border border-slate-200 text-slate-800 rounded-bl-sm shadow-sm'
                  }`}
                >
                  {m.role === 'assistant' ? (
                    <FormattedAssistantText content={m.content} />
                  ) : (
                    <span>{m.content}</span>
                  )}
                </div>

                {m.role === 'assistant' && m.id !== 'welcome' && (
                  <div className="mt-1 px-1 flex items-center gap-2">
                    <Badge tone={m.aiPowered ? 'emerald' : 'navy'}>
                      <Sparkles className="w-3 h-3" aria-hidden="true" />
                      {m.aiPowered ? 'Gemini AI' : 'SmartVyapaar AI'}
                    </Badge>
                    <button
                      type="button"
                      onClick={() => handleCopy(m.id, m.content)}
                      className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-800"
                    >
                      {copiedId === m.id ? (
                        <Check className="w-3 h-3 text-[#15803D]" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                      {copiedId === m.id ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                )}
              </div>
            ))}
            {sending && (
              <div className="text-xs text-slate-500 italic px-2">Thinking with your store data...</div>
            )}
            <div ref={listEndRef} />
          </div>

          <div className="px-3 py-2 bg-white border-t border-slate-100 flex flex-wrap gap-1.5">
            {QUICK_PROMPTS[language].map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => void sendQuestion(q)}
                disabled={sending}
                className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-[#15803D] hover:bg-emerald-100 transition text-left"
              >
                {q}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendQuestion(input);
            }}
            className="p-3 bg-white border-t border-slate-200 flex items-center gap-2"
          >
            <label htmlFor="vyapaar-chat-input" className="sr-only">
              Ask SmartVyapaar AI a question
            </label>
            <input
              id="vyapaar-chat-input"
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                language === 'hi'
                  ? 'स्टॉक, एक्सपायरी या बिक्री प्लान पूछें...'
                  : language === 'mr'
                    ? 'स्टॉक, एक्सपायरी किंवा प्लॅन विचारा...'
                    : 'Ask anything about your store, stock, promos...'
              }
              className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              aria-label="Send message"
              className="rounded-xl bg-[#0B2545] p-2.5 text-white hover:bg-[#06172E] disabled:opacity-50 transition"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </aside>
      )}
    </div>
  );
}
