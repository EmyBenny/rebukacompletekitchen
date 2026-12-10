import React, { useState, useRef, useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { MessageCircle, Send, X, Bot, PhoneCall, ExternalLink } from 'lucide-react';
import { STORE_PHONE_DISPLAY, WHATSAPP_NUMBER } from '../data/catalog';

interface ChatMsg {
  id: string;
  role: 'user' | 'model';
  text: string;
}

const QUICK_PROMPTS = [
  'Which cylinder size fits a family of 4?',
  'High vs low pressure regulator?',
  'Show today’s kitchen deals',
];

export const SupportWidget: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<'ai' | 'whatsapp'>('ai');
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      id: 'welcome',
      role: 'model',
      text: 'Welcome to R. Ebuka Complete Kitchen! Ask me about gas cylinder sizes (3kg–50kg), domestic or industrial burners, cookware bundles, or today’s daily deals.',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [waDraft, setWaDraft] = useState(
    'Hello R. Ebuka Complete Kitchen, I would like assistance with choosing a gas cylinder and burner.'
  );
  const [waSentPreview, setWaSentPreview] = useState<string | null>(null);

  const listEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, open]);

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMsg = { id: `u-${Date.now()}`, role: 'user', text: trimmed };
    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput('');
    setLoading(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: nextMessages
            .filter((m) => m.id !== 'welcome')
            .slice(-8)
            .map((m) => ({ role: m.role, text: m.text })),
        }),
      });
      const data = (await response.json()) as { reply?: string; error?: string };
      if (!response.ok || !data.reply) {
        throw new Error(data.error || 'Support assistant is temporarily unavailable.');
      }
      setMessages((prev) => [
        ...prev,
        { id: `m-${Date.now()}`, role: 'model', text: data.reply! },
      ]);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to reach assistant.';
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'model',
          text: `${msg} You can also switch to the WhatsApp Live Chat tab for immediate human support.`,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(waDraft)}`;

  return (
    <div className="fixed bottom-20 md:bottom-6 right-4 sm:right-6 z-40 no-print">
      <AnimatePresence mode="wait">
      {open ? (
        <motion.div
          key="support-panel"
          initial={{ opacity: 0, y: 18, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 14, scale: 0.94 }}
          transition={{ type: 'spring', stiffness: 360, damping: 28 }}
          className="w-[330px] sm:w-[370px] rounded-[24px] bg-white shadow-2xl border border-[#DFD5C7] overflow-hidden flex flex-col max-h-[500px]"
        >
          {/* Header */}
          <div className="bg-[#1F1915] text-white px-4 py-3.5 flex items-center justify-between">
            <div>
              <p className="font-display text-sm font-bold">R. Ebuka Support Desk</p>
              <p className="text-[11px] text-[#E5DAC9]">
                AI Kitchen Specialist · WhatsApp {STORE_PHONE_DISPLAY}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close support chat"
              className="h-8 w-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Mode Tabs */}
          <div className="grid grid-cols-2 bg-[#FAF6F0] p-1 border-b border-[#EAE1D3]">
            <button
              type="button"
              onClick={() => setTab('ai')}
              className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition-colors ${
                tab === 'ai'
                  ? 'bg-white text-[#1F1915] shadow-xs'
                  : 'text-[#63584E] hover:text-[#1F1915]'
              }`}
            >
              <Bot className="h-3.5 w-3.5 text-[#EA580C]" />
              Kitchen Chatbot
            </button>
            <button
              type="button"
              onClick={() => setTab('whatsapp')}
              className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition-colors ${
                tab === 'whatsapp'
                  ? 'bg-white text-[#1F1915] shadow-xs'
                  : 'text-[#63584E] hover:text-[#1F1915]'
              }`}
            >
              <PhoneCall className="h-3.5 w-3.5 text-[#15803D]" />
              WhatsApp Live
            </button>
          </div>

          {tab === 'ai' ? (
            <>
              <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#FAF6F0]/60 min-h-[240px]">
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                        m.role === 'user'
                          ? 'bg-[#EA580C] text-white rounded-br-xs'
                          : 'bg-white text-[#1F1915] border border-[#EAE1D3] rounded-bl-xs'
                      }`}
                    >
                      {m.text}
                    </div>
                  </div>
                ))}
                {loading && (
                  <div className="flex justify-start">
                    <div className="rounded-2xl bg-white border border-[#EAE1D3] px-3.5 py-2 text-xs text-[#63584E]">
                      Checking kitchen catalog...
                    </div>
                  </div>
                )}
                <div ref={listEndRef} />
              </div>

              {/* Quick Suggestions */}
              <div className="px-3 py-2 bg-white border-t border-[#F3ECE1] flex gap-1.5 overflow-x-auto no-scrollbar">
                {QUICK_PROMPTS.map((qp) => (
                  <button
                    key={qp}
                    type="button"
                    onClick={() => sendMessage(qp)}
                    className="shrink-0 rounded-full bg-[#FAF6F0] hover:bg-[#F3ECE1] border border-[#EAE1D3] px-2.5 py-1 text-[11px] font-medium text-[#1F1915] whitespace-nowrap"
                  >
                    {qp}
                  </button>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendMessage(input);
                }}
                className="p-3 bg-white border-t border-[#EAE1D3] flex items-center gap-2"
              >
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask about cylinders, burners, delivery..."
                  className="flex-1 rounded-full bg-[#FAF6F0] border border-[#DFD5C7] px-3.5 py-2 text-xs text-[#1F1915] focus:outline-none focus:border-[#EA580C]"
                />
                <button
                  type="submit"
                  disabled={loading || !input.trim()}
                  aria-label="Send message"
                  className="h-9 w-9 rounded-full bg-[#EA580C] hover:bg-[#C2410C] disabled:opacity-50 text-white flex items-center justify-center shrink-0 transition-colors"
                >
                  <Send className="h-3.5 w-3.5" />
                </button>
              </form>
            </>
          ) : (
            <div className="p-4 space-y-4 bg-[#FAF6F0]/60">
              <div className="rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] p-3.5">
                <p className="text-xs font-bold text-[#065F46]">
                  R. Ebuka WhatsApp Order & Gas Safety Desk · {STORE_PHONE_DISPLAY}
                </p>
                <p className="mt-1 text-[11px] text-[#047857]">
                  Chat or call <span className="font-mono font-bold">{STORE_PHONE_DISPLAY}</span> directly to speak with a live kitchen sales engineer for bulk catering quotes, cylinder swaps, or express dispatch updates.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#63584E] mb-1.5">
                  Your WhatsApp Message
                </label>
                <textarea
                  rows={3}
                  value={waDraft}
                  onChange={(e) => setWaDraft(e.target.value)}
                  className="w-full rounded-xl border border-[#DFD5C7] bg-white p-3 text-xs text-[#1F1915] focus:outline-none focus:border-[#15803D]"
                />
              </div>

              {waSentPreview && (
                <div className="rounded-xl bg-white border border-[#A7F3D0] p-3 text-xs text-[#065F46]">
                  Message queued for WhatsApp desk ({STORE_PHONE_DISPLAY}): “{waSentPreview}”
                </div>
              )}

              <div className="flex flex-col gap-2">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setWaSentPreview(waDraft)}
                  className="w-full flex items-center justify-center gap-2 rounded-full bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold py-3 px-4 transition-colors"
                >
                  <MessageCircle className="h-4 w-4" />
                  Chat on WhatsApp ({STORE_PHONE_DISPLAY})
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
                <a
                  href={`tel:${STORE_PHONE_DISPLAY}`}
                  className="w-full flex items-center justify-center gap-2 rounded-full bg-white border border-[#A7F3D0] hover:bg-[#ECFDF5] text-[#065F46] text-xs font-semibold py-2.5 px-4 transition-colors"
                >
                  <PhoneCall className="h-3.5 w-3.5" />
                  Call Store Desk: {STORE_PHONE_DISPLAY}
                </a>
              </div>
            </div>
          )}
        </motion.div>
      ) : (
        <motion.div
          key="support-buttons"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.9 }}
          transition={{ duration: 0.18 }}
          className="flex items-center gap-2"
        >
          <motion.button
            type="button"
            whileHover={{ scale: 1.07 }}
            whileTap={{ scale: 0.93 }}
            onClick={() => {
              setTab('whatsapp');
              setOpen(true);
            }}
            aria-label="Open WhatsApp Live Chat"
            className="flex h-12 w-12 items-center justify-center rounded-full bg-[#15803D] hover:bg-[#166534] text-white shadow-lg"
          >
            <PhoneCall className="h-5 w-5" />
          </motion.button>
          <motion.button
            type="button"
            whileHover={{ scale: 1.04, y: -1 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => {
              setTab('ai');
              setOpen(true);
            }}
            className="flex items-center gap-2 rounded-full bg-[#1F1915] hover:bg-[#342B24] text-white text-xs font-semibold px-4 py-3 shadow-lg whitespace-nowrap"
          >
            <MessageCircle className="h-4 w-4 text-[#F97316]" />
            <span className="hidden sm:inline">Kitchen Chat & Support</span>
            <span className="sm:hidden">Support</span>
          </motion.button>
        </motion.div>
      )}
      </AnimatePresence>
    </div>
  );
};
