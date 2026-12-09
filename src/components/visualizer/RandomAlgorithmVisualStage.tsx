import React from 'react';
import { motion } from 'motion/react';
import { Eye, Layers, Pin } from 'lucide-react';
import { DebugStep } from '../../types';

interface RandomAlgorithmVisualStageProps {
  steps: DebugStep[];
  stepIndex: number;
  watchedVars: string[];
  onToggleWatchVar?: (varName: string) => void;
  visualFocusHint?: string;
}

const POINTER_COLORS = [
  'bg-emerald-400 text-neutral-950',
  'bg-amber-400 text-neutral-950',
  'bg-sky-400 text-neutral-950',
  'bg-rose-400 text-neutral-950',
];

const INDEX_VAR_NAMES = new Set([
  'i', 'j', 'k', 'idx', 'index', 'lo', 'hi', 'low', 'high',
  'left', 'right', 'l', 'r', 'mid', 'slow', 'fast', 'curr', 'pos', 'a',
]);

function formatVal(val: unknown): string {
  if (val === null) return 'null';
  if (val === undefined) return 'undefined';
  if (typeof val === 'string') return JSON.stringify(val);
  if (typeof val === 'boolean' || typeof val === 'number') return String(val);
  try {
    const s = JSON.stringify(val);
    return s.length > 42 ? s.slice(0, 39) + '...' : s;
  } catch {
    return String(val);
  }
}

export const RandomAlgorithmVisualStage: React.FC<RandomAlgorithmVisualStageProps> = ({
  steps,
  stepIndex,
  watchedVars,
  onToggleWatchVar,
  visualFocusHint,
}) => {
  const currentStep = steps[stepIndex] || steps[steps.length - 1] || null;
  if (!currentStep) {
    return (
      <div className="rounded-xl border border-neutral-800 bg-[#0d0d11] p-5 text-center space-y-1.5">
        <div className="inline-flex items-center gap-2 text-xs font-medium text-neutral-300">
          <Eye className="w-4 h-4 text-amber-400" />
          <span>Interactive Algorithm Visualiser Ready</span>
        </div>
        <p className="text-xs text-neutral-500">
          Click <span className="text-amber-300 font-medium">Debug</span> or{' '}
          <span className="text-emerald-400 font-medium">Visualise</span> to animate arrays, pointers, strings, and stacks step-by-step.
        </p>
      </div>
    );
  }

  const topFrame =
    currentStep.stack && currentStep.stack.length > 0
      ? currentStep.stack[currentStep.stack.length - 1]
      : { functionName: currentStep.functionName, line: currentStep.line, locals: currentStep.locals };

  const locals = topFrame.locals || currentStep.locals || {};
  const entries = Object.entries(locals);

  const numericArrays = entries.filter(
    ([, v]) => Array.isArray(v) && v.length > 0 && v.every((x) => typeof x === 'number')
  ) as Array<[string, number[]]>;

  const matrixVars = entries.filter(
    ([, v]) => Array.isArray(v) && v.length > 0 && Array.isArray(v[0])
  ) as Array<[string, any[][]]>;

  const stackOrCharArrays = entries.filter(
    ([name, v]) =>
      Array.isArray(v) &&
      (!v.every((x) => typeof x === 'number') || name.toLowerCase().includes('st') || name.toLowerCase().includes('stack'))
  ) as Array<[string, any[]]>;

  const stringInputs = entries.filter(
    ([name, v]) =>
      typeof v === 'string' &&
      v.length >= 2 &&
      v.length <= 36 &&
      (name === 's' || name === 'str' || name === 'word' || name === 'text' || name === 'pattern')
  ) as Array<[string, string]>;

  const indexPointers: Array<{ name: string; index: number }> = [];
  for (const [k, v] of entries) {
    if (typeof v === 'number' && Number.isInteger(v) && v >= 0 && INDEX_VAR_NAMES.has(k.toLowerCase())) {
      indexPointers.push({ name: k, index: v });
    }
  }

  const scalarEntries = entries.filter(([, v]) => v === null || typeof v !== 'object');

  return (
    <div className="rounded-xl border border-neutral-800 bg-[#0d0d11] p-4 space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap border-b border-neutral-800/80 pb-2.5">
        <div className="flex items-center gap-2 text-xs text-neutral-300 font-medium">
          <Layers className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span>Live Data Structure Stage</span>
          <span className="text-neutral-600" aria-hidden="true">·</span>
          <span className="font-mono text-[11px] text-neutral-400 tabular-nums">
            Line {currentStep.line} · {currentStep.functionName}
          </span>
        </div>
        {visualFocusHint && (
          <span className="text-[11px] text-neutral-500 truncate max-w-md">{visualFocusHint}</span>
        )}
      </div>

      {/* Watched & Key Scalar Variables Strip */}
      {scalarEntries.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {scalarEntries.map(([name, val]) => {
            const isWatched = watchedVars.includes(name);
            return (
              <button
                key={name}
                type="button"
                onClick={() => onToggleWatchVar?.(name)}
                title={isWatched ? 'Unpin watch variable' : 'Pin watch variable'}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-mono tabular-nums transition-colors ${
                  isWatched
                    ? 'border-amber-500/60 bg-amber-500/10 text-amber-200'
                    : 'border-neutral-800 bg-[#121216] text-neutral-300 hover:border-neutral-700'
                }`}
              >
                {isWatched && <Pin className="w-3 h-3 text-amber-400" />}
                <span className="text-neutral-400">{name}:</span>
                <span className="text-white font-semibold">{formatVal(val)}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Animated Numeric Array Bars + Pointer Tracking */}
      {numericArrays.slice(0, 2).map(([arrName, arr]) => {
        const displayArr = arr.slice(0, 22);
        const maxAbs = Math.max(1, ...displayArr.map((v) => Math.abs(v)));
        return (
          <div key={arrName} className="space-y-2">
            <div className="flex items-center justify-between text-[11px] font-mono text-neutral-400">
              <span>
                {arrName} <span className="text-neutral-600">[{arr.length}]</span>
              </span>
              {arr.length > 22 && <span className="text-neutral-500">showing first 22</span>}
            </div>
            <div className="flex items-end gap-1.5 min-h-[104px] pt-4 pb-1 px-2 rounded-lg bg-[#09090c] border border-neutral-800/70 overflow-x-auto">
              {displayArr.map((val, idx) => {
                const matchingPtrs = indexPointers.filter((p) => p.index === idx);
                const isPointed = matchingPtrs.length > 0;
                const heightPct = Math.max(18, Math.round((Math.abs(val) / maxAbs) * 68));
                return (
                  <div key={idx} className="flex flex-col items-center gap-1 min-w-[34px] shrink-0">
                    {matchingPtrs.length > 0 ? (
                      <div className="flex flex-wrap justify-center gap-0.5 mb-0.5">
                        {matchingPtrs.slice(0, 2).map((p, pIdx) => (
                          <span
                            key={p.name}
                            className={`px-1 py-0.2 rounded text-[10px] font-mono font-bold leading-tight ${
                              POINTER_COLORS[pIdx % POINTER_COLORS.length]
                            }`}
                          >
                            {p.name}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <div className="h-3.5" />
                    )}
                    <motion.div
                      layout
                      transition={{ duration: 0.16 }}
                      style={{ height: `${heightPct}px` }}
                      className={`w-7 rounded-t flex items-end justify-center pb-1 font-mono text-[10px] font-semibold tabular-nums transition-colors ${
                        isPointed
                          ? 'bg-emerald-400 text-neutral-950'
                          : val < 0
                          ? 'bg-rose-500/35 text-rose-200 border border-rose-500/40'
                          : 'bg-neutral-800 text-neutral-200 border border-neutral-700/70'
                      }`}
                    >
                      {val}
                    </motion.div>
                    <span className="font-mono text-[10px] text-neutral-500 tabular-nums">{idx}</span>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}

      {/* String Sliding Window Character Strip */}
      {stringInputs.slice(0, 1).map(([strName, strVal]) => {
        const chars = strVal.split('').slice(0, 28);
        const leftPtr = typeof locals.left === 'number' ? locals.left : typeof locals.l === 'number' ? locals.l : null;
        const rightPtr = typeof locals.right === 'number' ? locals.right : typeof locals.r === 'number' ? locals.r : null;
        return (
          <div key={strName} className="space-y-2">
            <div className="text-[11px] font-mono text-neutral-400">
              {strName} <span className="text-neutral-600">(len {strVal.length})</span>
            </div>
            <div className="flex items-center gap-1 p-2 rounded-lg bg-[#09090c] border border-neutral-800/70 overflow-x-auto">
              {chars.map((ch, idx) => {
                const inWin =
                  leftPtr !== null && rightPtr !== null && idx >= leftPtr && idx <= rightPtr;
                const ptrsHere = indexPointers.filter((p) => p.index === idx);
                return (
                  <div key={idx} className="flex flex-col items-center gap-1 min-w-[28px] shrink-0">
                    <div
                      className={`w-7 h-7 rounded flex items-center justify-center font-mono text-xs font-semibold border ${
                        inWin
                          ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                          : ptrsHere.length > 0
                          ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                          : 'bg-neutral-900 border-neutral-800 text-neutral-300'
                      }`}
                    >
                      {ch}
                    </div>
                    <span className="font-mono text-[9.5px] text-neutral-500 tabular-nums">
                      {ptrsHere.length > 0 ? ptrsHere.map((p) => p.name).join('/') : idx}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}

      {/* LIFO Stack / Sequence View */}
      {stackOrCharArrays
        .filter(([name]) => !numericArrays.some(([n]) => n === name))
        .slice(0, 2)
        .map(([name, items]) => (
          <div key={name} className="space-y-1.5">
            <div className="text-[11px] font-mono text-neutral-400">
              {name} <span className="text-neutral-600">[{items.length}]</span>
            </div>
            <div className="flex items-center gap-1.5 p-2 rounded-lg bg-[#09090c] border border-neutral-800/70 overflow-x-auto min-h-[42px]">
              {items.length === 0 ? (
                <span className="font-mono text-[11px] text-neutral-600">[empty]</span>
              ) : (
                items.slice(0, 20).map((item, idx) => (
                  <div
                    key={idx}
                    className={`px-2 py-1 rounded border font-mono text-xs tabular-nums shrink-0 ${
                      idx === items.length - 1
                        ? 'border-emerald-400/70 bg-emerald-500/15 text-emerald-200 font-semibold'
                        : 'border-neutral-800 bg-neutral-900 text-neutral-300'
                    }`}
                  >
                    {formatVal(item)}
                  </div>
                ))
              )}
            </div>
          </div>
        ))}

      {/* 2D Matrix Grid */}
      {matrixVars.slice(0, 1).map(([name, mat]) => (
        <div key={name} className="space-y-1.5">
          <div className="text-[11px] font-mono text-neutral-400">
            {name} ({mat.length}×{Array.isArray(mat[0]) ? mat[0].length : 0})
          </div>
          <div className="overflow-x-auto rounded-lg border border-neutral-800/70 bg-[#09090c] p-2 inline-block">
            <table className="border-collapse font-mono text-xs tabular-nums">
              <tbody>
                {mat.slice(0, 8).map((row, rIdx) => (
                  <tr key={rIdx}>
                    {(Array.isArray(row) ? row : []).slice(0, 12).map((cell, cIdx) => (
                      <td
                        key={cIdx}
                        className="border border-neutral-800 px-2 py-1 text-center text-neutral-200 min-w-[28px]"
                      >
                        {formatVal(cell)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}
    </div>
  );
};
