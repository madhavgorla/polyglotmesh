import React, { useEffect, useState } from 'react';
import {
  Activity,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  HardDrive,
  Loader2,
  X
} from 'lucide-react';
import { ExecutionTelemetry, SolverLanguage } from '../../types';
import { SessionTelemetryEntry } from './ExecutionMetricsTracker';

interface PerformanceMonitorOverlayProps {
  isOpen: boolean;
  isMinimized: boolean;
  isRunning: boolean;
  isDebugging: boolean;
  language: SolverLanguage;
  telemetry: ExecutionTelemetry | null;
  verdict?: string | null;
  passedCount?: number;
  totalCount?: number;
  errorMessage?: string | null;
  history: SessionTelemetryEntry[];
  onToggleMinimize: () => void;
  onClose: () => void;
  onInspectFullReport: () => void;
}

const LANGUAGE_SHORT: Record<SolverLanguage, string> = {
  python: 'Python 3',
  javascript: 'JavaScript',
  typescript: 'TypeScript',
  java: 'Java',
  c: 'C',
  cpp: 'C++'
};

function formatDeltaMs(current: number, previous: number | undefined): string | null {
  if (previous === undefined) return null;
  const diff = Math.round((current - previous) * 100) / 100;
  if (diff === 0) return '0 ms';
  return `${diff > 0 ? '+' : ''}${diff} ms`;
}

function formatDeltaMb(current: number, previous: number | undefined): string | null {
  if (previous === undefined) return null;
  const diff = Math.round((current - previous) * 100) / 100;
  if (diff === 0) return '0.00 MB';
  return `${diff > 0 ? '+' : ''}${diff.toFixed(2)} MB`;
}

function formatMeasuredTime(iso?: string): string {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  } catch {
    return '';
  }
}

export const PerformanceMonitorOverlay: React.FC<PerformanceMonitorOverlayProps> = ({
  isOpen,
  isMinimized,
  isRunning,
  isDebugging,
  language,
  telemetry,
  verdict,
  passedCount,
  totalCount,
  errorMessage,
  history,
  onToggleMinimize,
  onClose,
  onInspectFullReport
}) => {
  const isActiveExecution = isRunning || isDebugging;
  const [liveElapsedMs, setLiveElapsedMs] = useState<number>(0);

  useEffect(() => {
    if (!isActiveExecution) {
      setLiveElapsedMs(0);
      return;
    }
    const startedAt = performance.now();
    setLiveElapsedMs(1);
    const id = window.setInterval(() => {
      setLiveElapsedMs(Math.max(1, Math.round(performance.now() - startedAt)));
    }, 50);
    return () => window.clearInterval(id);
  }, [isActiveExecution]);

  if (!isOpen) return null;

  const active = telemetry || history[0]?.telemetry || null;
  const previous = history.length >= 2 ? history[1]?.telemetry : undefined;
  const backendLabel =
    active?.backendSource === 'graalvm-backend'
      ? 'GraalVM Backend'
      : 'Polyglot Runtime';

  // Minimized compact HUD bar in bottom-right corner of editor
  if (isMinimized) {
    return (
      <div
        role="region"
        aria-label="Performance monitor overlay (minimized)"
        className="absolute bottom-3 right-3 z-20 max-w-[calc(100%-1.5rem)] rounded-lg border border-neutral-800 bg-[#111116]/95 backdrop-blur-md shadow-xl px-3 py-1.5 flex items-center gap-2.5 text-xs"
      >
        {isActiveExecution ? (
          <Loader2 className="w-3.5 h-3.5 text-emerald-400 animate-spin shrink-0" />
        ) : (
          <Activity className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
        )}

        <span className="font-sans font-medium text-neutral-200 whitespace-nowrap">
          Perf
        </span>

        {isActiveExecution ? (
          <span className="font-mono text-emerald-300 tabular-nums whitespace-nowrap">
            {liveElapsedMs} ms
          </span>
        ) : active ? (
          <div className="flex items-center gap-2 font-mono tabular-nums whitespace-nowrap">
            <span className="text-neutral-100 font-semibold">
              {active.executionTimeMs} ms
            </span>
            <span className="text-neutral-600">·</span>
            <span className="text-sky-300 font-semibold">
              {active.memoryUsedMb.toFixed(2)} MB
            </span>
          </div>
        ) : (
          <span className="text-neutral-400 whitespace-nowrap">Idle</span>
        )}

        <div className="flex items-center gap-0.5 pl-1 border-l border-neutral-800 shrink-0">
          <button
            type="button"
            onClick={onToggleMinimize}
            title="Expand performance monitor"
            aria-label="Expand performance monitor"
            className="p-1 rounded text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors"
          >
            <ChevronUp className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            title="Close performance monitor"
            aria-label="Close performance monitor"
            className="p-1 rounded text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  }

  const timeDelta = active ? formatDeltaMs(active.executionTimeMs, previous?.executionTimeMs) : null;
  const memDelta = active ? formatDeltaMb(active.memoryUsedMb, previous?.memoryUsedMb) : null;

  const timePct = active
    ? Math.min(100, Math.max(2, Math.round((active.executionTimeMs / Math.max(1, active.timeoutLimitMs)) * 100)))
    : 0;
  const memPct = active
    ? Math.min(100, Math.max(2, Math.round((active.memoryUsedMb / Math.max(1, active.memoryLimitMb)) * 100)))
    : 0;

  const timeImproved =
    active !== null && previous !== undefined && active.executionTimeMs < previous.executionTimeMs;
  const timeRegressed =
    active !== null && previous !== undefined && active.executionTimeMs > previous.executionTimeMs;
  const memImproved =
    active !== null && previous !== undefined && active.memoryUsedMb < previous.memoryUsedMb;
  const memRegressed =
    active !== null && previous !== undefined && active.memoryUsedMb > previous.memoryUsedMb;

  const sparkEntries = history.slice(0, 8).reverse();
  const maxSparkMs = Math.max(...sparkEntries.map((e) => e.telemetry.executionTimeMs), 1);
  const maxSparkMb = Math.max(...sparkEntries.map((e) => e.telemetry.memoryUsedMb), 0.1);

  return (
    <div
      role="region"
      aria-label="Performance monitor overlay"
      className="absolute bottom-3 right-3 z-20 w-[292px] sm:w-[318px] max-w-[calc(100%-1.5rem)] rounded-lg border border-neutral-800 bg-[#111116]/95 backdrop-blur-md shadow-2xl overflow-hidden"
    >
      {/* Overlay Header */}
      <div className="px-3.5 py-2 border-b border-neutral-800/80 bg-[#16161c] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {isActiveExecution ? (
            <Loader2 className="w-3.5 h-3.5 text-emerald-400 animate-spin shrink-0" />
          ) : (
            <Activity className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          )}
          <span className="text-xs font-semibold text-neutral-100 whitespace-nowrap">
            Performance
          </span>
          <span className="text-neutral-600" aria-hidden="true">·</span>
          <span className="text-[11px] font-mono text-neutral-400 truncate">
            {isActiveExecution ? LANGUAGE_SHORT[language] : backendLabel}
          </span>
        </div>

        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={onToggleMinimize}
            title="Minimize performance monitor"
            aria-label="Minimize performance monitor"
            className="p-1 rounded text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors"
          >
            <ChevronDown className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            title="Close performance monitor"
            aria-label="Close performance monitor"
            className="p-1 rounded text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Body */}
      {isActiveExecution ? (
        <div className="p-3.5 space-y-2.5">
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-xs text-neutral-300 font-sans">
              {isDebugging ? 'Tracing execution...' : 'Running via backend runtime...'}
            </span>
            <span className="text-base font-semibold font-mono text-emerald-400 tabular-nums whitespace-nowrap">
              {liveElapsedMs} <span className="text-xs font-normal text-neutral-400">ms</span>
            </span>
          </div>
          <div className="h-1 w-full rounded-full bg-[#2a2a2e] overflow-hidden">
            <div className="h-full w-1/2 rounded-full bg-emerald-400/80 animate-pulse" />
          </div>
          <div className="text-[11px] font-sans text-neutral-500">
            Sampling execution time &amp; peak allocated memory
          </div>
        </div>
      ) : active ? (
        <>
          {/* 2-Column Tabular Metrics Split */}
          <div className="grid grid-cols-2 divide-x divide-[#2e2e32]">
            {/* Execution Time */}
            <div className="p-3 space-y-1.5">
              <div className="flex items-center justify-between gap-1 text-[11px] text-neutral-400">
                <span className="inline-flex items-center gap-1 whitespace-nowrap">
                  <Clock className="w-3 h-3 text-neutral-500" />
                  <span>Execution</span>
                </span>
                {timeDelta && (
                  <span
                    className={`font-mono text-[10px] tabular-nums whitespace-nowrap ${
                      timeImproved
                        ? 'text-emerald-400'
                        : timeRegressed
                        ? 'text-amber-400'
                        : 'text-neutral-500'
                    }`}
                  >
                    {timeDelta}
                  </span>
                )}
              </div>

              <div className="text-lg font-semibold font-mono text-neutral-100 tabular-nums leading-tight">
                {active.executionTimeMs}{' '}
                <span className="text-xs font-normal text-neutral-400">ms</span>
              </div>

              <div className="space-y-1">
                <div className="h-1 w-full rounded-full bg-[#2a2a2e] overflow-hidden">
                  <div
                    style={{ width: `${timePct}%` }}
                    className={`h-full transition-all duration-200 ${
                      timePct > 80
                        ? 'bg-rose-400'
                        : timePct > 50
                        ? 'bg-amber-400'
                        : 'bg-emerald-400'
                    }`}
                  />
                </div>
                <div className="text-[10px] font-mono text-neutral-500 tabular-nums truncate">
                  {active.compileTimeMs !== undefined && active.compileTimeMs > 0
                    ? `Compile ${active.compileTimeMs} ms`
                    : `${timePct}% of ${active.timeoutLimitMs} ms limit`}
                </div>
              </div>
            </div>

            {/* Memory Usage */}
            <div className="p-3 space-y-1.5">
              <div className="flex items-center justify-between gap-1 text-[11px] text-neutral-400">
                <span className="inline-flex items-center gap-1 whitespace-nowrap">
                  <HardDrive className="w-3 h-3 text-neutral-500" />
                  <span>Memory</span>
                </span>
                {memDelta && (
                  <span
                    className={`font-mono text-[10px] tabular-nums whitespace-nowrap ${
                      memImproved
                        ? 'text-emerald-400'
                        : memRegressed
                        ? 'text-amber-400'
                        : 'text-neutral-500'
                    }`}
                  >
                    {memDelta}
                  </span>
                )}
              </div>

              <div className="text-lg font-semibold font-mono text-neutral-100 tabular-nums leading-tight">
                {active.memoryUsedMb.toFixed(2)}{' '}
                <span className="text-xs font-normal text-neutral-400">MB</span>
              </div>

              <div className="space-y-1">
                <div className="h-1 w-full rounded-full bg-[#2a2a2e] overflow-hidden">
                  <div
                    style={{ width: `${memPct}%` }}
                    className={`h-full transition-all duration-200 ${
                      memPct > 80
                        ? 'bg-rose-400'
                        : memPct > 50
                        ? 'bg-amber-400'
                        : 'bg-sky-400'
                    }`}
                  />
                </div>
                <div className="text-[10px] font-mono text-neutral-500 tabular-nums truncate">
                  {active.peakMemoryKb.toLocaleString()} KB peak / {active.memoryLimitMb} MB
                </div>
              </div>
            </div>
          </div>

          {/* Mini Recent Run Trend Sparklines */}
          {sparkEntries.length >= 2 && (
            <div className="px-3 py-2 border-t border-[#2e2e32] bg-[#141417] grid grid-cols-2 gap-3">
              <div className="flex items-center justify-between gap-2 min-w-0">
                <div className="min-w-0">
                  <div className="text-[10px] text-neutral-500 truncate">
                    Latency ({sparkEntries.length})
                  </div>
                  <div className="text-[10px] font-mono text-neutral-300 tabular-nums truncate">
                    {Math.min(...sparkEntries.map((e) => e.telemetry.executionTimeMs))}–
                    {Math.max(...sparkEntries.map((e) => e.telemetry.executionTimeMs))} ms
                  </div>
                </div>
                <svg
                  viewBox="0 0 64 20"
                  className="w-14 h-5 shrink-0 overflow-visible"
                  aria-label="Recent execution time trend"
                >
                  <polyline
                    fill="none"
                    stroke="#34d399"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={sparkEntries
                      .map((entry, idx) => {
                        const x = Math.round((idx / (sparkEntries.length - 1)) * 60) + 2;
                        const y = 18 - Math.round((entry.telemetry.executionTimeMs / maxSparkMs) * 15);
                        return `${x},${y}`;
                      })
                      .join(' ')}
                  />
                </svg>
              </div>

              <div className="flex items-center justify-between gap-2 min-w-0">
                <div className="min-w-0">
                  <div className="text-[10px] text-neutral-500 truncate">
                    Memory ({sparkEntries.length})
                  </div>
                  <div className="text-[10px] font-mono text-neutral-300 tabular-nums truncate">
                    {Math.min(...sparkEntries.map((e) => e.telemetry.memoryUsedMb)).toFixed(1)}–
                    {Math.max(...sparkEntries.map((e) => e.telemetry.memoryUsedMb)).toFixed(1)} MB
                  </div>
                </div>
                <svg
                  viewBox="0 0 64 20"
                  className="w-14 h-5 shrink-0 overflow-visible"
                  aria-label="Recent memory usage trend"
                >
                  <polyline
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={sparkEntries
                      .map((entry, idx) => {
                        const x = Math.round((idx / (sparkEntries.length - 1)) * 60) + 2;
                        const y = 18 - Math.round((entry.telemetry.memoryUsedMb / maxSparkMb) * 15);
                        return `${x},${y}`;
                      })
                      .join(' ')}
                  />
                </svg>
              </div>
            </div>
          )}

          {/* Overlay Footer */}
          <div className="px-3.5 py-2 border-t border-[#2e2e32] bg-[#1e1e22] flex items-center justify-between gap-2 text-[11px]">
            <div className="flex items-center gap-1.5 min-w-0 text-neutral-400">
              {verdict && (
                <>
                  <span
                    className={`font-medium whitespace-nowrap ${
                      verdict === 'Accepted' || verdict === 'Trace Ready'
                        ? 'text-emerald-400'
                        : verdict === 'Wrong Answer'
                        ? 'text-amber-400'
                        : 'text-rose-400'
                    }`}
                  >
                    {verdict}
                  </span>
                  {typeof passedCount === 'number' && typeof totalCount === 'number' && (
                    <span className="font-mono text-neutral-500 tabular-nums whitespace-nowrap">
                      {passedCount}/{totalCount}
                    </span>
                  )}
                  <span className="text-neutral-600" aria-hidden="true">·</span>
                </>
              )}
              <span className="font-mono text-neutral-400 truncate" title={active.engine}>
                {active.engine}
              </span>
              {active.measuredAt && (
                <span className="hidden sm:inline font-mono text-neutral-600 tabular-nums whitespace-nowrap">
                  · {formatMeasuredTime(active.measuredAt)}
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={onInspectFullReport}
              className="inline-flex items-center gap-1 text-emerald-400 hover:text-emerald-300 font-medium whitespace-nowrap shrink-0 transition-colors"
            >
              <span>Details</span>
              <ExternalLink className="w-3 h-3" />
            </button>
          </div>
        </>
      ) : (
        <div className="p-3.5 space-y-1.5 text-xs">
          <div className="text-neutral-300 font-medium">
            {errorMessage ? 'Telemetry unavailable for last run' : 'No run metrics recorded yet'}
          </div>
          <div className="text-[11px] text-neutral-500 leading-relaxed">
            {errorMessage
              ? errorMessage
              : 'Press Run, Submit, or Debug to measure live execution latency (ms) and memory footprint (MB).'}
          </div>
        </div>
      )}
    </div>
  );
};
