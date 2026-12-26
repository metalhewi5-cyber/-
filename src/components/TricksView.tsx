import {useState} from 'react';
import {MENTAL_TRICKS, OPERATIONS} from '../lib/mathEngine';
import type {OperationId} from '../types';

export function TricksView() {
  const [filter, setFilter] = useState<'all' | OperationId>('all');

  const visibleTricks =
    filter === 'all' ? MENTAL_TRICKS : MENTAL_TRICKS.filter((t) => t.opId === filter);

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-50 sm:text-[28px]">Памятка приёмов счёта</h1>
        <p className="mt-1.5 max-w-2xl text-sm text-slate-400">
          Быстрые техники устного счёта по каждой операции. Справочник встроен в приложение и
          доступен без интернета.
        </p>
      </div>

      {/* Filter buttons */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setFilter('all')}
          className={`min-h-[40px] rounded-lg border px-3.5 text-sm font-medium transition whitespace-nowrap ${
            filter === 'all'
              ? 'border-indigo-500 bg-indigo-500/15 text-indigo-100'
              : 'border-slate-800 bg-[#111827] text-slate-400 hover:border-slate-600 hover:text-slate-100'
          }`}
        >
          Все приёмы
        </button>
        {OPERATIONS.map((op) => {
          const active = filter === op.id;
          return (
            <button
              key={op.id}
              type="button"
              onClick={() => setFilter(op.id)}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3.5 text-sm font-medium transition whitespace-nowrap ${
                active
                  ? 'border-indigo-500 bg-indigo-500/15 text-indigo-100'
                  : 'border-slate-800 bg-[#111827] text-slate-400 hover:border-slate-600 hover:text-slate-100'
              }`}
            >
              <span className="font-mono font-bold">{op.sym}</span>
              <span>{op.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tricks Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {visibleTricks.map((trick) => (
          <article
            key={trick.id}
            className="flex flex-col rounded-2xl border border-slate-800 bg-[#111827] p-5 sm:p-6"
          >
            <div className="text-xs font-medium text-indigo-300">{trick.opLabel}</div>
            <h2 className="mt-1 text-lg font-bold text-slate-50">{trick.title}</h2>
            <div className="mt-3 rounded-lg bg-[#0d1424] px-3.5 py-2.5 font-mono text-sm font-semibold text-indigo-200 tabular-nums">
              {trick.formula}
            </div>
            <ol className="mt-4 flex-1 space-y-2 text-sm text-slate-300">
              {trick.steps.map((step, i) => (
                <li key={i} className="flex gap-2.5">
                  <span className="font-mono text-xs font-semibold text-slate-500 pt-0.5 tabular-nums">
                    {i + 1}.
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
            <div className="mt-4 border-t border-slate-800/80 pt-3 font-mono text-xs leading-relaxed text-emerald-300 tabular-nums">
              Пример: {trick.example}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
