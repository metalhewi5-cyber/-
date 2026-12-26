import {ArrowRight, CheckCircle2, Delete, Keyboard, Pause, Sparkles, X, XCircle} from 'lucide-react';
import {FormEvent, RefObject} from 'react';
import type {MistakeRecord, ModeConfig, Problem} from '../types';

interface QuizScreenProps {
  mode: ModeConfig;
  problem: Problem;
  answered: number;
  correct: number;
  streak: number;
  progressText: string;
  progressPercent: number;
  isBlitzLow: boolean;
  questionSec: number;
  answerValue: string;
  acceptingInput: boolean;
  waitingForNext: boolean;
  lastFeedback: 'none' | 'correct' | 'wrong';
  lastMistake: MistakeRecord | null;
  explainOnError: boolean;
  blitzPausedOnExplain: boolean;
  showNumpad: boolean;
  inputRef: RefObject<HTMLInputElement | null>;
  nextBtnRef: RefObject<HTMLButtonElement | null>;
  onChangeAnswer: (val: string) => void;
  onSubmit: (e?: FormEvent) => void;
  onNext: () => void;
  onExit: () => void;
  onAskTutor: (mistake: MistakeRecord) => void;
  onToggleNumpad: () => void;
}

const NUMPAD_KEYS = ['7', '8', '9', '4', '5', '6', '1', '2', '3', '-', '0', '.'];

export function QuizScreen({
  mode,
  problem,
  correct,
  streak,
  progressText,
  progressPercent,
  isBlitzLow,
  questionSec,
  answerValue,
  acceptingInput,
  waitingForNext,
  lastFeedback,
  lastMistake,
  explainOnError,
  blitzPausedOnExplain,
  showNumpad,
  inputRef,
  nextBtnRef,
  onChangeAnswer,
  onSubmit,
  onNext,
  onExit,
  onAskTutor,
  onToggleNumpad,
}: QuizScreenProps) {
  const handleNumpadPress = (key: string) => {
    if (!acceptingInput) return;
    if (key === '-') {
      onChangeAnswer(answerValue.startsWith('-') ? answerValue.slice(1) : `-${answerValue}`);
      return;
    }
    if (key === '.' && answerValue.includes('.')) return;
    onChangeAnswer(`${answerValue}${key}`);
  };

  const handleBackspace = () => {
    if (!acceptingInput) return;
    onChangeAnswer(answerValue.slice(0, -1));
  };

  const cardBorderClass =
    lastFeedback === 'correct'
      ? 'border-emerald-500/80 shadow-[0_0_0_2px_rgba(16,185,129,0.16)]'
      : lastFeedback === 'wrong'
        ? 'border-rose-500/80 shadow-[0_0_0_2px_rgba(244,63,94,0.16)]'
        : 'border-slate-800';

  return (
    <section className="mx-auto w-full max-w-3xl">
      {/* Live Stats Strip */}
      <div className="mb-3 grid grid-cols-4 divide-x divide-slate-800 rounded-2xl border border-slate-800 bg-[#111827] py-3">
        <div className="px-2 text-center">
          <div className="text-[11px] font-medium text-slate-400">
            {mode.type === 'blitz' ? 'Осталось' : 'Прогресс'}
          </div>
          <div
            className={`mt-0.5 font-mono text-lg font-bold tabular-nums sm:text-xl ${
              isBlitzLow ? 'text-rose-400' : 'text-slate-100'
            }`}
          >
            {progressText}
          </div>
        </div>
        <div className="px-2 text-center">
          <div className="text-[11px] font-medium text-slate-400">Счёт</div>
          <div className="mt-0.5 font-mono text-lg font-bold text-emerald-400 tabular-nums sm:text-xl">
            {correct}
          </div>
        </div>
        <div className="px-2 text-center">
          <div className="text-[11px] font-medium text-slate-400">Серия</div>
          <div className="mt-0.5 font-mono text-lg font-bold text-amber-400 tabular-nums sm:text-xl">
            {streak}
          </div>
        </div>
        <div className="px-2 text-center">
          <div className="text-[11px] font-medium text-slate-400">Таймер</div>
          <div className="mt-0.5 font-mono text-lg font-bold text-slate-100 tabular-nums sm:text-xl">
            {questionSec.toFixed(1)} с
          </div>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="mb-5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800/90">
        <div
          className={`h-full transition-all duration-200 ${
            isBlitzLow ? 'bg-rose-500' : 'bg-indigo-500'
          }`}
          style={{width: `${Math.max(0, Math.min(100, progressPercent))}%`}}
        />
      </div>

      {/* Main Quiz Stage */}
      <div className={`rounded-2xl border bg-[#111827] p-5 transition-colors sm:p-8 ${cardBorderClass}`}>
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs font-semibold text-slate-400">{problem.opLabel}</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleNumpad}
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition whitespace-nowrap ${
                showNumpad
                  ? 'border-indigo-500/50 bg-indigo-500/15 text-indigo-200'
                  : 'border-slate-800 text-slate-400 hover:border-slate-600 hover:text-slate-100'
              }`}
              title="Показать или скрыть цифровую клавиатуру"
            >
              <Keyboard className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Клавиатура</span>
            </button>
            <button
              type="button"
              onClick={onExit}
              className="inline-flex min-h-[38px] items-center gap-1 rounded-lg px-2.5 text-xs font-semibold text-slate-400 transition hover:bg-rose-500/10 hover:text-rose-300 whitespace-nowrap"
            >
              <span>В меню</span>
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Problem Display */}
        <div className="my-7 text-center sm:my-10">
          <div className="select-none font-mono text-4xl font-bold tracking-tight text-white tabular-nums sm:text-6xl">
            {problem.text}
          </div>
          <div className="mt-3 flex min-h-[26px] items-center justify-center gap-1.5 text-sm font-semibold">
            {lastFeedback === 'correct' && (
              <span className="inline-flex items-center gap-1.5 text-emerald-400">
                <CheckCircle2 className="h-4 w-4" />
                Верно!
              </span>
            )}
            {lastFeedback === 'wrong' && lastMistake && (
              <span className="inline-flex items-center gap-1.5 text-rose-400">
                <XCircle className="h-4 w-4" />
                {explainOnError
                  ? 'Ошибка — разбор ниже'
                  : `Верный ответ: ${lastMistake.correctAnswer}`}
              </span>
            )}
          </div>
        </div>

        {/* Answer Form */}
        <form onSubmit={onSubmit} className="mx-auto flex max-w-md flex-col gap-2.5 sm:flex-row" noValidate>
          <input
            ref={inputRef}
            type="text"
            inputMode={showNumpad ? 'none' : 'decimal'}
            autoComplete="off"
            spellCheck={false}
            placeholder="Ответ…"
            value={answerValue}
            disabled={!acceptingInput}
            onChange={(e) => onChangeAnswer(e.target.value)}
            className="min-h-[54px] min-w-0 flex-1 rounded-xl border-2 border-slate-700 bg-[#0b1120] px-4 text-center font-mono text-2xl font-bold text-white placeholder-slate-600 tabular-nums transition focus:border-indigo-500 focus:outline-none disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={!acceptingInput}
            className="inline-flex min-h-[54px] shrink-0 items-center justify-center rounded-xl bg-indigo-600 px-6 text-base font-semibold text-white transition hover:bg-indigo-500 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45"
          >
            Ответить
          </button>
        </form>

        {/* Optional Touch Numpad */}
        {showNumpad && !waitingForNext && (
          <div className="mx-auto mt-4 grid max-w-sm grid-cols-3 gap-2 animate-fade-in">
            {NUMPAD_KEYS.map((key) => (
              <button
                key={key}
                type="button"
                disabled={!acceptingInput}
                onClick={() => handleNumpadPress(key)}
                className="min-h-[50px] rounded-xl border border-slate-800 bg-[#162033] font-mono text-xl font-semibold text-slate-100 transition hover:border-slate-600 hover:bg-slate-800 active:scale-95 disabled:opacity-45"
              >
                {key}
              </button>
            ))}
            <button
              type="button"
              disabled={!acceptingInput}
              onClick={handleBackspace}
              className="col-span-2 inline-flex min-h-[50px] items-center justify-center gap-2 rounded-xl border border-slate-800 bg-[#162033] text-sm font-medium text-slate-300 transition hover:border-slate-600 hover:text-white active:scale-95 disabled:opacity-45"
            >
              <Delete className="h-4 w-4" />
              <span>Стереть</span>
            </button>
            <button
              type="button"
              disabled={!acceptingInput}
              onClick={() => onSubmit()}
              className="inline-flex min-h-[50px] items-center justify-center rounded-xl bg-indigo-600/90 font-semibold text-white transition hover:bg-indigo-500 active:scale-95 disabled:opacity-45"
            >
              OK
            </button>
          </div>
        )}

        {/* Error Explanation Card */}
        {waitingForNext && lastMistake && (
          <div className="mt-6 rounded-xl border border-rose-500/40 bg-[#162033] p-4 sm:p-5 animate-pop-in">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3 font-mono text-sm tabular-nums">
              <span className="text-slate-300">
                Ваш ответ:{' '}
                <span className="font-bold text-rose-400 line-through">{lastMistake.userAnswer}</span>
              </span>
              <span className="text-slate-300">
                Верно:{' '}
                <span className="text-base font-bold text-emerald-400">
                  {lastMistake.correctAnswer}
                </span>
              </span>
            </div>

            <div className="mt-3 text-xs font-semibold text-amber-400">Как решить в уме</div>
            <p className="mt-1.5 font-mono text-sm leading-relaxed text-slate-100 tabular-nums">
              {lastMistake.explanation}
            </p>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              {blitzPausedOnExplain ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-300">
                  <Pause className="h-3.5 w-3.5" />
                  Таймер на паузе
                </span>
              ) : (
                <span />
              )}
              <div className="flex w-full flex-wrap items-center justify-end gap-2 sm:w-auto">
                <button
                  type="button"
                  onClick={() => onAskTutor(lastMistake)}
                  className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-indigo-400/35 bg-indigo-500/15 px-3.5 text-xs font-semibold text-indigo-200 transition hover:bg-indigo-500/25 sm:flex-initial whitespace-nowrap"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Спросить ИИ-репетитора</span>
                </button>
                <button
                  ref={nextBtnRef}
                  type="button"
                  onClick={onNext}
                  className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white transition hover:bg-indigo-500 sm:flex-initial whitespace-nowrap"
                >
                  <span>Далее</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {!waitingForNext && (
          <p className="mt-5 text-center text-xs text-slate-500">
            Нажмите{' '}
            <kbd className="rounded border border-slate-700 bg-slate-800/80 px-1.5 py-0.5 font-mono text-[11px] text-slate-300">
              Enter
            </kbd>{' '}
            для быстрой отправки
          </p>
        )}
      </div>
    </section>
  );
}
