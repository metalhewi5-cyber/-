import {CheckCircle2, RotateCcw, Sparkles} from 'lucide-react';
import type {MistakeRecord, SessionRecord} from '../types';

interface ResultsScreenProps {
  session: SessionRecord;
  onRetry: () => void;
  onToMenu: () => void;
  onAskTutor: (mistake: MistakeRecord) => void;
}

export function ResultsScreen({session, onRetry, onToMenu, onAskTutor}: ResultsScreenProps) {
  const accuracyColor =
    session.accuracy >= 90
      ? 'text-emerald-400'
      : session.accuracy >= 70
        ? 'text-amber-400'
        : 'text-rose-400';

  return (
    <section className="mx-auto w-full max-w-3xl rounded-2xl border border-slate-800 bg-[#111827] p-5 sm:p-8 animate-pop-in">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-slate-50 sm:text-3xl">Тренировка завершена</h2>
        <p className="mt-1.5 text-sm text-slate-400">
          Уровень: {session.levelName} · Режим: {session.modeLabel}
        </p>
      </div>

      {/* Results Summary Grid */}
      <div className="mt-6 grid grid-cols-2 divide-y divide-slate-800/80 rounded-xl border border-slate-800 bg-[#162033]/50 sm:grid-cols-3 sm:divide-y-0">
        <div className="p-4 text-center sm:border-r sm:border-b sm:border-slate-800/80">
          <div className="text-xs text-slate-400">Решено</div>
          <div className="mt-1 font-mono text-2xl font-bold text-slate-50 tabular-nums">
            {session.answered}
          </div>
        </div>
        <div className="p-4 text-center sm:border-r sm:border-b sm:border-slate-800/80">
          <div className="text-xs text-slate-400">Точность</div>
          <div className={`mt-1 font-mono text-2xl font-bold tabular-nums ${accuracyColor}`}>
            {session.accuracy}%
          </div>
        </div>
        <div className="p-4 text-center sm:border-b sm:border-slate-800/80">
          <div className="text-xs text-slate-400">Лучшая серия</div>
          <div className="mt-1 font-mono text-2xl font-bold text-amber-400 tabular-nums">
            {session.bestStreak}
          </div>
        </div>
        <div className="p-4 text-center sm:border-r sm:border-slate-800/80">
          <div className="text-xs text-slate-400">Общее время</div>
          <div className="mt-1 font-mono text-2xl font-bold text-slate-50 tabular-nums">
            {session.totalTimeSec.toFixed(1)} с
          </div>
        </div>
        <div className="col-span-2 p-4 text-center">
          <div className="text-xs text-slate-400">Среднее на задачу</div>
          <div className="mt-1 font-mono text-2xl font-bold text-indigo-300 tabular-nums">
            {session.avgTimeSec.toFixed(2)} сек
          </div>
        </div>
      </div>

      {/* Mistakes breakdown or Perfect banner */}
      {session.mistakes.length > 0 ? (
        <div className="mt-6">
          <div className="mb-3 text-xs font-semibold text-rose-400">
            Ошибки ({session.mistakes.length})
          </div>
          <ul className="custom-scroll max-h-80 divide-y divide-slate-800/80 overflow-y-auto rounded-xl border border-slate-800 bg-[#0d1424]/70">
            {session.mistakes.map((m, idx) => (
              <li key={`${m.question}-${idx}`} className="p-3.5 sm:p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-sm tabular-nums">
                  <span className="font-bold text-white">{m.question}</span>
                  <span>
                    <span className="font-semibold text-rose-400 line-through">{m.userAnswer}</span>
                    <span className="mx-2 text-slate-500">→</span>
                    <span className="font-bold text-emerald-400">{m.correctAnswer}</span>
                  </span>
                </div>
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800/70">
                  <span className="font-mono text-xs leading-relaxed text-slate-300 tabular-nums">
                    {m.explanation}
                  </span>
                  <button
                    type="button"
                    onClick={() => onAskTutor(m)}
                    className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-lg border border-indigo-400/35 bg-indigo-500/15 px-3 text-xs font-semibold text-indigo-200 transition hover:bg-indigo-500/25 whitespace-nowrap"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Спросить ИИ</span>
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        session.answered > 0 && (
          <div className="mt-6 flex items-center justify-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm font-semibold text-emerald-300">
            <CheckCircle2 className="h-5 w-5 shrink-0" />
            <span>Безупречно! Ни одной ошибки за всю тренировку.</span>
          </div>
        )
      )}

      {/* Actions */}
      <div className="mt-7 flex flex-col gap-2.5 sm:flex-row">
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 text-sm font-semibold text-white transition hover:bg-indigo-500 active:scale-[0.99]"
        >
          <RotateCcw className="h-4 w-4" />
          <span>Ещё раз</span>
        </button>
        <button
          type="button"
          onClick={onToMenu}
          className="inline-flex min-h-[48px] flex-1 items-center justify-center rounded-xl border border-slate-700 bg-[#162033] px-5 text-sm font-semibold text-slate-100 transition hover:border-slate-500 hover:bg-slate-800"
        >
          В меню
        </button>
      </div>
    </section>
  );
}
