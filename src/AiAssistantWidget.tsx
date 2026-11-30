import { useState, useRef, useEffect } from 'react';
import { MessageSquare, X, Send, RotateCcw } from 'lucide-react';
import { CategoryId, ProductSeries } from '../data/catalog';

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  isError?: boolean;
}

interface AiAssistantWidgetProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  activeSeries?: ProductSeries;
  activeCategoryId?: CategoryId | 'all';
  queuedPrompt?: string | null;
  onClearQueuedPrompt?: () => void;
}

function FormattedMessageText({ text }: { text: string }) {
  const lines = text.split('\n');

  const renderInlineBold = (line: string) => {
    const parts = line.split(/(\*\*[^*]+\*\*)/g);
    return parts.map((part, idx) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return (
          <strong key={idx} className="font-semibold text-brown-900">
            {part.slice(2, -2)}
          </strong>
        );
      }
      return <span key={idx}>{part}</span>;
    });
  };

  return (
    <div className="space-y-1.5 text-sm leading-relaxed">
      {lines.map((rawLine, index) => {
        const line = rawLine.trim();
        if (!line) {
          return <div key={index} className="h-1" />;
        }
        if (line.startsWith('- ') || line.startsWith('* ') || line.startsWith('• ')) {
          const content = line.replace(/^[-*•]\s+/, '');
          return (
            <div key={index} className="flex items-start gap-2 pl-1">
              <span className="text-taupe select-none leading-relaxed">•</span>
              <span className="flex-1">{renderInlineBold(content)}</span>
            </div>
          );
        }
        if (/^\d+\.\s+/.test(line)) {
          const match = line.match(/^(\d+\.)\s+(.*)$/);
          if (match) {
            return (
              <div key={index} className="flex items-start gap-2 pl-1">
                <span className="font-mono text-xs text-taupe pt-0.5 tabular-nums shrink-0">
                  {match[1]}
                </span>
                <span className="flex-1">{renderInlineBold(match[2])}</span>
              </div>
            );
          }
        }
        return <p key={index}>{renderInlineBold(line)}</p>;
      })}
    </div>
  );
}

export function AiAssistantWidget({
  isOpen,
  onOpenChange,
  activeSeries,
  activeCategoryId,
  queuedPrompt,
  onClearQueuedPrompt,
}: AiAssistantWidgetProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const quickPrompts = activeSeries
    ? [
        `Apa kelebihan ${activeSeries.name}?`,
        `Jelaskan daftar SKU dan ukuran ${activeSeries.name}.`,
        `Kenapa customer harus memilih ${activeSeries.name}?`,
        activeSeries.id === 'abney-7'
          ? 'Apa perbedaan ABNEY 7 dan BRISE 2?'
          : activeSeries.id === 'brise-2'
            ? 'Apa perbedaan BRISE 2 dan ABNEY 7?'
            : `Berikan ringkasan produk ${activeSeries.name} untuk customer.`,
      ]
    : [
        'Apa saja varian di seri AKINLANE?',
        'Apa perbedaan ABNEY 7 dan BRISE 2?',
        'Sebutkan ukuran dan SKU seri BEACONFIELD.',
        'Series Motion Sofa apa saja yang tersedia?',
      ];

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      const timer = setTimeout(() => {
        inputRef.current?.focus();
      }, 150);
      return () => clearTimeout(timer);
    }
  }, [isOpen, messages.length]);

  const sendMessage = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || isLoading) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const nextMessages = [...messages.filter((m) => !m.isError), userMsg];
    setMessages([...messages, userMsg]);
    setInput('');
    setIsLoading(true);

    try {
      const response = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextMessages.map((m) => ({ role: m.role, text: m.text })),
          activeSeriesId: activeSeries?.id,
          activeCategoryId: activeCategoryId && activeCategoryId !== 'all' ? activeCategoryId : undefined,
        }),
      });

      const rawText = await response.text();
      let data: { reply?: string; error?: string } = {};
      try {
        data = rawText ? (JSON.parse(rawText) as { reply?: string; error?: string }) : {};
      } catch {
        data = {};
      }

      if (!response.ok || !data.reply) {
        throw new Error(
          data.error || 'Gagal menghubungi AI Product Assistant. Silakan coba kembali.'
        );
      }

      const modelMsg: ChatMessage = {
        id: `model-${Date.now()}`,
        role: 'model',
        text: data.reply,
      };
      setMessages((prev) => [...prev, modelMsg]);
    } catch (error: unknown) {
      const errorText =
        error instanceof Error
          ? error.message
          : 'Terjadi gangguan koneksi saat memproses pertanyaan.';
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'model',
          text: errorText,
          isError: true,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && queuedPrompt) {
      const prompt = queuedPrompt;
      onClearQueuedPrompt?.();
      sendMessage(prompt);
    }
  }, [isOpen, queuedPrompt]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  const handleReset = () => {
    setMessages([]);
    setInput('');
  };

  return (
    <>
      {/* Floating Small Chat Icon at Bottom Right */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => onOpenChange(true)}
          aria-label="Buka AI Product Assistant"
          title="AI Product Assistant"
          className="fixed bottom-5 right-5 z-40 w-13 h-13 rounded-full bg-brown-700 hover:bg-brown-900 text-white shadow-lg flex items-center justify-center transition-transform duration-150 hover:scale-105 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-brown-700 cursor-pointer"
        >
          <MessageSquare className="w-5 h-5" strokeWidth={1.85} />
        </button>
      )}

      {/* Assistant Overlay Panel (stays on current catalog page) */}
      {isOpen && (
        <div
          role="dialog"
          aria-label="AI Product Assistant"
          className="fixed inset-x-0 bottom-0 sm:inset-auto sm:bottom-5 sm:right-5 z-50 w-full sm:w-[400px] h-[82vh] sm:h-[560px] max-h-[640px] bg-canvas border-t sm:border border-sand sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="px-4 py-3.5 bg-beige/80 border-b border-sand flex items-center justify-between gap-3 shrink-0">
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-brown-900 truncate">
                AI Product Assistant
              </h2>
              <p className="text-xs text-taupe truncate">
                {activeSeries
                  ? `Konteks: ${activeSeries.name} · ${activeSeries.brand}`
                  : 'Berbasis Database Produk Resmi'}
              </p>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={handleReset}
                  aria-label="Mulai percakapan baru"
                  title="Percakapan Baru"
                  className="p-2 text-brown-600 hover:text-brown-900 hover:bg-sand/50 rounded-lg transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                aria-label="Tutup AI Product Assistant"
                className="p-2 text-brown-600 hover:text-brown-900 hover:bg-sand/50 rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 bg-paper">
            {messages.length === 0 ? (
              <div className="space-y-4">
                <div className="bg-canvas border border-sand rounded-xl p-4 text-sm text-brown-700 leading-relaxed">
                  Halo, saya <span className="font-semibold text-brown-900">AI Product Assistant</span>.
                  Tanyakan tentang kelebihan series, perbandingan antar produk, detail
                  material, atau ide selling points untuk membantu penjelasan ke customer.
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-medium text-taupe px-1">
                    Contoh pertanyaan cepat:
                  </p>
                  <div className="flex flex-col gap-2">
                    {quickPrompts.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => sendMessage(prompt)}
                        className="text-left text-xs sm:text-sm text-brown-800 bg-canvas hover:bg-beige border border-sand rounded-lg px-3.5 py-2.5 transition-colors cursor-pointer"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${
                    msg.role === 'user' ? 'justify-end' : 'justify-start'
                  }`}
                >
                  <div
                    className={`max-w-[88%] rounded-xl px-3.5 py-2.5 ${
                      msg.role === 'user'
                        ? 'bg-brown-700 text-white text-sm leading-relaxed'
                        : msg.isError
                          ? 'bg-red-50 border border-red-200 text-red-900 text-sm'
                          : 'bg-canvas border border-sand text-brown-900'
                    }`}
                  >
                    {msg.role === 'user' ? (
                      <p className="whitespace-pre-wrap">{msg.text}</p>
                    ) : (
                      <FormattedMessageText text={msg.text} />
                    )}
                  </div>
                </div>
              ))
            )}

            {isLoading && (
              <div className="flex justify-start">
                <div className="bg-canvas border border-sand rounded-xl px-3.5 py-2.5 text-xs text-taupe">
                  Memeriksa database produk resmi...
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Bar */}
          <form
            onSubmit={handleSubmit}
            className="p-3 bg-canvas border-t border-sand flex items-center gap-2 shrink-0"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                activeSeries
                  ? `Tanya tentang ${activeSeries.name}...`
                  : 'Tanya info atau bandingkan series...'
              }
              aria-label="Tulis pertanyaan untuk AI Product Assistant"
              disabled={isLoading}
              className="flex-1 h-11 px-3.5 bg-paper border border-sand rounded-lg text-sm text-brown-900 placeholder:text-taupe/80 focus:outline-none focus-visible:ring-2 focus-visible:ring-brown-700 disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={!input.trim() || isLoading}
              aria-label="Kirim pertanyaan"
              className="h-11 w-11 bg-brown-700 hover:bg-brown-900 disabled:bg-sand disabled:text-taupe text-white rounded-lg flex items-center justify-center transition-colors shrink-0 cursor-pointer disabled:cursor-not-allowed"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
