import {Send, Sparkles, Trash2, WifiOff, X} from 'lucide-react';
import {FormEvent, useEffect, useRef, useState} from 'react';
import {useOnlineStatus} from '../hooks/useOnlineStatus';
import type {MistakeRecord, TutorMessage} from '../types';

interface TutorDrawerProps {
  open: boolean;
  context: MistakeRecord | null;
  onClose: () => void;
  onClearContext: () => void;
}

const INITIAL_MESSAGE: TutorMessage = {
  id: 'welcome',
  role: 'model',
  text: 'Привет! Спрашивай про объяснения ошибок, быстрые приёмы счёта в уме или проси похожие примеры.',
};

const QUICK_PROMPTS = [
  'Объясни ещё проще',
  'Покажи другой способ',
  'Дай похожий пример',
];

export function TutorDrawer({open, context, onClose, onClearContext}: TutorDrawerProps) {
  const isOnline = useOnlineStatus();
  const [messages, setMessages] = useState<TutorMessage[]>([INITIAL_MESSAGE]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (open) {
      const t = window.setTimeout(() => {
        inputRef.current?.focus();
      }, 150);
      return () => window.clearTimeout(t);
    }
    return undefined;
  }, [open]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  if (!open) return null;

  const sendMessage = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || loading) return;

    const userMsg: TutorMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text,
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput('');

    if (!isOnline) {
      const fallbackNote = context
        ? `Сейчас нет подключения к интернету, поэтому ИИ-репетитор недоступен. Но готовый оффлайн-разбор этого примера всегда под рукой:\n\n${context.question} = ${context.correctAnswer}\n${context.explanation}`
        : 'Сейчас нет подключения к интернету. Тренажёр, история и раздел «Памятка» работают оффлайн, а ИИ-репетитор станет доступен, как только вернётся сеть.';
      setMessages((prev) => [
        ...prev,
        {
          id: `off-${Date.now()}`,
          role: 'model',
          text: fallbackNote,
          isError: true,
        },
      ]);
      return;
    }

    setLoading(true);
    const controller = new AbortController();
    abortRef.current = controller;
    const timeoutId = window.setTimeout(() => controller.abort(), 20000);

    try {
      const apiMessages = nextMessages
        .filter((m) => m.id !== 'welcome' && !m.isError)
        .map((m) => ({role: m.role, text: m.text}));

      const response = await fetch('/api/tutor', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          messages: apiMessages,
          context: context
            ? {
                question: context.question,
                userAnswer: context.userAnswer,
                correctAnswer: context.correctAnswer,
                explanation: context.explanation,
              }
            : null,
        }),
        signal: controller.signal,
      });

      const data = (await response.json().catch(() => ({}))) as {
        reply?: string;
        error?: string;
      };

      if (!response.ok || !data.reply) {
        if (response.status === 404 || response.status === 405) {
          throw new Error(
            context
              ? `ИИ-репетитор работает только на серверной версии. Вот локальный разбор этого примера:\n\n${context.question} = ${context.correctAnswer}\n${context.explanation}`
              : 'ИИ-репетитор работает только на серверной версии. На статическом хостинге (GitHub Pages) доступны тренажёр, история, оффлайн-кеш и раздел «Памятка».',
          );
        }
        throw new Error(
          data.error || 'ИИ-репетитор сейчас недоступен. Попробуйте чуть позже.',
        );
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `m-${Date.now()}`,
          role: 'model',
          text: data.reply as string,
        },
      ]);
    } catch (err) {
      const errorText =
        err instanceof DOMException && err.name === 'AbortError'
          ? 'Время ожидания ответа истекло. Тренажёр продолжает работать в обычном режиме.'
          : err instanceof Error
            ? err.message
            : 'Не удалось связаться с ИИ-репетитором. Попробуйте позже.';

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
      window.clearTimeout(timeoutId);
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const handleClear = () => {
    abortRef.current?.abort();
    setLoading(false);
    setMessages([
      {
        id: `cleared-${Date.now()}`,
        role: 'model',
        text: 'Чат очищен! Задай новый вопрос.',
      },
    ]);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="ИИ-репетитор">
      <div
        className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs animate-fade-in"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-slate-800 bg-[#111827] shadow-2xl animate-drawer-in">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-800 bg-[#0d1424] px-4 py-3.5 pt-safe">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-indigo-500/35 bg-indigo-500/15 text-indigo-300">
              <Sparkles className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="truncate text-sm font-bold text-slate-100">ИИ-репетитор</div>
              <div className="truncate text-xs text-slate-400">
                Разбор ошибок и приёмы устного счёта
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-800 hover:text-slate-100"
              title="Очистить чат"
              aria-label="Очистить чат"
            >
              <Trash2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-800 hover:text-slate-100"
              title="Закрыть"
              aria-label="Закрыть"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Offline notice */}
        {!isOnline && (
          <div className="flex items-center gap-2 border-b border-amber-500/30 bg-amber-500/10 px-4 py-2 text-xs text-amber-200">
            <WifiOff className="h-3.5 w-3.5 shrink-0 text-amber-400" />
            <span>Нет сети — доступен оффлайн-разбор примеров</span>
          </div>
        )}

        {/* Current mistake context */}
        {context && (
          <div className="border-b border-indigo-500/25 bg-indigo-500/10 px-4 py-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-indigo-200">Текущая ошибка</span>
              <button
                type="button"
                onClick={onClearContext}
                className="font-medium text-indigo-300 transition hover:text-white hover:underline"
              >
                Убрать
              </button>
            </div>
            <div className="mt-1 font-mono text-sm text-slate-100 tabular-nums">
              {context.question} = <span className="text-emerald-400">{context.correctAnswer}</span>{' '}
              <span className="text-slate-400">(ваш ответ: {context.userAnswer})</span>
            </div>
          </div>
        )}

        {/* Messages */}
        <div ref={scrollRef} className="custom-scroll flex-1 space-y-3 overflow-y-auto px-4 py-4">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap break-words ${
                msg.role === 'user'
                  ? 'ml-auto rounded-tr-sm bg-indigo-600 text-white'
                  : msg.isError
                    ? 'mr-auto rounded-tl-sm border border-rose-500/35 bg-rose-500/10 text-rose-200'
                    : 'mr-auto rounded-tl-sm border border-slate-800 bg-[#162033] text-slate-100'
              }`}
            >
              {msg.text}
            </div>
          ))}
          {loading && (
            <div className="mr-auto max-w-[75%] rounded-2xl rounded-tl-sm border border-slate-800 bg-[#162033] px-3.5 py-2.5 text-sm text-slate-400">
              Думаю над объяснением…
            </div>
          )}
        </div>

        {/* Quick prompts */}
        <div className="flex flex-wrap gap-1.5 border-t border-slate-800 bg-[#0d1424] px-4 py-2.5">
          {QUICK_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              disabled={loading}
              onClick={() => void sendMessage(prompt)}
              className="min-h-[34px] rounded-lg border border-slate-700/80 bg-[#111827] px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:border-indigo-400/60 hover:text-white disabled:opacity-50"
            >
              {prompt}
            </button>
          ))}
        </div>

        {/* Input form */}
        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-2 border-t border-slate-800 bg-[#0b1120] px-4 py-3 pb-safe"
          noValidate
        >
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Задай вопрос…"
            autoComplete="off"
            className="min-h-[44px] min-w-0 flex-1 rounded-xl border border-slate-700 bg-[#111827] px-3.5 text-sm text-slate-100 placeholder-slate-500 transition focus:border-indigo-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading || input.trim().length === 0}
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-45"
            aria-label="Отправить сообщение"
          >
            <Send className="h-4 w-4" />
            <span className="hidden sm:inline">Отпр.</span>
          </button>
        </form>
      </aside>
    </div>
  );
}
