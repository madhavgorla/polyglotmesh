import React, { useState } from 'react';
import { Play, Eye, Upload, Code2, ArrowRight, Coins } from 'lucide-react';
import { TwoSumVisualizer } from './visualizer/TwoSumVisualizer';
import { AlgorithmIllustrations } from './visualizer/AlgorithmIllustrations';
import { ALGORITHM_PROBLEMS, AlgorithmProblem } from '../data/visualizerProblems';
import { BTECH_STUDENT_TRACKS, BTechTrack } from '../data/btechTracks';
import { GOODIES_CATALOG } from '../data/goodiesCatalog';
import { SolverLanguage, SupportedLanguage } from '../types';

interface VisualiserWorkspaceViewProps {
  onTryRandomProblem: () => void;
  onOpenRandomStudio?: () => void;
  onExploreProblems: () => void;
  onOpenGoodies: () => void;
  onOpenLeaderboard: () => void;
  onSelectTrack: (track: BTechTrack) => void;
  onOpenProblem: (
    problem: AlgorithmProblem,
    language?: SolverLanguage,
    initialTab?: 'description' | 'visualiser'
  ) => void;
}

const LCA_PREVIEW_LINES = [
  '# Definition:',
  '# class Node:',
  '#   def __init__(self, val, parent=None):',
  '#     self.val = val',
  '#     self.parent = parent',
  '',
  'def lowestCommonAncestor(p: Node, q: Node) -> Node:',
  '    a, b = p, q',
  '    while a is not b:',
  '        a = a.parent if a.parent else q',
  '        b = b.parent if b.parent else p',
  '    return a'
];

export const VisualiserWorkspaceView: React.FC<VisualiserWorkspaceViewProps> = ({
  onTryRandomProblem,
  onOpenRandomStudio,
  onExploreProblems,
  onOpenGoodies,
  onSelectTrack,
  onOpenProblem
}) => {
  const [heroActiveNode, setHeroActiveNode] = useState<number>(5);

  const openLca = (tab: 'description' | 'visualiser' = 'description') => {
    const lca =
      ALGORITHM_PROBLEMS.find((p) => p.id === 'lowest-common-ancestor') || ALGORITHM_PROBLEMS[0];
    onOpenProblem(lca, 'python', tab);
  };

  const handleImplementByTitle = (lang: SupportedLanguage, _code: string, title: string) => {
    const found =
      ALGORITHM_PROBLEMS.find((p) => p.title.toLowerCase() === title.toLowerCase()) ||
      ALGORITHM_PROBLEMS[0];
    const solverLang: SolverLanguage = lang === 'ruby' ? 'python' : lang;
    onOpenProblem(found, solverLang, 'description');
  };

  const spotlightGoodies = [
    GOODIES_CATALOG[0],
    GOODIES_CATALOG[1],
    GOODIES_CATALOG[5],
  ];

  return (
    <div className="space-y-20 pb-20 max-w-[1200px] mx-auto px-4 sm:px-6">
      {/* 1. B.Tech Engineering Hero Section */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center pt-10 sm:pt-14">
        <div className="lg:col-span-5 space-y-6">
          <div className="text-xs font-medium text-neutral-400">
            Built for B.Tech CS, IT &amp; Engineering Students
          </div>

          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight leading-[1.08] text-white text-balance">
            Master DSA, ace campus placements{' '}
            <span className="text-emerald-400">&amp; claim campus gear</span>
          </h1>

          <ul className="space-y-2.5 text-[15px] text-neutral-300">
            <li className="flex items-start gap-3">
              <span className="text-emerald-400 font-mono text-xs mt-1 select-none" aria-hidden="true">01.</span>
              <span>Write full <code className="font-mono text-neutral-200 text-xs">main()</code> programs or interview classes in 6 languages</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="text-emerald-400 font-mono text-xs mt-1 select-none" aria-hidden="true">02.</span>
              <span>Step-debug pointers, stacks, and visualisations before OAs</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="text-emerald-400 font-mono text-xs mt-1 select-none" aria-hidden="true">03.</span>
              <span>Collect coins daily, climb the Top 10, and redeem hoodies &amp; keycaps</span>
            </li>
          </ul>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onExploreProblems}
              className="px-5 py-2.5 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-neutral-950 font-semibold text-sm transition-colors whitespace-nowrap shrink-0"
            >
              Start B.Tech roadmap
            </button>
            <button
              type="button"
              onClick={onTryRandomProblem}
              className="px-5 py-2.5 rounded-lg bg-[#111115] hover:bg-neutral-900 text-neutral-200 border border-neutral-800 font-medium text-sm transition-colors whitespace-nowrap shrink-0"
            >
              Try a random problem
            </button>
            {onOpenRandomStudio && (
              <button
                type="button"
                onClick={onOpenRandomStudio}
                className="px-5 py-2.5 rounded-lg bg-[#111115] hover:bg-neutral-900 text-emerald-300 border border-emerald-500/40 font-medium text-sm transition-colors whitespace-nowrap shrink-0"
              >
                Random Studio IDE
              </button>
            )}
          </div>
        </div>

        {/* Right Column: Clean Single-Elevation Obsidian IDE Preview */}
        <div className="lg:col-span-7">
          <div className="rounded-xl border border-neutral-800 bg-[#0d0d11] overflow-hidden shadow-2xl">
            {/* Top App Window Bar */}
            <div className="flex items-center justify-between px-4 py-2.5 border-b border-neutral-800 bg-[#121217] text-[11px]">
              <span className="font-semibold text-neutral-200 tracking-tight truncate">
                Lowest Common Ancestor · Workspace Preview
              </span>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => openLca('visualiser')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-neutral-700/80 text-neutral-300 hover:text-white hover:bg-neutral-800 transition-colors whitespace-nowrap"
                >
                  <Eye className="w-3 h-3 text-amber-400" />
                  <span>Visualise</span>
                </button>
                <button
                  type="button"
                  onClick={() => openLca('description')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-neutral-700/80 text-neutral-200 hover:bg-neutral-800 transition-colors whitespace-nowrap"
                >
                  <Play className="w-2.5 h-2.5 fill-current" />
                  <span>Run</span>
                </button>
                <button
                  type="button"
                  onClick={() => openLca('description')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-400 text-neutral-950 font-semibold hover:bg-emerald-300 transition-colors whitespace-nowrap"
                >
                  <Upload className="w-2.5 h-2.5" />
                  <span>Submit</span>
                </button>
              </div>
            </div>

            {/* Split Problem Description + Code Window */}
            <div className="grid grid-cols-1 sm:grid-cols-12 divide-y sm:divide-y-0 sm:divide-x divide-neutral-800">
              <div className="sm:col-span-5 p-4 space-y-3 bg-[#0d0d11]">
                <div>
                  <div className="text-sm font-bold text-white">Lowest Common Ancestor</div>
                  <div className="text-[11px] mt-0.5 flex items-center gap-2 text-neutral-400">
                    <span className="text-amber-400 font-medium">Medium</span>
                    <span aria-hidden="true">·</span>
                    <span>Binary Tree</span>
                  </div>
                </div>

                <p className="font-editorial text-[12px] text-neutral-300 leading-relaxed">
                  Given two nodes <code className="font-mono text-neutral-200">p</code> and{' '}
                  <code className="font-mono text-neutral-200">q</code> from a tree, return their lowest common
                  ancestor.
                </p>

                <div className="pt-1 flex justify-center">
                  <svg viewBox="0 0 180 116" className="w-40 h-28 select-none" aria-label="Binary tree example">
                    <g stroke="#3f3f46" strokeWidth="1.2">
                      <line x1="90" y1="16" x2="55" y2="42" />
                      <line x1="90" y1="16" x2="125" y2="42" />
                      <line x1="55" y1="42" x2="34" y2="70" />
                      <line x1="55" y1="42" x2="76" y2="70" />
                      <line x1="125" y1="42" x2="110" y2="70" />
                      <line x1="125" y1="42" x2="146" y2="70" />
                      <line x1="76" y1="70" x2="62" y2="98" />
                      <line x1="76" y1="70" x2="90" y2="98" />
                    </g>
                    {[
                      { val: 3, x: 90, y: 16 },
                      { val: 5, x: 55, y: 42 },
                      { val: 1, x: 125, y: 42 },
                      { val: 6, x: 34, y: 70 },
                      { val: 2, x: 76, y: 70 },
                      { val: 0, x: 110, y: 70 },
                      { val: 8, x: 146, y: 70 },
                      { val: 7, x: 62, y: 98 },
                      { val: 4, x: 90, y: 98 }
                    ].map((node) => {
                      const selected = heroActiveNode === node.val;
                      const isTarget = node.val === 6 || node.val === 4;
                      return (
                        <g key={node.val} onClick={() => setHeroActiveNode(node.val)} className="cursor-pointer">
                          <circle
                            cx={node.x}
                            cy={node.y}
                            r="10"
                            fill={selected ? '#4f46e5' : isTarget ? '#1e3a8a' : '#18181b'}
                            stroke={selected ? '#818cf8' : isTarget ? '#60a5fa' : '#52525b'}
                            strokeWidth="1.4"
                          />
                          <text
                            x={node.x}
                            y={node.y + 3.5}
                            textAnchor="middle"
                            className="fill-neutral-100 font-mono text-[9.5px] font-semibold"
                          >
                            {node.val}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>

                <div className="pt-2 border-t border-neutral-800/70 font-mono text-[10.5px] text-neutral-400">
                  <div>p = 6, q = 4 <span className="text-neutral-600 mx-1">→</span> <span className="text-emerald-400">Output: 5</span></div>
                </div>
              </div>

              <div className="sm:col-span-7 flex flex-col justify-between bg-[#0a0a0d]">
                <div>
                  <div className="flex items-center justify-between px-3.5 py-2 border-b border-neutral-800 text-[11px] text-neutral-400">
                    <span className="flex items-center gap-1.5 font-medium text-neutral-200">
                      <Code2 className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Python 3</span>
                    </span>
                    <span className="font-mono text-[10px] text-neutral-500 tabular-nums">Node {heroActiveNode}</span>
                  </div>

                  <div className="p-3.5 font-mono text-[11px] leading-5 text-neutral-300 overflow-x-auto">
                    {LCA_PREVIEW_LINES.map((line, i) => (
                      <div
                        key={i}
                        className={`flex gap-3 px-1.5 rounded ${
                          i === 6 ? 'bg-emerald-500/10 text-white' : ''
                        }`}
                      >
                        <span className="w-4 text-right text-neutral-600 select-none tabular-nums">{i + 1}</span>
                        <pre className="whitespace-pre">{line}</pre>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. B.Tech Placement & Semester Launchpad */}
      <section aria-label="B.Tech Student Placement Tracks" className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1.5">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              From First Semester Labs to Placement Offers
            </h2>
            <p className="text-sm text-neutral-400 max-w-2xl">
              Structured around B.Tech coursework, campus online assessments, and technical interviews across all major engineering branches.
            </p>
          </div>
          <span className="text-xs font-mono text-neutral-500 tabular-nums">
            {ALGORITHM_PROBLEMS.length} curated problems · 12-week roadmap
          </span>
        </div>

        <div className="rounded-xl border border-neutral-800 bg-[#0d0d10] grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-neutral-800">
          {BTECH_STUDENT_TRACKS.map((track) => (
            <div key={track.id} className="p-5 flex flex-col justify-between gap-5">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono text-emerald-400 font-semibold">{track.number}</span>
                  <span className="text-neutral-500">{track.semesterTag}</span>
                </div>
                <h3 className="text-sm font-semibold text-white">{track.title}</h3>
                <p className="text-xs text-neutral-400 leading-relaxed">{track.summary}</p>
              </div>

              <div className="pt-3 border-t border-neutral-800/80 space-y-3">
                <div className="text-[11px] text-neutral-500">{track.outcome}</div>
                <button
                  type="button"
                  onClick={() => onSelectTrack(track)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 hover:text-emerald-300 transition-colors"
                >
                  <span>{track.ctaLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Two Sum Interactive Visualiser */}
      <div id="two-sum-section" className="scroll-mt-20">
        <TwoSumVisualizer onImplement={handleImplementByTitle} />
      </div>

      {/* 4. Animated Illustrations 2x2 Gallery */}
      <AlgorithmIllustrations onImplement={handleImplementByTitle} />

      {/* 5. B.Tech Campus Goodies Spotlight */}
      <section id="goodies-spotlight" className="scroll-mt-20 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1.5">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Turn Solved Problems into Campus Goodies
            </h2>
            <p className="text-sm text-neutral-400 max-w-2xl">
              Every daily check-in and accepted solution credits spendable coins—redeem desk gear, notebooks, keycaps, and heavyweight hoodies without losing your leaderboard rank.
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenGoodies}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-neutral-950 font-semibold text-xs transition-colors whitespace-nowrap shrink-0"
          >
            <span>Open Goodies Store</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {spotlightGoodies.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={onOpenGoodies}
              className="text-left rounded-xl border border-neutral-800 bg-[#0d0d10] overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5 hover:border-neutral-700"
            >
              <div className="aspect-[4/3] w-full bg-[#131317] overflow-hidden">
                <img
                  src={item.image}
                  alt={item.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                <div className="space-y-1">
                  <div className="text-[11px] font-medium text-neutral-500">
                    {item.category} · {item.tag}
                  </div>
                  <div className="text-sm font-semibold text-white">{item.title}</div>
                </div>
                <div className="pt-2 border-t border-neutral-800/80 flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 font-mono tabular-nums font-bold text-amber-300">
                    <Coins className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                    {item.priceCoins} coins
                  </span>
                  <span className="text-emerald-400 font-medium">Redeem in store</span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
