import {ArrowRight, Check, HardDriveDownload, RefreshCw, Zap} from 'lucide-react';
import {useCacheStatus} from '../hooks/useCacheStatus';
import {useOnlineStatus} from '../hooks/useOnlineStatus';
import {LEVELS, MODES, OPERATIONS} from '../lib/mathEngine';
import type {AggregateStats} from '../lib/storage';
import type {OperationId, SessionRecord, TrainerSettings} from '../types';
import {PWAInstallButton} from './PWAInstallButton';

interface SetupScreenProps {
  settings: TrainerSettings;
  stats: AggregateStats;
  recentSessions: SessionRecord[];
  opsError: boolean;
  onChangeLevel: (levelId: string) => void;
  onToggleOp: (opId: OperationId) => void;
  onToggleAllOps: () => void;
  onChangeMode: (modeId: string) => void;
  onToggleExplain: () => void;
  onToggleBlitzPause: () => void;
  onToggleNumpad: () => void;
  onStart: () => void;
  onOpenHistory: () => void;
}

function formatShortDate(ts: number): string {
  try {
    return new Intl.DateTimeFormat('ru-RU', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ts));
  } catch {
    return '';
  }
}

export function SetupScreen({
  settings,
  stats,
  recentSessions,
  opsError,
  onChangeLevel,
  onToggleOp,
  onToggleAllOps,
  onChangeMode,
  onToggleExplain,
  onToggleBlitzPause,
  onToggleNumpad,
  onStart,
  onOpenHistory,
}: SetupScreenProps) {
  const isOnline = useOnlineStatus();
  const {info: cacheInfo, checkForUpdate} = useCacheStatus();
  const allOpsSelected = settings.selectedOps.length === OPERATIONS.length;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
      {/* Left Column: Training Configuration Deck */}
      <section className="rounded-2xl border border-slate-800 bg-[#111827] p-5 sm:p-7 lg:col-span-7">
        <div className="mb-6">
          <h1 className="text-2xl font-bold tracking-tight text-slate-50 sm:text-[28px]">
            Тренировка скорости и точности
          </h1>
          <p className="mt-1.5 text-sm text-slate-400">
            Настройте сложность, операции и режим — все задачи и разборы работают даже без интернета.
          </p>
        </div>

        {/* Levels */}
        <div className="mb-6">
          <div className="mb-3 text-xs font-semibold text-slate-400">Уровень сложности</div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {LEVELS.map((lvl) => {
              const active = lvl.id === settings.levelId;
              return (
                <button
                  key={lvl.id}
                  type="button"
                  onClick={() => onChangeLevel(lvl.id)}
                  className={`min-h-[64px] rounded-xl border px-4 py-3 text-left transition ${
                    active
                      ? 'border-indigo-500 bg-indigo-500/12 text-slate-50'
                      : 'border-slate-800 bg-[#162033]/60 text-slate-300 hover:border-slate-600 hover:text-slate-100'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold">
                      {lvl.id}. {lvl.name}
                    </span>
                    {active && <Check className="h-4 w-4 shrink-0 text-indigo-400" />}
                  </div>
                  <div
                    className={`mt-1 font-mono text-xs tabular-nums ${
                      active ? 'text-indigo-200/90' : 'text-slate-400'
                    }`}
                  >
                    {lvl.desc}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Operations */}
        <div className="mb-6">
          <div className="mb-3 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-400">Операции</span>
            <button
              type="button"
              onClick={onToggleAllOps}
              className="text-xs font-semibold text-indigo-300 transition hover:text-indigo-200 hover:underline whitespace-nowrap"
            >
              {allOpsSelected ? 'Сбросить к базовым' : 'Выбрать все'}
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {OPERATIONS.map((op) => {
              const active = settings.selectedOps.includes(op.id);
              return (
                <button
                  key={op.id}
                  type="button"
                  onClick={() => onToggleOp(op.id)}
                  className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-medium transition whitespace-nowrap ${
                    active
                      ? 'border-indigo-500 bg-indigo-500/15 text-indigo-100'
                      : 'border-slate-800 bg-[#162033]/60 text-slate-400 hover:border-slate-600 hover:text-slate-200'
                  }`}
                >
                  <span className="font-mono text-base font-bold">{op.sym}</span>
                  <span>{op.label}</span>
                </button>
              );
            })}
          </div>
          {opsError && (
            <p className="mt-2 text-xs font-medium text-rose-400">
              Выберите хотя бы одну операцию для старта.
            </p>
          )}
        </div>

        {/* Modes */}
        <div className="mb-6">
          <div className="mb-3 text-xs font-semibold text-slate-400">Режим</div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {MODES.map((m) => {
              const active = m.id === settings.modeId;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onChangeMode(m.id)}
                  className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-sm font-semibold transition whitespace-nowrap ${
                    active
                      ? 'border-indigo-500 bg-indigo-500/15 text-white'
                      : 'border-slate-800 bg-[#162033]/60 text-slate-400 hover:border-slate-600 hover:text-slate-100'
                  }`}
                >
                  {m.type === 'blitz' && <Zap className="h-3.5 w-3.5 text-amber-400 shrink-0" />}
                  <span>{m.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Toggles separated by hairlines */}
        <div className="mb-7 divide-y divide-slate-800/80 border-y border-slate-800/80">
          <label className="flex min-h-[58px] cursor-pointer items-center justify-between gap-4 py-3 select-none">
            <div>
              <div className="text-sm font-medium text-slate-100">
                Объяснение сразу при ошибке
              </div>
              <div className="text-xs text-slate-400">
                Пошаговый разбор после неверного ответа
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.explainOnError}
              onClick={onToggleExplain}
              className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
                settings.explainOnError ? 'bg-indigo-600' : 'bg-slate-700'
              }`}
            >
              <span
                className={`absolute top-1 left-1 h-5 w-5 rounded-full bg-white transition-transform ${
                  settings.explainOnError ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </label>

          <label className="flex min-h-[58px] cursor-pointer items-center justify-between gap-4 py-3 select-none">
            <div>
              <div className="text-sm font-medium text-slate-100">Пауза на объяснение в Блице</div>
              <div className="text-xs text-slate-400">
                Останавливать таймер 60 с на время чтения
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.pauseBlitzOnExplain}
              onClick={onToggleBlitzPause}
              className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
                settings.pauseBlitzOnExplain ? 'bg-indigo-600' : 'bg-slate-700'
              }`}
            >
              <span
                className={`absolute top-1 left-1 h-5 w-5 rounded-full bg-white transition-transform ${
                  settings.pauseBlitzOnExplain ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </label>

          <label className="flex min-h-[58px] cursor-pointer items-center justify-between gap-4 py-3 select-none">
            <div>
              <div className="text-sm font-medium text-slate-100">Экранная цифровая клавиатура</div>
              <div className="text-xs text-slate-400">
                Крупные кнопки ввода — удобно на смартфоне
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.showNumpad}
              onClick={onToggleNumpad}
              className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
                settings.showNumpad ? 'bg-indigo-600' : 'bg-slate-700'
              }`}
            >
              <span
                className={`absolute top-1 left-1 h-5 w-5 rounded-full bg-white transition-transform ${
                  settings.showNumpad ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </label>
        </div>

        <button
          type="button"
          onClick={onStart}
          className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 text-base font-semibold text-white transition hover:bg-indigo-500 active:scale-[0.99]"
        >
          <span>Начать тренировку</span>
          <ArrowRight className="h-5 w-5" />
        </button>
      </section>

      {/* Right Column: Progress & Offline Cache Summary */}
      <aside className="space-y-5 lg:col-span-5">
        {/* Lifetime Stats */}
        <section className="rounded-2xl border border-slate-800 bg-[#111827] p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-slate-100">Ваш прогресс</h2>
            {stats.totalSessions > 0 && (
              <button
                type="button"
                onClick={onOpenHistory}
                className="text-xs font-semibold text-indigo-300 transition hover:text-indigo-200 hover:underline whitespace-nowrap"
              >
                Вся история
              </button>
            )}
          </div>

          <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-slate-800/80 pt-4">
            <div>
              <div className="text-xs text-slate-400">Решено задач</div>
              <div className="mt-0.5 font-mono text-2xl font-bold text-slate-50 tabular-nums">
                {stats.totalSolved}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Общая точность</div>
              <div className="mt-0.5 font-mono text-2xl font-bold text-emerald-400 tabular-nums">
                {stats.totalSolved > 0 ? `${stats.overallAccuracy}%` : '—'}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Лучшая серия</div>
              <div className="mt-0.5 font-mono text-2xl font-bold text-amber-400 tabular-nums">
                {stats.bestStreak}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Рекорд в Блице</div>
              <div className="mt-0.5 font-mono text-2xl font-bold text-indigo-300 tabular-nums">
                {stats.bestBlitz > 0 ? stats.bestBlitz : '—'}
              </div>
            </div>
          </div>

          {/* Recent sessions list */}
          {recentSessions.length > 0 ? (
            <div className="mt-5 border-t border-slate-800/80 pt-4">
              <div className="mb-2.5 text-xs font-semibold text-slate-400">Последние попытки</div>
              <ul className="divide-y divide-slate-800/70">
                {recentSessions.slice(0, 3).map((s) => (
                  <li key={s.id} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium text-slate-200">
                        {s.levelName} · {s.modeLabel}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-500">
                        {formatShortDate(s.timestamp)}
                      </div>
                    </div>
                    <div className="shrink-0 text-right font-mono tabular-nums">
                      <div
                        className={`text-sm font-bold ${
                          s.accuracy >= 90
                            ? 'text-emerald-400'
                            : s.accuracy >= 70
                              ? 'text-amber-400'
                              : 'text-rose-400'
                        }`}
                      >
                        {s.accuracy}%
                      </div>
                      <div className="text-xs text-slate-400">
                        {s.correct}/{s.answered}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="mt-4 border-t border-slate-800/80 pt-4 text-xs leading-relaxed text-slate-400">
              Пройдите первую тренировку — результаты, точность и разборы ошибок автоматически
              сохранятся на этом устройстве.
            </p>
          )}
        </section>

        {/* Offline Cache & Install Block */}
        <section className="rounded-2xl border border-slate-800 bg-[#111827] p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <HardDriveDownload className="h-5 w-5 shrink-0 text-indigo-400" />
              <div>
                <h2 className="text-sm font-bold text-slate-100">Оффлайн-кеш приложения</h2>
                <p className="mt-0.5 text-xs text-slate-400">
                  {cacheInfo.swActive
                    ? `Активен · ${cacheInfo.cachedFilesCount} файлов в памяти`
                    : isOnline
                      ? 'Подготовка оффлайн-кеша…'
                      : 'Работает в оффлайн-режиме'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void checkForUpdate()}
              disabled={cacheInfo.checking || !isOnline}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-800 text-slate-400 transition hover:border-slate-600 hover:text-slate-100 disabled:opacity-40"
              title="Проверить обновление кеша"
              aria-label="Проверить обновление кеша"
            >
              <RefreshCw className={`h-4 w-4 ${cacheInfo.checking ? 'animate-spin' : ''}`} />
            </button>
          </div>

          <p className="mt-3 text-xs leading-relaxed text-slate-400">
            Тренажёр, памятка с приёмами и история результатов хранятся локально — заниматься можно
            в дороге и без связи.
          </p>

          <div className="mt-4">
            <PWAInstallButton />
          </div>
        </section>
      </aside>
    </div>
  );
}
