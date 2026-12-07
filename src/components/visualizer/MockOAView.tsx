import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Coins,
  Play,
  Shuffle,
  Trophy,
} from 'lucide-react';
import { AlgorithmProblem } from '../../data/visualizerProblems';
import {
  buildMockOAProblems,
  CompletedMockOARecord,
  MOCK_OA_PRESETS,
  MockOAPreset,
} from '../../utils/mockOA';

interface MockOAViewProps {
  history: CompletedMockOARecord[];
  latestResult: CompletedMockOARecord | null;
  onStartSession: (preset: MockOAPreset, problems: AlgorithmProblem[]) => void;
  onDismissLatestResult: () => void;
}

function formatDurationSeconds(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${mins}m ${String(secs).padStart(2, '0')}s`;
}

export const MockOAView: React.FC<MockOAViewProps> = ({
  history,
  latestResult,
  onStartSession,
  onDismissLatestResult,
}) => {
  const [draftedSets, setDraftedSets] = useState<Record<string, AlgorithmProblem[]>>(() => {
    const initial: Record<string, AlgorithmProblem[]> = {};
    for (const preset of MOCK_OA_PRESETS) {
      initial[preset.id] = buildMockOAProblems(preset);
    }
    return initial;
  });

  const reshufflePreset = (preset: MockOAPreset) => {
    setDraftedSets((prev) => ({
      ...prev,
      [preset.id]: buildMockOAProblems(preset),
    }));
  };

  return (
    <div className="space-y-6">
      {/* Completed Assessment Scorecard */}
      {latestResult && (
        <section
          aria-label="Completed Mock OA Scorecard"
          className="rounded-xl border border-emerald-500/35 bg-[#0d1210] p-5 space-y-4"
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                <CheckCircle2 className="w-4 h-4" />
                <span>Assessment Completed</span>
              </div>
              <h2 className="text-lg font-bold text-white">{latestResult.title}</h2>
              <p className="text-xs text-neutral-400">
                Problems attempted: {latestResult.problemTitles.join(' · ')}
              </p>
            </div>

            <button
              type="button"
              onClick={onDismissLatestResult}
              className="px-3 py-1.5 rounded-md border border-neutral-800 bg-[#121216] text-xs text-neutral-300 hover:text-white transition-colors"
            >
              Dismiss
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 border-t border-neutral-800/80 pt-4 gap-4">
            <div>
              <div className="text-[11px] text-neutral-500">Cleared</div>
              <div className="mt-0.5 text-lg font-bold font-mono tabular-nums text-white">
                {latestResult.passedQuestions} / {latestResult.totalQuestions}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-neutral-500">Accuracy</div>
              <div className="mt-0.5 text-lg font-bold font-mono tabular-nums text-emerald-400">
                {latestResult.totalQuestions > 0
                  ? Math.round((latestResult.passedQuestions / latestResult.totalQuestions) * 100)
                  : 0}
                %
              </div>
            </div>
            <div>
              <div className="text-[11px] text-neutral-500">Time Taken</div>
              <div className="mt-0.5 text-lg font-bold font-mono tabular-nums text-neutral-200">
                {formatDurationSeconds(latestResult.durationSecondsTaken)}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-neutral-500">OA Bonus Earned</div>
              <div className="mt-0.5 text-lg font-bold font-mono tabular-nums text-amber-300">
                +{latestResult.bonusCoinsAwarded} coins
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Header Intro */}
      <div className="rounded-xl border border-neutral-800 bg-[#0d0d10] p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-base font-semibold tracking-tight text-white">
            Campus Placement Mock OA Arena
          </h2>
          <p className="text-xs text-neutral-400 max-w-2xl">
            Simulate timed online assessments with real hidden test-case judging across all 6 languages. Clear every question before time runs out to earn full OA bonus coins.
          </p>
        </div>
        <span className="text-xs font-mono text-neutral-400 tabular-nums">
          {history.length} {history.length === 1 ? 'attempt' : 'attempts'} logged
        </span>
      </div>

      {/* 4 Mock OA Presets Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {MOCK_OA_PRESETS.map((preset) => {
          const problems = draftedSets[preset.id] || [];
          return (
            <article
              key={preset.id}
              className="rounded-xl border border-neutral-800 bg-[#0d0d10] p-5 flex flex-col justify-between gap-5"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <h3 className="text-sm font-semibold text-white">{preset.title}</h3>
                    <p className="text-xs text-neutral-400 leading-relaxed">
                      {preset.subtitle}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => reshufflePreset(preset)}
                    title="Shuffle a new set of problems"
                    aria-label={`Shuffle ${preset.title} questions`}
                    className="p-1.5 rounded-md border border-neutral-800 bg-[#121216] text-neutral-400 hover:text-white hover:border-neutral-700 transition-colors shrink-0"
                  >
                    <Shuffle className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Metadata Bar */}
                <div className="flex flex-wrap items-center gap-3 text-xs font-mono tabular-nums text-neutral-400">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-neutral-500" />
                    {preset.durationMinutes} min
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{problems.length} questions</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 text-amber-300 font-semibold">
                    <Coins className="w-3.5 h-3.5 text-amber-400" />
                    +{preset.fullClearBonusCoins} clear bonus
                  </span>
                </div>

                {/* Problem Lineup Preview */}
                <div className="border-y border-neutral-800/80 divide-y divide-neutral-800/60">
                  {problems.map((p, idx) => (
                    <div
                      key={p.id}
                      className="py-2 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="font-mono text-[11px] text-neutral-500 tabular-nums shrink-0">
                          Q{idx + 1}
                        </span>
                        <span className="text-neutral-200 truncate">{p.title}</span>
                      </div>
                      <span
                        className={`text-[11px] font-medium capitalize shrink-0 ${
                          p.difficulty === 'easy'
                            ? 'text-emerald-400'
                            : p.difficulty === 'hard'
                            ? 'text-rose-400'
                            : 'text-amber-400'
                        }`}
                      >
                        {p.difficulty}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => onStartSession(preset, problems)}
                disabled={problems.length === 0}
                className="w-full py-2.5 px-4 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-neutral-950 font-semibold text-xs flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Start Timed Assessment</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </article>
          );
        })}
      </div>

      {/* Past OA Attempts Table */}
      <section className="rounded-xl border border-neutral-800 bg-[#0d0d10] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-neutral-800/80 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-400" />
            <span className="text-xs font-semibold text-white">Recent Mock OA History</span>
          </div>
          <span className="text-[11px] font-mono text-neutral-500 tabular-nums">
            {history.length} saved
          </span>
        </div>

        {history.length === 0 ? (
          <div className="p-6 text-center text-xs text-neutral-500">
            No completed assessments yet. Pick a track above to start your first timed Mock OA.
          </div>
        ) : (
          <div className="divide-y divide-neutral-800/70">
            {history.slice(0, 6).map((item) => (
              <div
                key={item.sessionId}
                className="px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-xs hover:bg-white/[0.02] transition-colors"
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="font-medium text-white truncate">{item.title}</div>
                  <div className="text-[11px] text-neutral-500 truncate">
                    {item.problemTitles.join(' · ')}
                  </div>
                </div>
                <div className="flex items-center gap-4 font-mono tabular-nums shrink-0">
                  <span className="text-neutral-300">
                    {item.passedQuestions}/{item.totalQuestions} cleared
                  </span>
                  <span className="text-neutral-400 hidden sm:inline">
                    {formatDurationSeconds(item.durationSecondsTaken)}
                  </span>
                  <span className="text-amber-300 font-semibold">
                    +{item.bonusCoinsAwarded} coins
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
