import {ChevronDown, ChevronUp, HardDriveDownload, RefreshCw, Sparkles, Trash2} from 'lucide-react';
import {useState} from 'react';
import {useCacheStatus} from '../hooks/useCacheStatus';
import {useOnlineStatus} from '../hooks/useOnlineStatus';
import type {AggregateStats} from '../lib/storage';
import type {MistakeRecord, SessionRecord} from '../types';
import {PWAInstallButton} from './PWAInstallButton';

interface HistoryViewProps {
  history: SessionRecord[];
  stats: AggregateStats;
  onClearHistory: () => void;
  onAskTutor: (mistake: MistakeRecord) => void;
}

function formatDateTime(ts: number): string {
  try {
    return new Intl.DateTimeFormat('ru-RU', {
      day: 'numeric',
      month: 'long',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ts));
  } catch {
    return '';
  }
}

export function HistoryView({history, stats, onClearHistory, onAskTutor}: HistoryViewProps) {
  const isOnline = useOnlineStatus();
  const {info: cacheInfo, checkForUpdate, resetCacheAndReload} = useCacheStatus();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
      {/* Main History List */}
      <section className="rounded-2xl border border-slate-800 bg-[#111827] p-5 sm:p-7 lg:col-span-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-50">История тренировок</h1>
            <p className="mt-1 text-sm text-slate-400">
              Все результаты хранятся локально в памяти браузера и доступны без сети.
            </p>
          </div>
          {history.length > 0 && !confirmClear && (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-700 px-3 text-xs font-semibold text-slate-300 transition hover:border-rose-500/50 hover:text-rose-300 whitespace-nowrap"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Очистить</span>
            </button>
          )}
          {confirmClear && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onClearHistory();
                  setConfirmClear(false);
                }}
                className="min-h-[38px] rounded-lg bg-rose-600 px-3 text-xs font-semibold text-white transition hover:bg-rose-500 whitespace-nowrap"
              >
                Удалить всё
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="min-h-[38px] rounded-lg border border-slate-700 px-3 text-xs font-semibold text-slate-300 hover:bg-slate-800 whitespace-nowrap"
              >
                Отмена
              </button>
            </div>
          )}
        </div>

        {/* Summary Metrics */}
        <div className="mt-6 grid grid-cols-2 gap-4 border-y border-slate-800/80 py-4 sm:grid-cols-4">
          <div>
            <div className="text-xs text-slate-400">Тренировок</div>
            <div className="mt-0.5 font-mono text-xl font-bold text-slate-50 tabular-nums">
              {stats.totalSessions}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Решено задач</div>
            <div className="mt-0.5 font-mono text-xl font-bold text-slate-50 tabular-nums">
              {stats.totalSolved}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Точность</div>
            <div className="mt-0.5 font-mono text-xl font-bold text-emerald-400 tabular-nums">
              {stats.totalSolved > 0 ? `${stats.overallAccuracy}%` : '—'}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Среднее время</div>
            <div className="mt-0.5 font-mono text-xl font-bold text-indigo-300 tabular-nums">
              {stats.totalSolved > 0 ? `${stats.avgTimeSec.toFixed(1)} с` : '—'}
            </div>
          </div>
        </div>

        {/* Sessions List */}
        {history.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-sm font-medium text-slate-300">История пока пуста</p>
            <p className="mt-1 text-xs text-slate-500">
              Завершите любую тренировку, чтобы увидеть здесь статистику и разбор ошибок.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-800/80">
            {history.map((session) => {
              const isExpanded = expandedId === session.id;
              const accClass =
                session.accuracy >= 90
                  ? 'text-emerald-400'
                  : session.accuracy >= 70
                    ? 'text-amber-400'
                    : 'text-rose-400';
              return (
                <li key={session.id} className="py-3.5">
                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : session.id)}
                    className="flex w-full items-center justify-between gap-4 text-left transition hover:opacity-90"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-100">
                        {session.levelName} · {session.modeLabel}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-400">
                        {formatDateTime(session.timestamp)} · {session.totalTimeSec.toFixed(1)} с ·
                        серия {session.bestStreak}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-4">
                      <div className="text-right font-mono tabular-nums">
                        <div className={`text-sm font-bold ${accClass}`}>{session.accuracy}%</div>
                        <div className="text-xs text-slate-400">
                          {session.correct}/{session.answered}
                        </div>
                      </div>
                      {session.mistakes.length > 0 && (
                        <span className="text-slate-500">
                          {isExpanded ? (
                            <ChevronUp className="h-4 w-4" />
                          ) : (
                            <ChevronDown className="h-4 w-4" />
                          )}
                        </span>
                      )}
                    </div>
                  </button>

                  {isExpanded && session.mistakes.length > 0 && (
                    <ul className="mt-3 space-y-2 rounded-xl border border-slate-800 bg-[#0d1424]/80 p-3">
                      {session.mistakes.map((m, idx) => (
                        <li
                          key={`${session.id}-${idx}`}
                          className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/70 pb-2 last:border-b-0 last:pb-0"
                        >
                          <div className="font-mono text-xs tabular-nums">
                            <span className="font-bold text-slate-100">{m.question}</span>
                            <span className="mx-2 text-slate-500">:</span>
                            <span className="text-rose-400 line-through">{m.userAnswer}</span>
                            <span className="mx-1.5 text-slate-500">→</span>
                            <span className="font-bold text-emerald-400">{m.correctAnswer}</span>
                            <div className="mt-1 text-slate-400">{m.explanation}</div>
                          </div>
                          <button
                            type="button"
                            onClick={() => onAskTutor(m)}
                            className="inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-lg border border-indigo-400/30 bg-indigo-500/10 px-2.5 text-xs font-medium text-indigo-200 transition hover:bg-indigo-500/20 whitespace-nowrap"
                          >
                            <Sparkles className="h-3 w-3" />
                            <span>Разобрать</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Sidebar: Offline Cache Management */}
      <aside className="rounded-2xl border border-slate-800 bg-[#111827] p-5 sm:p-6 lg:col-span-4">
        <div className="flex items-center gap-2.5">
          <HardDriveDownload className="h-5 w-5 shrink-0 text-indigo-400" />
          <h2 className="text-base font-bold text-slate-100">Оффлайн-кеш и установка</h2>
        </div>

        <dl className="mt-4 divide-y divide-slate-800/80 text-sm">
          <div className="flex items-center justify-between py-2.5">
            <dt className="text-slate-400">Подключение</dt>
            <dd className={`font-medium ${isOnline ? 'text-emerald-400' : 'text-amber-300'}`}>
              {isOnline ? 'Онлайн' : 'Оффлайн'}
            </dd>
          </div>
          <div className="flex items-center justify-between py-2.5">
            <dt className="text-slate-400">Service Worker</dt>
            <dd className="font-medium text-slate-100">
              {cacheInfo.swActive ? 'Активен' : cacheInfo.supported ? 'Загружается' : 'Недоступен'}
            </dd>
          </div>
          <div className="flex items-center justify-between py-2.5">
            <dt className="text-slate-400">Файлов в кеше</dt>
            <dd className="font-mono font-bold text-slate-100 tabular-nums">
              {cacheInfo.cachedFilesCount}
            </dd>
          </div>
          <div className="flex items-center justify-between py-2.5">
            <dt className="text-slate-400">Сохранённых сессий</dt>
            <dd className="font-mono font-bold text-slate-100 tabular-nums">{history.length}</dd>
          </div>
        </dl>

        <div className="mt-5 space-y-2.5">
          <PWAInstallButton />

          <button
            type="button"
            onClick={() => void checkForUpdate()}
            disabled={cacheInfo.checking || !isOnline}
            className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-[#162033] px-4 text-sm font-semibold text-slate-100 transition hover:border-slate-500 disabled:opacity-45"
          >
            <RefreshCw className={`h-4 w-4 ${cacheInfo.checking ? 'animate-spin' : ''}`} />
            <span>Проверить обновление</span>
          </button>

          {isOnline && (
            <button
              type="button"
              onClick={() => void resetCacheAndReload()}
              className="inline-flex min-h-[40px] w-full items-center justify-center rounded-xl px-4 text-xs font-medium text-slate-400 transition hover:bg-slate-800/70 hover:text-slate-200"
            >
              Перезагрузить и пересобрать кеш
            </button>
          )}
        </div>
      </aside>
    </div>
  );
}
