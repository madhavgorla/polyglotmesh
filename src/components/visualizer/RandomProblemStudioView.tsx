import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Editor, { OnMount } from '@monaco-editor/react';
import {
  Activity,
  AlignLeft,
  ArrowLeft,
  Bug,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Code2,
  Edit3,
  Eye,
  History,
  Lightbulb,
  Loader2,
  Play,
  Plus,
  RotateCcw,
  Settings2,
  Shuffle,
  TerminalSquare,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import {
  createCustomFreestyleProblem,
  createPlaygroundPreset,
  GeneratedRandomProblem,
  generateRandomProblem,
  PLAYGROUND_PRESETS,
  PlaygroundPresetId,
  RANDOM_TOPICS,
  RandomDifficultyFilter,
  RandomTopicFilter,
} from '../../utils/randomProblemGenerator';
import { LeetCodeTestCase } from '../../data/leetcodeSpecs';
import { ProblemComplexityResult } from '../../data/problemInsights';
import { DailyStreakState, readStoredDailyStreak } from '../../utils/dailyStreak';
import { CoinRewardsState, readStoredCoinState } from '../../utils/coinRewards';
import {
  DebugResponse,
  DebugStep,
  ExecutionTelemetry,
  SolverLanguage,
} from '../../types';
import { configureLeetCodeMonaco } from './monacoLeetCodeSetup';
import { LiveMemoryVisualiser } from './LiveMemoryVisualiser';
import { RandomAlgorithmVisualStage } from './RandomAlgorithmVisualStage';
import { PlaybackBar } from './PlaybackBar';
import { ConfettiBurst } from './ConfettiBurst';
import { DailyStreakCounter } from './DailyStreakCounter';
import { CoinBalanceButton } from './CoinBalanceButton';
import {
  ExecutionMetricsTracker,
  SessionTelemetryEntry,
} from './ExecutionMetricsTracker';
import { PerformanceMonitorOverlay } from './PerformanceMonitorOverlay';

const ALL_SOLVER_LANGUAGES: SolverLanguage[] = [
  'python',
  'javascript',
  'typescript',
  'java',
  'c',
  'cpp',
];

const LANGUAGE_LABELS: Record<SolverLanguage, string> = {
  python: 'Python 3',
  javascript: 'JavaScript',
  typescript: 'TypeScript',
  java: 'Java',
  c: 'C',
  cpp: 'C++',
};

interface JudgeCaseResult {
  id: string;
  label: string;
  passed: boolean;
  inputDisplay: string;
  stdout: string;
  actualOutput: string;
  expectedOutput: string;
  error: string | null;
  runtimeMs?: number;
}

interface JudgeVerdictResponse {
  verdict:
    | 'Accepted'
    | 'Wrong Answer'
    | 'Runtime Error'
    | 'Compile Error'
    | 'Time Limit Exceeded';
  passedCount: number;
  totalCount: number;
  runtimeMs: number;
  compileTimeMs?: number;
  memoryUsedMb?: number;
  peakMemoryKb?: number;
  telemetry?: ExecutionTelemetry;
  complexity?: ProblemComplexityResult;
  cases: JudgeCaseResult[];
  errorLine?: number | null;
  errorMessage?: string | null;
  isSubmit?: boolean;
}

interface StudioRunRecord {
  id: string;
  mode: 'judge' | 'console';
  language: SolverLanguage;
  code: string;
  verdict: string;
  runtimeMs: number;
  createdAt: string;
}

interface RandomProblemStudioViewProps {
  initialLanguage?: SolverLanguage;
  initialExecMode?: 'judge' | 'console';
  dailyStreak?: DailyStreakState;
  coinState?: CoinRewardsState;
  onClaimDailyLogin?: () => void;
  onOpenProblems: () => void;
  onOpenLeaderboard?: () => void;
  onOpenProfile?: () => void;
  onGoHome: () => void;
  onOpenCommandPalette?: () => void;
  onRandomSolved?: (problem: GeneratedRandomProblem) => void;
}

function buildWrappedCaseDebugSource(
  lang: SolverLanguage,
  code: string,
  problem: GeneratedRandomProblem,
  tc: LeetCodeTestCase
): string {
  const trimmed = code.trimEnd();

  if (lang === 'python') {
    const argLines = tc.inputs.map((inp) => {
      const pyVal = inp.value
        .replace(/\btrue\b/g, 'True')
        .replace(/\bfalse\b/g, 'False')
        .replace(/\bnull\b/g, 'None');
      return `${inp.name} = ${pyVal}`;
    });
    const callArgs = tc.inputs.map((inp) => inp.name).join(', ');
    const hasCls = /class\s+Solution\b/.test(code);
    const invoke = hasCls
      ? `_dbg_res = Solution().${problem.methodName}(${callArgs})`
      : `_dbg_res = ${problem.methodName}(${callArgs})`;
    return `${trimmed}\n\n${argLines.join('\n')}\n${invoke}\nprint(_dbg_res)`;
  }

  if (lang === 'javascript' || lang === 'typescript') {
    const argLines = tc.inputs.map((inp) => `const __dbg_${inp.name} = ${inp.value};`);
    const callArgs = tc.inputs.map((inp) => `__dbg_${inp.name}`).join(', ');
    const hasCls = /class\s+Solution\b/.test(code);
    const invoke = hasCls
      ? `const _dbgRes = new Solution().${problem.methodName}(${callArgs});`
      : `const _dbgRes = ${problem.methodName}(${callArgs});`;
    return `${trimmed}\n\n${argLines.join('\n')}\n${invoke}\nconsole.log(_dbgRes);`;
  }

  if (lang === 'java') {
    if (/\bpublic\s+static\s+void\s+main\s*\(/.test(code)) return code;
    const argExprs = tc.inputs.map((inp, idx) => {
      const pyType = problem.params[idx]?.pyType || 'int';
      let v = inp.value.trim();
      if (pyType === 'List[int]') v = `new int[]{${v.replace(/^\[|\]$/g, '')}}`;
      else if (pyType === 'List[str]') v = `new String[]{${v.replace(/^\[|\]$/g, '')}}`;
      return v;
    });
    return `${trimmed}\n\nclass Main {\n    public static void main(String[] args) {\n        Solution sol = new Solution();\n        System.out.println(sol.${problem.methodName}(${argExprs.join(', ')}));\n    }\n}`;
  }

  if (lang === 'cpp') {
    if (/\bint\s+main\s*\(/.test(code)) return code;
    const decls: string[] = [];
    const callArgs: string[] = [];
    tc.inputs.forEach((inp, idx) => {
      const pyType = problem.params[idx]?.pyType || 'int';
      if (pyType === 'List[int]') {
        const inner = inp.value.trim().replace(/^\[|\]$/g, '');
        decls.push(`vector<int> __arg_${inp.name} = {${inner}};`);
      } else if (pyType === 'str') {
        decls.push(`string __arg_${inp.name} = ${inp.value};`);
      } else {
        decls.push(`auto __arg_${inp.name} = ${inp.value};`);
      }
      callArgs.push(`__arg_${inp.name}`);
    });
    const hasCls = /class\s+Solution\b/.test(code);
    const callExpr = hasCls
      ? `Solution().${problem.methodName}(${callArgs.join(', ')})`
      : `${problem.methodName}(${callArgs.join(', ')})`;
    return `${trimmed}\n\nint main() {\n    ${decls.join('\n    ')}\n    auto __res = ${callExpr};\n    return 0;\n}`;
  }

  if (lang === 'c') {
    if (/\bint\s+main\s*\(/.test(code)) return code;
    const decls: string[] = [];
    const passArgs: string[] = [];
    let needsRetSize = false;
    tc.inputs.forEach((inp, idx) => {
      const pyType = problem.params[idx]?.pyType || 'int';
      if (pyType === 'List[int]') {
        const parsed: number[] = JSON.parse(inp.value || '[]');
        decls.push(`int __arg_${inp.name}[] = {${parsed.join(', ')}};`);
        passArgs.push(`__arg_${inp.name}`, String(parsed.length));
      } else if (pyType === 'str') {
        decls.push(`char __arg_${inp.name}[] = ${inp.value};`);
        passArgs.push(`__arg_${inp.name}`);
      } else {
        decls.push(`int __arg_${inp.name} = ${inp.value};`);
        passArgs.push(`__arg_${inp.name}`);
      }
    });
    if (problem.returnType.c.includes('*')) {
      decls.push('int __retSize = 0;');
      passArgs.push('&__retSize');
      needsRetSize = true;
    }
    const callLine = needsRetSize
      ? `int* __res = ${problem.methodName}(${passArgs.join(', ')});`
      : `int __res = ${problem.methodName}(${passArgs.join(', ')});`;
    return `${trimmed}\n\nint main() {\n    ${decls.join('\n    ')}\n    ${callLine}\n    return 0;\n}`;
  }

  return code;
}

export const RandomProblemStudioView: React.FC<RandomProblemStudioViewProps> = ({
  initialLanguage = 'python',
  initialExecMode = 'console',
  dailyStreak,
  coinState,
  onClaimDailyLogin,
  onOpenProblems,
  onOpenLeaderboard,
  onOpenProfile,
  onGoHome,
  onOpenCommandPalette,
  onRandomSolved,
}) => {
  const [topicFilter, setTopicFilter] = useState<RandomTopicFilter>('All');
  const [difficultyFilter, setDifficultyFilter] = useState<RandomDifficultyFilter>('all');
  const [activePreset, setActivePreset] = useState<PlaygroundPresetId | null>(
    initialExecMode === 'console' ? 'hello-world' : null
  );
  const [problem, setProblem] = useState<GeneratedRandomProblem>(() =>
    initialExecMode === 'console' ? createPlaygroundPreset('hello-world') : generateRandomProblem()
  );
  const [execMode, setExecMode] = useState<'judge' | 'console'>(initialExecMode);
  const [lang, setLang] = useState<SolverLanguage>(initialLanguage);

  const [codeByKey, setCodeByKey] = useState<Record<string, string>>({});
  const [leftTab, setLeftTab] = useState<'prompt' | 'visualiser' | 'trace'>('prompt');
  const [mobilePane, setMobilePane] = useState<'prompt' | 'code' | 'visualiser'>(() =>
    initialExecMode === 'console' ? 'code' : 'prompt'
  );
  const [bottomTab, setBottomTab] = useState<'cases' | 'console' | 'telemetry' | 'history'>(
    initialExecMode === 'console' ? 'console' : 'cases'
  );
  const [bottomCollapsed, setBottomCollapsed] = useState(false);

  const [testCases, setTestCases] = useState<LeetCodeTestCase[]>(() => problem.testCases);
  const [activeCaseIdx, setActiveCaseIdx] = useState(0);
  const [stdinText, setStdinText] = useState(() => problem.defaultStdin);

  const [isRunning, setIsRunning] = useState(false);
  const [judgeResult, setJudgeResult] = useState<JudgeVerdictResponse | null>(null);
  const [consoleOutput, setConsoleOutput] = useState<{
    success: boolean;
    output: string;
    error: string | null;
    executionTimeMs: number;
    memoryUsedMb?: number;
  } | null>(null);

  // Debugger & Visualiser State
  const [isDebugging, setIsDebugging] = useState(false);
  const [debugSteps, setDebugSteps] = useState<DebugStep[]>([]);
  const [debugStepIndex, setDebugStepIndex] = useState(0);
  const [debugTruncated, setDebugTruncated] = useState(false);
  const [debugSyntaxError, setDebugSyntaxError] = useState<{
    line: number;
    column?: number;
    message: string;
  } | null>(null);
  const [debugRuntimeError, setDebugRuntimeError] = useState<{
    type: string;
    message: string;
    line: number;
  } | null>(null);
  const [isPlayingDebug, setIsPlayingDebug] = useState(false);
  const [playbackSpeedMs, setPlaybackSpeedMs] = useState<number>(650);
  const [breakpoints, setBreakpoints] = useState<number[]>([]);
  const [watchedVars, setWatchedVars] = useState<string[]>([]);
  const [debugDirty, setDebugDirty] = useState(true);

  // Telemetry & UI Polish State
  const [latestTelemetry, setLatestTelemetry] = useState<ExecutionTelemetry | null>(null);
  const [sessionTelemetry, setSessionTelemetry] = useState<SessionTelemetryEntry[]>([]);
  const [perfOverlayOpen, setPerfOverlayOpen] = useState(false);
  const [perfMinimized, setPerfMinimized] = useState(false);
  const [studioHistory, setStudioHistory] = useState<StudioRunRecord[]>([]);
  const [confettiTrigger, setConfettiTrigger] = useState(0);
  const [hintsOpen, setHintsOpen] = useState(false);
  const [solvedRandomIds, setSolvedRandomIds] = useState<string[]>([]);

  // Editor preferences
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [fontSize, setFontSize] = useState(13);
  const [tabSize, setTabSize] = useState<2 | 4>(4);
  const [wordWrap, setWordWrap] = useState<'off' | 'on'>('off');

  const editorRef = useRef<any>(null);
  const monacoRef = useRef<any>(null);
  const decorationsRef = useRef<any>(null);
  const editSeqRef = useRef(0);
  const [editorMounted, setEditorMounted] = useState(false);

  const resolvedStreak = dailyStreak ?? readStoredDailyStreak();
  const resolvedCoins = coinState ?? readStoredCoinState();

  const codeStorageKey = `${problem.id}:${execMode}:${lang}`;
  const activeStarter =
    execMode === 'console' ? problem.consoleStarterCode[lang] : problem.starterCode[lang];
  const code = codeByKey[codeStorageKey] ?? activeStarter;

  const setCode = useCallback(
    (next: string) => {
      setCodeByKey((prev) => ({ ...prev, [codeStorageKey]: next }));
      setDebugDirty(true);
      editSeqRef.current += 1;
    },
    [codeStorageKey]
  );

  const applyProblem = useCallback((nextProblem: GeneratedRandomProblem) => {
    editSeqRef.current += 1;
    setProblem(nextProblem);
    setTestCases(nextProblem.testCases);
    setActiveCaseIdx(0);
    setStdinText(nextProblem.defaultStdin);
    setJudgeResult(null);
    setConsoleOutput(null);
    setDebugSteps([]);
    setDebugStepIndex(0);
    setDebugSyntaxError(null);
    setDebugRuntimeError(null);
    setIsPlayingDebug(false);
    setDebugDirty(true);
    setBreakpoints([]);
    setWatchedVars([]);
    setHintsOpen(false);
  }, []);

  const handleSelectPreset = useCallback(
    (presetId: PlaygroundPresetId) => {
      const preset = createPlaygroundPreset(presetId);
      setActivePreset(presetId);
      setExecMode('console');
      setBottomTab('console');
      setBottomCollapsed(false);
      applyProblem(preset);
      setLeftTab('prompt');
    },
    [applyProblem]
  );

  const handleRollRandom = useCallback(() => {
    const next = generateRandomProblem({
      topic: topicFilter,
      difficulty: difficultyFilter,
      avoidArchetypeId: problem.archetypeId,
    });
    setActivePreset(null);
    applyProblem(next);
    setLeftTab('prompt');
    setMobilePane('prompt');
  }, [topicFilter, difficultyFilter, problem.archetypeId, applyProblem]);

  const handleStartCustom = useCallback(() => {
    const custom = createCustomFreestyleProblem();
    setActivePreset('stdin-io');
    setExecMode('console');
    setBottomTab('console');
    applyProblem(custom);
    setLeftTab('prompt');
  }, [applyProblem]);

  const setEditorMarkers = useCallback(
    (
      synErr: { line: number; column?: number; message: string } | null,
      runErr: { type: string; message: string; line: number } | null
    ) => {
      const monaco = monacoRef.current;
      const model = editorRef.current?.getModel();
      if (!monaco || !model) return;
      const markers: any[] = [];
      const lineCount = model.getLineCount();
      if (synErr && synErr.line >= 1) {
        const ln = Math.min(synErr.line, lineCount);
        const col = Math.max(1, synErr.column || 1);
        markers.push({
          startLineNumber: ln,
          startColumn: col,
          endLineNumber: ln,
          endColumn: Math.max(col + 1, model.getLineMaxColumn(ln)),
          message: synErr.message,
          severity: monaco.MarkerSeverity.Error,
        });
      }
      if (runErr && runErr.line >= 1) {
        const ln = Math.min(runErr.line, lineCount);
        markers.push({
          startLineNumber: ln,
          startColumn: 1,
          endLineNumber: ln,
          endColumn: model.getLineMaxColumn(ln),
          message: `${runErr.type}: ${runErr.message}`,
          severity: monaco.MarkerSeverity.Error,
        });
      }
      monaco.editor.setModelMarkers(model, 'polyglot-random-studio', markers);
    },
    []
  );

  // Real-time syntax diagnostic check
  useEffect(() => {
    const seq = editSeqRef.current;
    if (!code.trim()) {
      setDebugSyntaxError(null);
      setEditorMarkers(null, null);
      return;
    }
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch('/api/check-syntax', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ language: lang, code }),
        });
        const data = await res.json();
        if (seq !== editSeqRef.current) return;
        if (!data.valid && data.errors?.length) {
          setDebugSyntaxError(data.errors[0]);
          setEditorMarkers(data.errors[0], null);
        } else {
          setDebugSyntaxError(null);
          setEditorMarkers(null, debugRuntimeError);
        }
      } catch {
        // Ignore transient typing error
      }
    }, 260);
    return () => window.clearTimeout(timer);
  }, [code, lang, debugRuntimeError, setEditorMarkers]);

  // Apply Monaco line highlights & breakpoint glyphs
  useEffect(() => {
    const editor = editorRef.current;
    const monaco = monacoRef.current;
    const model = editor?.getModel();
    if (!editor || !monaco || !model) return;

    const decos: any[] = [];
    const maxLines = model.getLineCount();
    const curStep = debugSteps[debugStepIndex];

    for (const bp of breakpoints) {
      if (bp >= 1 && bp <= maxLines) {
        decos.push({
          range: new monaco.Range(bp, 1, bp, 1),
          options: {
            isWholeLine: false,
            glyphMarginClassName: 'debug-breakpoint-glyph',
            glyphMarginHoverMessage: { value: `Breakpoint at line ${bp}` },
          },
        });
      }
    }

    if (debugSyntaxError && debugSyntaxError.line >= 1 && debugSyntaxError.line <= maxLines) {
      decos.push({
        range: new monaco.Range(debugSyntaxError.line, 1, debugSyntaxError.line, 1),
        options: { isWholeLine: true, className: 'debug-error-line' },
      });
    } else if (curStep && curStep.line >= 1 && curStep.line <= maxLines && !debugDirty) {
      const isErr = Boolean(curStep.error);
      decos.push({
        range: new monaco.Range(curStep.line, 1, curStep.line, 1),
        options: {
          isWholeLine: true,
          className: isErr ? 'debug-error-line' : 'debug-active-line',
          glyphMarginClassName: isErr ? undefined : 'debug-active-glyph',
        },
      });
      if (typeof editor.revealLineInCenterIfOutsideViewport === 'function') {
        editor.revealLineInCenterIfOutsideViewport(curStep.line);
      }
    }

    if (typeof editor.createDecorationsCollection === 'function') {
      if (!decorationsRef.current) {
        decorationsRef.current = editor.createDecorationsCollection(decos);
      } else {
        decorationsRef.current.set(decos);
      }
    }
  }, [debugSteps, debugStepIndex, breakpoints, debugSyntaxError, debugDirty, editorMounted]);

  // Auto-playback interval (pauses cleanly at breakpoints)
  useEffect(() => {
    if (!isPlayingDebug || debugSteps.length === 0) return;
    const timer = window.setInterval(() => {
      setDebugStepIndex((prev) => {
        if (prev >= debugSteps.length - 1) {
          setIsPlayingDebug(false);
          return prev;
        }
        const nextIdx = prev + 1;
        const nextStep = debugSteps[nextIdx];
        if (nextStep && breakpoints.includes(nextStep.line)) {
          setIsPlayingDebug(false);
        }
        return nextIdx;
      });
    }, playbackSpeedMs);
    return () => window.clearInterval(timer);
  }, [isPlayingDebug, debugSteps, breakpoints, playbackSpeedMs]);

  const handleEditorMount: OnMount = (editor, monaco) => {
    editorRef.current = editor;
    monacoRef.current = monaco;
    setEditorMounted(true);
    configureLeetCodeMonaco(monaco);

    editor.onMouseDown((e: any) => {
      if (e?.target?.type === monaco.editor.MouseTargetType.GUTTER_GLYPH_MARGIN) {
        const line = e.target.position?.lineNumber;
        if (line) {
          setBreakpoints((prev) =>
            prev.includes(line) ? prev.filter((l) => l !== line) : [...prev, line].sort((a, b) => a - b)
          );
        }
      }
    });
  };

  const jumpToLine = useCallback((line: number) => {
    const editor = editorRef.current;
    if (!editor) return;
    editor.revealLineInCenter(line);
    editor.setPosition({ lineNumber: line, column: 1 });
    editor.focus();
  }, []);

  const runDebugSession = useCallback(
    async (options?: { startPlayback?: boolean; caseIdx?: number }) => {
      if (isDebugging || !code.trim()) return;
      setIsDebugging(true);
      setIsPlayingDebug(false);
      setLeftTab('visualiser');
      setMobilePane('visualiser');

      const targetCase = testCases[options?.caseIdx ?? activeCaseIdx] || testCases[0];
      const traceSource =
        execMode === 'judge' && targetCase
          ? buildWrappedCaseDebugSource(lang, code, problem, targetCase)
          : code;

      try {
        const res = await fetch('/api/debug', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            language: lang,
            code: traceSource,
            stdin: execMode === 'console' ? stdinText : '',
            timeoutMs: 3000,
          }),
        });
        const data: DebugResponse = await res.json();
        const nextSteps = data.steps || [];
        const synErr = data.syntaxError || null;
        const runErr = data.runtimeError || null;

        setDebugSteps(nextSteps);
        setDebugTruncated(Boolean(data.truncated));
        setDebugSyntaxError(synErr);
        setDebugRuntimeError(runErr);
        setDebugDirty(false);
        setEditorMarkers(synErr, runErr);

        if (runErr && nextSteps.length > 0) {
          const errIdx = nextSteps.findIndex((s) => s.error);
          setDebugStepIndex(errIdx >= 0 ? errIdx : 0);
        } else {
          setDebugStepIndex(0);
          if (options?.startPlayback && data.success && nextSteps.length > 1) {
            setIsPlayingDebug(true);
          }
        }

        if (execMode === 'console') {
          setConsoleOutput({
            success: Boolean(data.success),
            output: data.finalOutput || '',
            error: runErr ? `${runErr.type}: ${runErr.message}` : synErr ? synErr.message : null,
            executionTimeMs: data.executionTimeMs || 1,
            memoryUsedMb: data.memoryUsedMb,
          });
        }

        if (data.telemetry) {
          setLatestTelemetry(data.telemetry);
          setPerfOverlayOpen(true);
          setSessionTelemetry((prev) =>
            [
              {
                id: `dbg-${Date.now().toString(36)}`,
                action: 'Debug' as const,
                language: lang,
                verdict: data.success ? 'Trace Ready' : runErr?.type || 'Debug Error',
                telemetry: data.telemetry!,
              },
              ...prev,
            ].slice(0, 20)
          );
        }
      } catch (err: any) {
        setDebugRuntimeError({
          type: 'NetworkError',
          message: err?.message || 'Debug request failed',
          line: 1,
        });
      } finally {
        setIsDebugging(false);
      }
    },
    [isDebugging, code, execMode, testCases, activeCaseIdx, lang, problem, stdinText, setEditorMarkers]
  );

  const runJudgeOrConsole = useCallback(
    async (isSubmit: boolean) => {
      if (isRunning || !code.trim()) return;
      setIsRunning(true);
      setMobilePane('code');
      setBottomCollapsed(false);
      setPerfOverlayOpen(true);

      if (execMode === 'console') {
        setBottomTab('console');
        try {
          const res = await fetch('/api/execute', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              language: lang,
              code,
              stdin: stdinText,
              timeoutMs: 3000,
            }),
          });
          const data = await res.json();
          setConsoleOutput({
            success: Boolean(data.success),
            output: typeof data.output === 'string' ? data.output : '',
            error: typeof data.error === 'string' ? data.error : null,
            executionTimeMs: Number(data.executionTimeMs) || 0,
            memoryUsedMb: data.memoryUsedMb ?? data.telemetry?.memoryUsedMb,
          });
          if (data.telemetry) {
            setLatestTelemetry(data.telemetry);
            setSessionTelemetry((prev) =>
              [
                {
                  id: `exec-${Date.now().toString(36)}`,
                  action: 'Run' as const,
                  language: lang,
                  verdict: data.success ? 'Executed' : 'Error',
                  telemetry: data.telemetry,
                },
                ...prev,
              ].slice(0, 20)
            );
          }
          setStudioHistory((prev) =>
            [
              {
                id: `h-${Date.now().toString(36)}`,
                mode: 'console' as const,
                language: lang,
                code,
                verdict: data.success ? 'Executed' : 'Error',
                runtimeMs: Number(data.executionTimeMs) || 0,
                createdAt: new Date().toISOString(),
              },
              ...prev,
            ].slice(0, 15)
          );
        } catch (err: any) {
          setConsoleOutput({
            success: false,
            output: '',
            error: err?.message || 'Execution failed',
            executionTimeMs: 0,
          });
        } finally {
          setIsRunning(false);
        }
        return;
      }

      // Judge Function mode
      setBottomTab('cases');
      const casesToRun = isSubmit ? [...testCases, ...problem.hiddenTestCases] : testCases;
      try {
        const res = await fetch('/api/judge', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            language: lang,
            code,
            methodName: problem.methodName,
            params: problem.params,
            returnType: problem.returnType,
            unorderedReturn: problem.unorderedReturn,
            testCases: casesToRun,
            timeoutMs: 3000,
          }),
        });
        const data: JudgeVerdictResponse = await res.json();
        setJudgeResult({ ...data, isSubmit });

        if (data.telemetry) {
          setLatestTelemetry(data.telemetry);
          setSessionTelemetry((prev) =>
            [
              {
                id: `j-${Date.now().toString(36)}`,
                action: (isSubmit ? 'Submit' : 'Run') as 'Run' | 'Submit',
                language: lang,
                verdict: data.verdict,
                passedCount: data.passedCount,
                totalCount: data.totalCount,
                telemetry: data.telemetry!,
              },
              ...prev,
            ].slice(0, 20)
          );
        }

        if (data.errorLine && data.errorMessage) {
          if (data.verdict === 'Compile Error') {
            setDebugSyntaxError({ line: data.errorLine, column: 1, message: data.errorMessage });
          } else {
            setDebugRuntimeError({ type: data.verdict, line: data.errorLine, message: data.errorMessage });
          }
        }

        setStudioHistory((prev) =>
          [
            {
              id: `h-${Date.now().toString(36)}`,
              mode: 'judge' as const,
              language: lang,
              code,
              verdict: data.verdict,
              runtimeMs: data.runtimeMs || 0,
              createdAt: new Date().toISOString(),
            },
            ...prev,
          ].slice(0, 15)
        );

        if (isSubmit && data.verdict === 'Accepted') {
          setConfettiTrigger((prev) => prev + 1);
          if (!solvedRandomIds.includes(problem.id)) {
            setSolvedRandomIds((prev) => [...prev, problem.id]);
            if (!problem.isCustom) {
              onRandomSolved?.(problem);
            }
          }
        }
      } catch (err: any) {
        setJudgeResult({
          verdict: 'Runtime Error',
          passedCount: 0,
          totalCount: casesToRun.length,
          runtimeMs: 0,
          cases: [],
          errorLine: 1,
          errorMessage: err?.message || 'Judge request failed',
          isSubmit,
        });
      } finally {
        setIsRunning(false);
      }
    },
    [
      isRunning,
      code,
      execMode,
      lang,
      stdinText,
      testCases,
      problem,
      solvedRandomIds,
      onRandomSolved,
    ]
  );

  const handleAddCustomCase = () => {
    const template = testCases[0];
    const nextCase: LeetCodeTestCase = {
      id: `custom-${Date.now().toString(36)}`,
      label: `Case ${testCases.length + 1}`,
      inputs: (template?.inputs || [{ name: 'nums', value: '[1, 2, 3]' }]).map((inp) => ({
        name: inp.name,
        value: inp.value,
      })),
      expectedDisplay: '',
      hasExpected: false,
    };
    setTestCases((prev) => [...prev, nextCase]);
    setActiveCaseIdx(testCases.length);
  };

  const activeCase = testCases[activeCaseIdx] || testCases[0];
  const monacoLanguage = lang === 'cpp' ? 'cpp' : lang;
  const activeStep = debugSteps[debugStepIndex] || null;
  const isCurrentSolved = solvedRandomIds.includes(problem.id);

  const difficultyColor =
    problem.difficulty === 'easy'
      ? 'text-emerald-400'
      : problem.difficulty === 'medium'
      ? 'text-amber-400'
      : 'text-rose-400';

  const renderedTraceRows = useMemo(() => debugSteps.slice(0, 150), [debugSteps]);

  return (
    <div className="min-h-dvh lg:h-dvh bg-[#0a0a0a] text-neutral-100 flex flex-col lg:overflow-hidden overflow-x-clip">
      <ConfettiBurst triggerKey={confettiTrigger} resetKey={problem.id} />

      {/* Studio Top Bar */}
      <header className="min-h-[52px] py-2 lg:py-0 lg:h-13 shrink-0 bg-[#111113] border-b border-neutral-800/80 px-3 sm:px-4 flex flex-wrap lg:flex-nowrap items-center justify-between gap-2 lg:gap-3">
        <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 order-1">
          <button
            type="button"
            onClick={onOpenProblems}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-neutral-800 bg-[#0c0c0e] hover:border-neutral-700 text-xs text-neutral-300 hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Explorer</span>
          </button>

          <button
            type="button"
            onClick={onGoHome}
            className="text-sm font-bold tracking-tight text-white hover:text-emerald-400 transition-colors whitespace-nowrap shrink-0"
          >
            PolyglotMesh
          </button>

          <span className="text-neutral-700 hidden md:inline" aria-hidden="true">/</span>
          <span className="text-xs font-medium text-neutral-300 hidden md:inline whitespace-nowrap">
            Playground &amp; Random Studio
          </span>

          {/* Topic & Difficulty Generator Controls (Desktop) */}
          <div className="hidden lg:flex items-center gap-1.5 ml-2">
            <select
              aria-label="Random topic filter"
              value={topicFilter}
              onChange={(e) => setTopicFilter(e.target.value as RandomTopicFilter)}
              className="bg-[#0c0c0e] border border-neutral-800 rounded-md px-2 py-1 text-xs text-neutral-200 focus:outline-none focus:border-emerald-500 cursor-pointer"
            >
              {RANDOM_TOPICS.map((t) => (
                <option key={t} value={t}>
                  {t === 'All' ? 'All Topics' : t}
                </option>
              ))}
            </select>

            <select
              aria-label="Random difficulty filter"
              value={difficultyFilter}
              onChange={(e) => setDifficultyFilter(e.target.value as RandomDifficultyFilter)}
              className="bg-[#0c0c0e] border border-neutral-800 rounded-md px-2 py-1 text-xs text-neutral-200 focus:outline-none focus:border-emerald-500 cursor-pointer"
            >
              <option value="all">Any Level</option>
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </div>
        </div>

        {/* Center Action Cluster */}
        <div className="flex items-center gap-1.5 w-full lg:w-auto order-3 lg:order-2 overflow-x-auto no-scrollbar pt-1 lg:pt-0 border-t border-neutral-800/60 lg:border-t-0 shrink-0">
          <button
            type="button"
            onClick={handleRollRandom}
            title="Generate a random algorithmic problem not in the 154 list"
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg border border-neutral-700 bg-[#17171b] hover:bg-neutral-800 text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0"
          >
            <Shuffle className="w-3.5 h-3.5 text-emerald-400" />
            <span>Roll Random</span>
          </button>

          <button
            type="button"
            onClick={handleStartCustom}
            title="Start a blank/stdin freestyle scratchpad"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-neutral-800 bg-[#0d0d10] hover:border-neutral-700 text-xs text-neutral-300 hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            <Edit3 className="w-3.5 h-3.5 text-sky-400" />
            <span className="hidden sm:inline">Scratchpad</span>
          </button>

          <button
            type="button"
            onClick={() => runDebugSession({ startPlayback: true })}
            disabled={isDebugging}
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 text-xs font-medium text-amber-300 transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            {isDebugging ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Eye className="w-3.5 h-3.5" />}
            <span>Visualise</span>
          </button>

          <button
            type="button"
            onClick={() => runDebugSession({ startPlayback: false })}
            disabled={isDebugging}
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg border border-neutral-700 bg-[#17171b] hover:bg-neutral-800 text-xs font-medium text-neutral-200 transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            <Bug className="w-3.5 h-3.5 text-amber-400" />
            <span>Debug</span>
          </button>

          <button
            type="button"
            onClick={() => runJudgeOrConsole(false)}
            disabled={isRunning}
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg border border-neutral-700 bg-[#17171b] hover:bg-neutral-800 text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            {isRunning ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5 fill-current text-emerald-400" />}
            <span>Run</span>
          </button>

          {execMode === 'judge' && (
            <button
              type="button"
              onClick={() => runJudgeOrConsole(true)}
              disabled={isRunning}
              className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-neutral-950 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Submit</span>
            </button>
          )}
        </div>

        {/* Right Profile & Telemetry Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 order-2 lg:order-3">
          {onOpenCommandPalette && (
            <button
              type="button"
              onClick={onOpenCommandPalette}
              title="Command Palette (Ctrl/Cmd + K)"
              className="hidden xl:inline-flex px-2 py-1 rounded border border-neutral-800 bg-[#0d0d10] hover:border-neutral-700 text-[11px] font-mono text-neutral-400 hover:text-white transition-colors"
            >
              ⌘K
            </button>
          )}
          <DailyStreakCounter streak={resolvedStreak} />
          <CoinBalanceButton
            coinState={resolvedCoins}
            onClaimDaily={onClaimDailyLogin}
            onOpenLeaderboard={onOpenLeaderboard}
            onOpenProfile={onOpenProfile}
          />
        </div>
      </header>

      {/* Mobile Studio Pane Switcher (< lg) */}
      <div className="lg:hidden grid grid-cols-3 border-b border-neutral-800/80 bg-[#101014] shrink-0">
        <button
          type="button"
          onClick={() => {
            setMobilePane('prompt');
            setLeftTab('prompt');
          }}
          className={`min-h-[42px] px-2 text-xs font-semibold border-b-2 transition-colors ${
            mobilePane === 'prompt'
              ? 'border-emerald-400 text-white bg-neutral-900/60'
              : 'border-transparent text-neutral-400 hover:text-neutral-200'
          }`}
        >
          Prompt
        </button>
        <button
          type="button"
          onClick={() => setMobilePane('code')}
          className={`min-h-[42px] px-2 text-xs font-semibold border-b-2 transition-colors ${
            mobilePane === 'code'
              ? 'border-emerald-400 text-white bg-neutral-900/60'
              : 'border-transparent text-neutral-400 hover:text-neutral-200'
          }`}
        >
          Code &amp; Console
        </button>
        <button
          type="button"
          onClick={() => {
            setMobilePane('visualiser');
            if (leftTab === 'prompt') setLeftTab('visualiser');
          }}
          className={`min-h-[42px] px-2 text-xs font-semibold border-b-2 transition-colors ${
            mobilePane === 'visualiser'
              ? 'border-amber-400 text-amber-300 bg-neutral-900/60'
              : 'border-transparent text-neutral-400 hover:text-neutral-200'
          }`}
        >
          Visualise &amp; Trace
        </button>
      </div>

      {/* Main Split Body */}
      <div className="flex-1 min-h-0 flex flex-col lg:grid lg:grid-cols-12">
        {/* Left Pane: Problem Prompt, Live Visualiser & Debugger Trace */}
        <section
          className={`${
            mobilePane === 'code' ? 'hidden lg:flex' : 'flex'
          } lg:col-span-5 border-b lg:border-b-0 lg:border-r border-neutral-800/80 flex-col min-h-0 bg-[#0d0d10]`}
        >
          {/* Left Tab Strip */}
          <div className="h-10 shrink-0 px-3 border-b border-neutral-800/80 bg-[#111114] flex items-center justify-between gap-2 overflow-x-auto no-scrollbar">
            <div className="flex items-center gap-1 min-w-0" role="tablist" aria-label="Studio left panel views">
              <button
                type="button"
                role="tab"
                aria-selected={leftTab === 'prompt'}
                onClick={() => {
                  setLeftTab('prompt');
                  setMobilePane('prompt');
                }}
                className={`px-2.5 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap ${
                  leftTab === 'prompt'
                    ? 'bg-neutral-800 text-white'
                    : 'text-neutral-400 hover:text-neutral-200'
                }`}
              >
                {problem.isCustom && execMode === 'console' ? 'Playground' : 'Problem'}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={leftTab === 'visualiser'}
                onClick={() => {
                  setLeftTab('visualiser');
                  setMobilePane('visualiser');
                }}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap ${
                  leftTab === 'visualiser'
                    ? 'bg-neutral-800 text-white'
                    : 'text-neutral-400 hover:text-neutral-200'
                }`}
              >
                <Eye className="w-3.5 h-3.5 text-amber-400" />
                <span>Visualise &amp; Memory</span>
                {debugSteps.length > 0 && (
                  <span className="font-mono text-[10px] text-neutral-400 tabular-nums">
                    ({debugSteps.length})
                  </span>
                )}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={leftTab === 'trace'}
                onClick={() => {
                  setLeftTab('trace');
                  setMobilePane('visualiser');
                }}
                className={`px-2.5 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap ${
                  leftTab === 'trace'
                    ? 'bg-neutral-800 text-white'
                    : 'text-neutral-400 hover:text-neutral-200'
                }`}
              >
                Step Trace
              </button>
            </div>

            <div className="text-[11px] font-mono text-neutral-500 tabular-nums whitespace-nowrap">
              {breakpoints.length > 0 ? `${breakpoints.length} BP` : 'Gutter click = BP'}
            </div>
          </div>

          {/* Left Pane Scrollable Body */}
          <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-5">
            {leftTab === 'prompt' && (
              <div className="space-y-5">
                {/* Mobile Topic & Difficulty Generator Controls (< lg) */}
                <div className="lg:hidden grid grid-cols-2 gap-2">
                  <select
                    aria-label="Mobile random topic filter"
                    value={topicFilter}
                    onChange={(e) => setTopicFilter(e.target.value as RandomTopicFilter)}
                    className="w-full min-h-[38px] bg-[#121216] border border-neutral-800 rounded-md px-2.5 py-1.5 text-xs text-neutral-200 focus:outline-none focus:border-emerald-500 cursor-pointer"
                  >
                    {RANDOM_TOPICS.map((t) => (
                      <option key={t} value={t}>
                        {t === 'All' ? 'All Topics' : t}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="Mobile random difficulty filter"
                    value={difficultyFilter}
                    onChange={(e) => setDifficultyFilter(e.target.value as RandomDifficultyFilter)}
                    className="w-full min-h-[38px] bg-[#121216] border border-neutral-800 rounded-md px-2.5 py-1.5 text-xs text-neutral-200 focus:outline-none focus:border-emerald-500 cursor-pointer"
                  >
                    <option value="all">Any Level</option>
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </select>
                </div>

                {/* Quick Playground Templates (Hello World, Stdin I/O, Array Visualiser, Recursion Stack, Blank) */}
                {(execMode === 'console' || problem.isCustom) && (
                  <div className="space-y-2">
                    <div className="text-[11px] font-medium text-neutral-400">
                      Quick Playground Templates
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {PLAYGROUND_PRESETS.map((preset) => {
                        const active = activePreset === preset.id;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => handleSelectPreset(preset.id)}
                            title={preset.tagline}
                            className={`px-2.5 py-1 rounded-md border text-xs font-medium transition-colors whitespace-nowrap ${
                              active
                                ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                                : 'border-neutral-800 bg-[#121216] text-neutral-300 hover:border-neutral-700 hover:text-white'
                            }`}
                          >
                            {preset.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Title + Clean Unboxed Metadata */}
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-3">
                    {problem.isCustom ? (
                      <input
                        type="text"
                        value={problem.title}
                        onChange={(e) => setProblem((p) => ({ ...p, title: e.target.value }))}
                        aria-label="Scratchpad title"
                        className="w-full bg-[#121216] border border-neutral-800 rounded-lg px-3 py-1.5 text-base font-bold text-white focus:outline-none focus:border-emerald-500"
                      />
                    ) : (
                      <h1 className="text-xl font-bold tracking-tight text-white">
                        {problem.title}
                      </h1>
                    )}
                    {isCurrentSolved && (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400 shrink-0">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Solved
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-400">
                    {problem.isCustom ? (
                      <>
                        <span className="text-emerald-400 font-medium">Open Playground</span>
                        <span aria-hidden="true">·</span>
                        <span>Not in 154 list</span>
                        <span aria-hidden="true">·</span>
                        <span>6 Languages</span>
                      </>
                    ) : (
                      <>
                        <span className={`font-medium capitalize ${difficultyColor}`}>{problem.difficulty}</span>
                        <span aria-hidden="true">·</span>
                        <span>{problem.topic}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono text-neutral-500 tabular-nums">Seed #{problem.seed}</span>
                        <span aria-hidden="true">·</span>
                        <span>6 Languages</span>
                      </>
                    )}
                  </div>
                </div>

                {/* Problem Statement / Scratchpad Notes */}
                {problem.isCustom ? (
                  <div className="space-y-2">
                    <label className="block text-xs font-medium text-neutral-400">
                      Notes or Paste Any Random Problem Statement
                    </label>
                    <textarea
                      rows={4}
                      value={problem.description}
                      onChange={(e) => setProblem((p) => ({ ...p, description: e.target.value }))}
                      className="w-full bg-[#121216] border border-neutral-800 rounded-lg p-3 text-xs text-neutral-200 leading-relaxed focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                ) : (
                  <p className="text-sm text-neutral-300 leading-relaxed whitespace-pre-line">
                    {problem.description}
                  </p>
                )}

                {/* Quick Stdin Editor in Playground Console Mode */}
                {execMode === 'console' && (
                  <div className="space-y-2 pt-2 border-t border-neutral-800/80">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-neutral-300">Custom Stdin Input</span>
                      {stdinText && (
                        <button
                          type="button"
                          onClick={() => setStdinText('')}
                          className="text-[11px] text-neutral-500 hover:text-neutral-300"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                    <textarea
                      rows={3}
                      value={stdinText}
                      onChange={(e) => setStdinText(e.target.value)}
                      placeholder="Optional stdin lines (for input(), readline(), Scanner, scanf, cin)..."
                      className="w-full bg-[#121216] border border-neutral-800 rounded-lg p-2.5 font-mono text-xs text-neutral-100 focus:outline-none focus:border-emerald-500 resize-y"
                    />
                  </div>
                )}

                {/* Randomized Examples (Shown for generated problems or Judge mode) */}
                {(!problem.isCustom || execMode === 'judge') && (
                  <div className="space-y-3">
                    <div className="text-xs font-semibold text-neutral-300">
                      Randomized Examples ({testCases.length})
                    </div>
                    <div className="space-y-2.5">
                      {testCases.map((tc, idx) => (
                        <div
                          key={tc.id}
                          className="rounded-lg border border-neutral-800/80 bg-[#111115] p-3 space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-medium text-neutral-300">{tc.label}</span>
                            <button
                              type="button"
                              onClick={() => {
                                setActiveCaseIdx(idx);
                                runDebugSession({ startPlayback: true, caseIdx: idx });
                              }}
                              className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-300 hover:text-amber-200 transition-colors"
                            >
                              <Bug className="w-3 h-3" />
                              <span>Debug Case</span>
                            </button>
                          </div>
                          <div className="font-mono text-xs text-neutral-300 space-y-1">
                            <div>
                              <span className="text-neutral-500">Input: </span>
                              {tc.inputs.map((inp) => `${inp.name} = ${inp.value}`).join(', ')}
                            </div>
                            {tc.hasExpected && (
                              <div>
                                <span className="text-neutral-500">Expected: </span>
                                <span className="text-emerald-400">{tc.expectedDisplay}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Constraints */}
                {problem.constraints.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-neutral-800/80">
                    <div className="text-xs font-semibold text-neutral-300">Capabilities &amp; Constraints</div>
                    <ul className="space-y-1 text-xs font-mono text-neutral-400">
                      {problem.constraints.map((c, i) => (
                        <li key={i}>· {c}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Hints Accordion */}
                {problem.hints.length > 0 && (
                  <div className="pt-2 border-t border-neutral-800/80 space-y-2">
                    <button
                      type="button"
                      onClick={() => setHintsOpen((o) => !o)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-300 hover:text-white transition-colors"
                    >
                      <Lightbulb className="w-3.5 h-3.5 text-amber-400" />
                      <span>{hintsOpen ? 'Hide Tips' : `Show Tips (${problem.hints.length})`}</span>
                      {hintsOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>
                    {hintsOpen && (
                      <ul className="space-y-1.5 text-xs text-neutral-400 pl-5 list-disc">
                        {problem.hints.map((h, idx) => (
                          <li key={idx}>{h}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            )}

            {leftTab === 'visualiser' && (
              <div className="space-y-4 flex flex-col">
                {/* Playback + Speed Bar */}
                {debugSteps.length > 0 && (
                  <div className="rounded-xl border border-neutral-800 bg-[#111114] p-3 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <PlaybackBar
                        currentIndex={debugStepIndex}
                        totalSteps={debugSteps.length}
                        isPlaying={isPlayingDebug}
                        onTogglePlay={() => setIsPlayingDebug((p) => !p)}
                        onFirst={() => {
                          setIsPlayingDebug(false);
                          setDebugStepIndex(0);
                        }}
                        onPrev={() => {
                          setIsPlayingDebug(false);
                          setDebugStepIndex((i) => Math.max(0, i - 1));
                        }}
                        onNext={() => {
                          setIsPlayingDebug(false);
                          setDebugStepIndex((i) => Math.min(debugSteps.length - 1, i + 1));
                        }}
                        onLast={() => {
                          setIsPlayingDebug(false);
                          setDebugStepIndex(Math.max(0, debugSteps.length - 1));
                        }}
                        compact
                      />

                      <div className="flex items-center gap-1 text-[11px] font-mono">
                        {[
                          { label: '0.5x', ms: 1200 },
                          { label: '1x', ms: 650 },
                          { label: '2x', ms: 280 },
                        ].map((sp) => (
                          <button
                            key={sp.label}
                            type="button"
                            onClick={() => setPlaybackSpeedMs(sp.ms)}
                            className={`px-2 py-1 rounded border transition-colors ${
                              playbackSpeedMs === sp.ms
                                ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
                                : 'border-neutral-800 bg-neutral-900 text-neutral-400 hover:text-white'
                            }`}
                          >
                            {sp.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Timeline Scrubber */}
                    <input
                      type="range"
                      aria-label="Debug step timeline"
                      min={0}
                      max={Math.max(0, debugSteps.length - 1)}
                      value={debugStepIndex}
                      onChange={(e) => {
                        setIsPlayingDebug(false);
                        setDebugStepIndex(Number(e.target.value));
                      }}
                      className="w-full accent-emerald-400 cursor-pointer"
                    />

                    {activeStep && (
                      <div className="flex items-center justify-between gap-2 text-xs font-mono text-neutral-300">
                        <span className="truncate">{activeStep.caption}</span>
                        <button
                          type="button"
                          onClick={() => jumpToLine(activeStep.line)}
                          className="text-emerald-400 hover:text-emerald-300 whitespace-nowrap shrink-0"
                        >
                          Line {activeStep.line}
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Visual Data Structures Canvas */}
                <RandomAlgorithmVisualStage
                  steps={debugSteps}
                  stepIndex={debugStepIndex}
                  watchedVars={watchedVars}
                  onToggleWatchVar={(v) =>
                    setWatchedVars((prev) =>
                      prev.includes(v) ? prev.filter((x) => x !== v) : [...prev, v]
                    )
                  }
                  visualFocusHint={problem.visualFocusHint}
                />

                {/* Full Live Memory & Call Stack Inspector */}
                <div className="rounded-xl border border-neutral-800 bg-[#0b0b0e] overflow-hidden flex flex-col">
                  <LiveMemoryVisualiser
                    steps={debugSteps}
                    stepIndex={debugStepIndex}
                    syntaxError={debugSyntaxError}
                    runtimeError={debugRuntimeError}
                    isDebugging={isDebugging}
                    truncated={debugTruncated}
                    onJumpToLine={jumpToLine}
                    compact
                  />
                </div>
              </div>
            )}

            {leftTab === 'trace' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-semibold text-white">Execution Step Trace</h2>
                    <p className="text-xs text-neutral-500">
                      Click any step row to jump the debugger and editor highlight to that exact frame.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => runDebugSession({ startPlayback: false })}
                    className="px-2.5 py-1 rounded border border-neutral-700 bg-[#17171b] hover:bg-neutral-800 text-xs text-neutral-200 whitespace-nowrap shrink-0"
                  >
                    Refresh Trace
                  </button>
                </div>

                {renderedTraceRows.length === 0 ? (
                  <div className="rounded-lg border border-neutral-800 bg-[#111114] p-6 text-center text-xs text-neutral-500">
                    No debug steps recorded yet. Click <span className="text-amber-300">Debug</span> or{' '}
                    <span className="text-amber-300">Visualise</span> to record execution frames across{' '}
                    {LANGUAGE_LABELS[lang]}.
                  </div>
                ) : (
                  <div className="rounded-lg border border-neutral-800 overflow-hidden">
                    <table className="w-full text-left border-collapse text-xs font-mono tabular-nums">
                      <thead className="bg-[#111115] border-b border-neutral-800 text-neutral-400">
                        <tr>
                          <th className="py-2 px-2.5">#</th>
                          <th className="py-2 px-2.5">Line</th>
                          <th className="py-2 px-2.5">Scope</th>
                          <th className="py-2 px-2.5">Variables</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-800/70">
                        {renderedTraceRows.map((st, idx) => {
                          const isCurrent = idx === debugStepIndex;
                          const isBp = breakpoints.includes(st.line);
                          const varText = Object.entries(st.locals || {})
                            .slice(0, 4)
                            .map(([k, v]) => `${k}=${JSON.stringify(v)}`)
                            .join(', ');
                          return (
                            <tr
                              key={st.step}
                              onClick={() => {
                                setIsPlayingDebug(false);
                                setDebugStepIndex(idx);
                                setLeftTab('visualiser');
                                jumpToLine(st.line);
                              }}
                              className={`cursor-pointer transition-colors ${
                                isCurrent
                                  ? 'bg-emerald-500/15 text-white'
                                  : 'hover:bg-neutral-900 text-neutral-300'
                              }`}
                            >
                              <td className="py-1.5 px-2.5 text-neutral-500">{st.step}</td>
                              <td className="py-1.5 px-2.5 whitespace-nowrap">
                                L{st.line}
                                {isBp && <span className="ml-1 text-rose-400">●</span>}
                              </td>
                              <td className="py-1.5 px-2.5 text-amber-300/90 truncate max-w-[100px]">
                                {st.functionName}
                              </td>
                              <td className="py-1.5 px-2.5 text-neutral-400 truncate max-w-[200px]">
                                {varText || st.caption}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Right Pane: All-6-Language Monaco Editor + Test/Console/Telemetry Drawer */}
        <section
          className={`${
            mobilePane === 'code' ? 'flex' : 'hidden lg:flex'
          } lg:col-span-7 flex-col min-h-0 bg-[#0a0a0d]`}
        >
          {/* Editor Toolbar */}
          <div className="min-h-[40px] py-1.5 lg:py-0 lg:h-10 shrink-0 px-3 border-b border-neutral-800/80 bg-[#111114] flex flex-wrap lg:flex-nowrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar max-w-full">
              {/* All 6 Languages Selector */}
              <div className="flex items-center gap-1" role="group" aria-label="Language switcher">
                <Code2 className="w-3.5 h-3.5 text-emerald-400 mr-1 shrink-0" />
                {ALL_SOLVER_LANGUAGES.map((l) => (
                  <button
                    key={l}
                    type="button"
                    onClick={() => {
                      setLang(l);
                      setDebugSteps([]);
                      setDebugStepIndex(0);
                      setDebugDirty(true);
                    }}
                    className={`px-2 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      lang === l
                        ? 'bg-emerald-400 text-neutral-950 font-semibold'
                        : 'text-neutral-400 hover:text-white hover:bg-neutral-800/70'
                    }`}
                  >
                    {LANGUAGE_LABELS[l]}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {/* Execution Mode Switch: Playground main() vs Judge Function */}
              <div className="inline-flex items-center rounded-md border border-neutral-800 bg-[#0b0b0e] p-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setExecMode('console');
                    setBottomTab('console');
                    setDebugDirty(true);
                  }}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium transition-colors whitespace-nowrap ${
                    execMode === 'console' ? 'bg-neutral-800 text-white' : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  <TerminalSquare className="w-3 h-3 text-emerald-400" />
                  <span>Playground main()</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setExecMode('judge');
                    setBottomTab('cases');
                    setDebugDirty(true);
                  }}
                  className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors whitespace-nowrap ${
                    execMode === 'judge' ? 'bg-neutral-800 text-white' : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  Judge Fn
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setCode(activeStarter);
                  setDebugSteps([]);
                  setJudgeResult(null);
                  setConsoleOutput(null);
                }}
                title="Reset starter template"
                className="p-1.5 rounded border border-neutral-800 text-neutral-400 hover:text-white hover:border-neutral-700 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setSettingsOpen((o) => !o)}
                  title="Editor settings"
                  className="p-1.5 rounded border border-neutral-800 text-neutral-400 hover:text-white hover:border-neutral-700 transition-colors"
                >
                  <Settings2 className="w-3.5 h-3.5" />
                </button>
                {settingsOpen && (
                  <div className="absolute right-0 mt-1.5 w-52 rounded-lg border border-neutral-800 bg-[#141418] p-3 shadow-xl z-30 space-y-2.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-neutral-400">Font Size</span>
                      <select
                        value={fontSize}
                        onChange={(e) => setFontSize(Number(e.target.value))}
                        className="bg-[#0b0b0e] border border-neutral-800 rounded px-2 py-0.5 text-neutral-200"
                      >
                        {[12, 13, 14, 15, 16].map((sz) => (
                          <option key={sz} value={sz}>{sz}px</option>
                        ))}
                      </select>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-neutral-400">Tab Size</span>
                      <button
                        type="button"
                        onClick={() => setTabSize((t) => (t === 4 ? 2 : 4))}
                        className="px-2 py-0.5 rounded border border-neutral-800 bg-[#0b0b0e] text-neutral-200"
                      >
                        {tabSize} spaces
                      </button>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-neutral-400">Word Wrap</span>
                      <button
                        type="button"
                        onClick={() => setWordWrap((w) => (w === 'off' ? 'on' : 'off'))}
                        className="px-2 py-0.5 rounded border border-neutral-800 bg-[#0b0b0e] text-neutral-200"
                      >
                        {wordWrap === 'on' ? 'On' : 'Off'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Monaco Editor Canvas */}
          <div className="h-[44dvh] min-h-[250px] lg:h-auto lg:flex-1 lg:min-h-[240px] relative">
            <Editor
              height="100%"
              language={monacoLanguage}
              value={code}
              theme="vs-dark"
              onChange={(val) => setCode(val ?? '')}
              onMount={handleEditorMount}
              options={{
                fontSize,
                tabSize,
                wordWrap,
                minimap: { enabled: false },
                glyphMargin: true,
                lineNumbersMinChars: 3,
                scrollBeyondLastLine: false,
                smoothScrolling: true,
                automaticLayout: true,
                padding: { top: 12, bottom: 12 },
              }}
            />

            <PerformanceMonitorOverlay
              isOpen={perfOverlayOpen}
              isMinimized={perfMinimized}
              isRunning={isRunning}
              isDebugging={isDebugging}
              language={lang}
              telemetry={latestTelemetry}
              verdict={judgeResult?.verdict ?? null}
              passedCount={judgeResult?.passedCount}
              totalCount={judgeResult?.totalCount}
              errorMessage={judgeResult?.errorMessage ?? debugRuntimeError?.message ?? null}
              history={sessionTelemetry}
              onToggleMinimize={() => setPerfMinimized((m) => !m)}
              onClose={() => setPerfOverlayOpen(false)}
              onInspectFullReport={() => {
                setPerfOverlayOpen(false);
                setBottomTab('telemetry');
                setBottomCollapsed(false);
              }}
            />
          </div>

          {/* Bottom Console / Cases / Telemetry Drawer */}
          <div
            className={`shrink-0 border-t border-neutral-800 bg-[#0d0d11] flex flex-col ${
              bottomCollapsed ? 'h-10' : 'min-h-[240px] lg:h-[260px]'
            }`}
          >
            <div className="h-10 px-3 border-b border-neutral-800/80 bg-[#111114] flex items-center justify-between gap-2">
              <div className="flex items-center gap-1 overflow-x-auto no-scrollbar min-w-0" role="tablist" aria-label="Studio output tabs">
                <button
                  type="button"
                  role="tab"
                  aria-selected={bottomTab === 'cases'}
                  onClick={() => {
                    setBottomTab('cases');
                    setBottomCollapsed(false);
                  }}
                  className={`px-2.5 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap ${
                    bottomTab === 'cases' ? 'bg-neutral-800 text-white' : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  Cases &amp; Verdict
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={bottomTab === 'console'}
                  onClick={() => {
                    setBottomTab('console');
                    setBottomCollapsed(false);
                  }}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap ${
                    bottomTab === 'console' ? 'bg-neutral-800 text-white' : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  <AlignLeft className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Stdin &amp; Console</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={bottomTab === 'telemetry'}
                  onClick={() => {
                    setBottomTab('telemetry');
                    setBottomCollapsed(false);
                  }}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap ${
                    bottomTab === 'telemetry' ? 'bg-neutral-800 text-white' : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  <Activity className="w-3.5 h-3.5 text-sky-400" />
                  <span>Telemetry</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={bottomTab === 'history'}
                  onClick={() => {
                    setBottomTab('history');
                    setBottomCollapsed(false);
                  }}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap ${
                    bottomTab === 'history' ? 'bg-neutral-800 text-white' : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  <History className="w-3.5 h-3.5 text-neutral-400" />
                  <span>History ({studioHistory.length})</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setBottomCollapsed((c) => !c)}
                aria-label={bottomCollapsed ? 'Expand console drawer' : 'Collapse console drawer'}
                className="p-1 rounded text-neutral-400 hover:text-white transition-colors"
              >
                {bottomCollapsed ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
            </div>

            {!bottomCollapsed && (
              <div className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-3">
                {bottomTab === 'cases' && (
                  <div className="space-y-3">
                    {judgeResult && (
                      <div
                        className={`rounded-lg border p-3 flex flex-wrap items-center justify-between gap-2 text-xs ${
                          judgeResult.verdict === 'Accepted'
                            ? 'border-emerald-500/40 bg-emerald-950/20 text-emerald-300'
                            : 'border-rose-500/40 bg-rose-950/20 text-rose-300'
                        }`}
                      >
                        <div className="flex items-center gap-2 font-semibold">
                          {judgeResult.verdict === 'Accepted' ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                          ) : (
                            <XCircle className="w-4 h-4 text-rose-400" />
                          )}
                          <span>{judgeResult.verdict}</span>
                          <span className="font-mono tabular-nums font-normal text-neutral-300">
                            · {judgeResult.passedCount}/{judgeResult.totalCount} cases passed
                          </span>
                        </div>
                        <div className="font-mono text-[11px] text-neutral-400 tabular-nums">
                          {judgeResult.runtimeMs} ms
                          {judgeResult.memoryUsedMb ? ` · ${judgeResult.memoryUsedMb} MB` : ''}
                          {judgeResult.complexity ? ` · ${judgeResult.complexity.time}` : ''}
                        </div>
                      </div>
                    )}

                    {judgeResult?.errorMessage && (
                      <pre className="rounded-lg border border-rose-500/40 bg-rose-950/20 p-2.5 font-mono text-xs text-rose-200 whitespace-pre-wrap">
                        {judgeResult.errorMessage}
                      </pre>
                    )}

                    {/* Case Selector Tabs */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      {testCases.map((tc, idx) => {
                        const resCase = judgeResult?.cases?.[idx];
                        return (
                          <div key={tc.id} className="inline-flex items-center">
                            <button
                              type="button"
                              onClick={() => setActiveCaseIdx(idx)}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-medium transition-colors ${
                                activeCaseIdx === idx
                                  ? 'border-neutral-600 bg-neutral-800 text-white'
                                  : 'border-neutral-800 bg-[#121216] text-neutral-400 hover:text-white'
                              }`}
                            >
                              {resCase && (
                                <span className={resCase.passed ? 'text-emerald-400' : 'text-rose-400'}>
                                  {resCase.passed ? '✓' : '×'}
                                </span>
                              )}
                              <span>{tc.label}</span>
                            </button>
                            {testCases.length > 1 && tc.id.startsWith('custom-') && (
                              <button
                                type="button"
                                onClick={() => {
                                  setTestCases((prev) => prev.filter((c) => c.id !== tc.id));
                                  setActiveCaseIdx(0);
                                }}
                                aria-label="Remove custom test case"
                                className="ml-1 text-neutral-500 hover:text-rose-400"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        );
                      })}

                      <button
                        type="button"
                        onClick={handleAddCustomCase}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-dashed border-neutral-700 text-xs text-neutral-400 hover:text-white hover:border-neutral-600 transition-colors"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Add Case</span>
                      </button>
                    </div>

                    {/* Editable Inputs for Active Case */}
                    {activeCase && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div className="space-y-2">
                          {activeCase.inputs.map((inp, inpIdx) => (
                            <div key={inp.name} className="space-y-1">
                              <label className="block font-mono text-[11px] text-neutral-400">
                                {inp.name} =
                              </label>
                              <input
                                type="text"
                                value={inp.value}
                                onChange={(e) => {
                                  const nextVal = e.target.value;
                                  setTestCases((prev) =>
                                    prev.map((c, ci) =>
                                      ci === activeCaseIdx
                                        ? {
                                            ...c,
                                            inputs: c.inputs.map((p, pi) =>
                                              pi === inpIdx ? { ...p, value: nextVal } : p
                                            ),
                                          }
                                        : c
                                    )
                                  );
                                }}
                                className="w-full bg-[#121216] border border-neutral-800 rounded-md px-2.5 py-1.5 font-mono text-xs text-neutral-100 focus:outline-none focus:border-emerald-500"
                              />
                            </div>
                          ))}
                        </div>

                        <div className="space-y-2 font-mono text-xs">
                          {judgeResult?.cases?.[activeCaseIdx] ? (
                            <div className="rounded-md border border-neutral-800 bg-[#121216] p-2.5 space-y-1.5">
                              <div>
                                <span className="text-neutral-500">Actual: </span>
                                <span
                                  className={
                                    judgeResult.cases[activeCaseIdx].passed
                                      ? 'text-emerald-400'
                                      : 'text-rose-400'
                                  }
                                >
                                  {judgeResult.cases[activeCaseIdx].actualOutput || '(none)'}
                                </span>
                              </div>
                              <div>
                                <span className="text-neutral-500">Expected: </span>
                                <span className="text-neutral-200">
                                  {judgeResult.cases[activeCaseIdx].expectedOutput}
                                </span>
                              </div>
                              {judgeResult.cases[activeCaseIdx].stdout && (
                                <div className="pt-1 border-t border-neutral-800 text-neutral-400 whitespace-pre-wrap">
                                  stdout: {judgeResult.cases[activeCaseIdx].stdout}
                                </div>
                              )}
                            </div>
                          ) : (
                            <div className="rounded-md border border-neutral-800 bg-[#121216] p-2.5 text-neutral-400">
                              Expected:{' '}
                              <span className="text-emerald-400">
                                {activeCase.hasExpected ? activeCase.expectedDisplay : '(custom input)'}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {bottomTab === 'console' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 h-full">
                    <div className="space-y-1.5 flex flex-col">
                      <div className="flex items-center justify-between text-xs text-neutral-400">
                        <span className="font-medium">Standard Input (stdin)</span>
                        <button
                          type="button"
                          onClick={() => setStdinText('')}
                          className="text-[11px] text-neutral-500 hover:text-neutral-300"
                        >
                          Clear
                        </button>
                      </div>
                      <textarea
                        rows={5}
                        value={stdinText}
                        onChange={(e) => setStdinText(e.target.value)}
                        placeholder="Enter stdin lines for Scanner / cin / scanf / input() / readline()..."
                        className="flex-1 w-full bg-[#121216] border border-neutral-800 rounded-lg p-2.5 font-mono text-xs text-neutral-100 focus:outline-none focus:border-emerald-500 resize-none"
                      />
                    </div>

                    <div className="space-y-1.5 flex flex-col">
                      <div className="flex items-center justify-between text-xs text-neutral-400">
                        <span className="font-medium">Program Output (stdout / stderr)</span>
                        {consoleOutput && (
                          <span className="font-mono text-[11px] tabular-nums text-neutral-500">
                            {consoleOutput.executionTimeMs} ms
                            {consoleOutput.memoryUsedMb ? ` · ${consoleOutput.memoryUsedMb} MB` : ''}
                          </span>
                        )}
                      </div>
                      <div className="flex-1 rounded-lg border border-neutral-800 bg-[#121216] p-2.5 font-mono text-xs overflow-auto">
                        {consoleOutput ? (
                          <>
                            {consoleOutput.output && (
                              <pre className="text-neutral-200 whitespace-pre-wrap">{consoleOutput.output}</pre>
                            )}
                            {consoleOutput.error && (
                              <pre className="text-rose-300 whitespace-pre-wrap mt-1">{consoleOutput.error}</pre>
                            )}
                          </>
                        ) : (
                          <span className="text-neutral-500">
                            Switch to Console main() mode (or click Run / Debug) to execute with custom stdin.
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {bottomTab === 'telemetry' && (
                  <ExecutionMetricsTracker
                    telemetry={latestTelemetry}
                    complexity={judgeResult?.complexity}
                    history={sessionTelemetry}
                    isRunning={isRunning || isDebugging}
                  />
                )}

                {bottomTab === 'history' && (
                  <div className="space-y-2">
                    {studioHistory.length === 0 ? (
                      <div className="text-xs text-neutral-500 py-4 text-center">
                        Run, submit, or debug code to build studio snapshots here.
                      </div>
                    ) : (
                      studioHistory.map((item) => (
                        <div
                          key={item.id}
                          className="rounded-lg border border-neutral-800 bg-[#121216] px-3 py-2 flex items-center justify-between gap-3 text-xs"
                        >
                          <div className="flex items-center gap-2 font-mono">
                            <span
                              className={
                                item.verdict === 'Accepted' || item.verdict === 'Executed'
                                  ? 'text-emerald-400 font-semibold'
                                  : 'text-rose-400 font-semibold'
                              }
                            >
                              {item.verdict}
                            </span>
                            <span className="text-neutral-500">·</span>
                            <span className="text-neutral-300">{LANGUAGE_LABELS[item.language]}</span>
                            <span className="text-neutral-500">·</span>
                            <span className="text-neutral-500 tabular-nums">{item.runtimeMs} ms</span>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              setExecMode(item.mode);
                              setLang(item.language);
                              setCodeByKey((prev) => ({
                                ...prev,
                                [`${problem.id}:${item.mode}:${item.language}`]: item.code,
                              }));
                            }}
                            className="inline-flex items-center gap-1 text-emerald-400 hover:text-emerald-300 font-medium whitespace-nowrap"
                          >
                            <Check className="w-3 h-3" />
                            <span>Restore</span>
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
