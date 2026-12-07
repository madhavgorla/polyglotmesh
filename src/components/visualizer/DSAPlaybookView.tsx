import React, { useMemo, useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { ALGORITHM_PROBLEMS, AlgorithmProblem } from '../../data/visualizerProblems';

interface DSAPlaybookViewProps {
  solvedIds: string[];
  onSelectProblem: (problem: AlgorithmProblem) => void;
}

interface PatternSpec {
  id: string;
  name: string;
  signal: string;
  timeComplexity: string;
  spaceComplexity: string;
  notes: string;
  problemKeywords: string[];
}

const DSA_PATTERNS: PatternSpec[] = [
  {
    id: 'two-pointers',
    name: 'Two Pointers',
    signal: 'Sorted arrays, pairs summing to target, palindrome checks, water trapping',
    timeComplexity: 'O(N)',
    spaceComplexity: 'O(1)',
    notes: 'Move left/right inward based on monotonicity instead of nested O(N²) loops.',
    problemKeywords: ['Two Sum II', 'Container With Most Water', 'Valid Palindrome', '3Sum'],
  },
  {
    id: 'sliding-window',
    name: 'Sliding Window',
    signal: 'Contiguous subarray or substring with max/min length or frequency constraint',
    timeComplexity: 'O(N)',
    spaceComplexity: 'O(K)',
    notes: 'Expand right pointer to add elements, shrink left pointer while window invariant breaks.',
    problemKeywords: ['Longest Substring Without Repeating Characters', 'Best Time to Buy and Sell Stock', 'Minimum Window Substring'],
  },
  {
    id: 'hashing',
    name: 'Hash Map & Sets',
    signal: 'O(1) complement lookup, duplicate detection, anagram grouping, prefix sum counts',
    timeComplexity: 'O(N)',
    spaceComplexity: 'O(N)',
    notes: 'Trade O(N) memory to eliminate inner search scans across arrays and strings.',
    problemKeywords: ['Two Sum', 'Contains Duplicate', 'Group Anagrams', 'Subarray Sum Equals K'],
  },
  {
    id: 'binary-search',
    name: 'Binary Search (Value & Answer)',
    signal: 'Sorted arrays, rotated arrays, "minimize maximum" / "koko eating" feasibility',
    timeComplexity: 'O(log N)',
    spaceComplexity: 'O(1)',
    notes: 'Maintain clear inclusive/exclusive bounds and test monotonic feasibility predicates.',
    problemKeywords: ['Binary Search', 'Search in Rotated Sorted Array', 'Find Minimum in Rotated Sorted Array'],
  },
  {
    id: 'stack-monotonic',
    name: 'Stack & Monotonic Stack',
    signal: 'Matching brackets, next greater element, daily temperatures, histogram area',
    timeComplexity: 'O(N)',
    spaceComplexity: 'O(N)',
    notes: 'Keep indices in increasing/decreasing order so each element is pushed and popped once.',
    problemKeywords: ['Valid Parentheses', 'Daily Temperatures', 'Min Stack', 'Largest Rectangle in Histogram'],
  },
  {
    id: 'fast-slow',
    name: 'Fast & Slow Pointers',
    signal: 'Linked-list cycle detection, middle node lookup, palindrome linked list',
    timeComplexity: 'O(N)',
    spaceComplexity: 'O(1)',
    notes: 'Advance fast by 2 nodes and slow by 1 to find midpoint or cycle intersection in-place.',
    problemKeywords: ['Linked List Cycle', 'Palindrome Linked List', 'Reverse Linked List', 'Merge Two Sorted Lists'],
  },
  {
    id: 'trees-dfs-bfs',
    name: 'Trees, BFS & DFS',
    signal: 'Level-order traversal, tree depth, LCA, path sums, BST validation',
    timeComplexity: 'O(N)',
    spaceComplexity: 'O(H)',
    notes: 'Use BFS queue for shortest level-order distance; DFS recursion for subtree aggregation.',
    problemKeywords: ['Lowest Common Ancestor', 'Invert Binary Tree', 'Maximum Depth of Binary Tree', 'Binary Tree Level Order Traversal'],
  },
  {
    id: 'graphs-grid',
    name: 'Graphs & Grid Traversal',
    signal: 'Connected components, island counting, shortest path, topological sort',
    timeComplexity: 'O(V + E)',
    spaceComplexity: 'O(V)',
    notes: 'Mark visited immediately upon enqueuing in BFS to avoid duplicate queue entries.',
    problemKeywords: ['Number of Islands', 'Max Area of Island', 'Clone Graph', 'Course Schedule'],
  },
  {
    id: 'heap-topk',
    name: 'Heap / Priority Queue',
    signal: 'K-th largest element, top K frequent items, merge K sorted lists, intervals',
    timeComplexity: 'O(N log K)',
    spaceComplexity: 'O(K)',
    notes: 'Use a min-heap of size K for top-K largest queries instead of full O(N log N) sorting.',
    problemKeywords: ['Top K Frequent Elements', 'Kth Largest Element in an Array', 'Merge Intervals'],
  },
  {
    id: 'dynamic-programming',
    name: 'Dynamic Programming',
    signal: 'Optimal substructure, counting ways, knapsack, house robber, edit distance',
    timeComplexity: 'O(N) – O(N·W)',
    spaceComplexity: 'O(N) / O(1)',
    notes: 'Define state, base case, and transition recurrence before optimizing rolling arrays.',
    problemKeywords: ['Climbing Stairs', 'House Robber', 'Coin Change', 'Longest Increasing Subsequence'],
  },
];

const OA_COMPLEXITY_LIMITS = [
  { nRange: 'N ≤ 12', target: 'O(N!)', typical: 'Permutations, TSP backtracking' },
  { nRange: 'N ≤ 22', target: 'O(2^N)', typical: 'Subsets, bitmask DP, recursion' },
  { nRange: 'N ≤ 400', target: 'O(N³)', typical: 'Floyd-Warshall, 3D interval DP' },
  { nRange: 'N ≤ 5,000', target: 'O(N²)', typical: 'Nested DP tables, pairwise checks' },
  { nRange: 'N ≤ 10⁵', target: 'O(N log N)', typical: 'Sorting, heaps, binary search, trees' },
  { nRange: 'N ≤ 10⁶', target: 'O(N)', typical: 'Two pointers, sliding window, hash maps' },
];

export const DSAPlaybookView: React.FC<DSAPlaybookViewProps> = ({
  solvedIds,
  onSelectProblem,
}) => {
  const [query, setQuery] = useState<string>('');
  const solvedSet = useMemo(() => new Set(solvedIds), [solvedIds]);

  const filteredPatterns = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return DSA_PATTERNS;
    return DSA_PATTERNS.filter(
      (pat) =>
        pat.name.toLowerCase().includes(q) ||
        pat.signal.toLowerCase().includes(q) ||
        pat.notes.toLowerCase().includes(q)
    );
  }, [query]);

  const resolveMatchingProblems = (keywords: string[]): AlgorithmProblem[] => {
    const found: AlgorithmProblem[] = [];
    for (const kw of keywords) {
      const match = ALGORITHM_PROBLEMS.find((p) =>
        p.title.toLowerCase().includes(kw.toLowerCase())
      );
      if (match && !found.some((x) => x.id === match.id)) {
        found.push(match);
      }
    }
    return found.slice(0, 3);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-xl border border-neutral-800 bg-[#0d0d10] p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-base font-semibold tracking-tight text-white">
            B.Tech DSA Pattern &amp; OA Constraint Playbook
          </h2>
          <p className="text-xs text-neutral-400">
            Map problem statements to the right algorithm pattern in seconds and jump directly into practice problems.
          </p>
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter patterns or cues..."
            aria-label="Filter DSA patterns"
            className="bg-[#121216] border border-neutral-800 rounded-lg pl-8 pr-3 py-1.5 text-xs text-neutral-100 placeholder-neutral-500 focus:outline-none focus:border-emerald-500 w-56"
          />
        </div>
      </div>

      {/* 1-Second OA Input Constraint Cheat Table */}
      <section className="rounded-xl border border-neutral-800 bg-[#0d0d10] overflow-hidden">
        <div className="px-5 py-3 border-b border-neutral-800/80 flex items-center justify-between">
          <span className="text-xs font-semibold text-white">
            1-Second OA Time Limit Guide (Input Size N → Max Acceptable Complexity)
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 divide-y sm:divide-y-0 sm:divide-x divide-neutral-800/80">
          {OA_COMPLEXITY_LIMITS.map((row) => (
            <div key={row.nRange} className="p-3.5 space-y-1">
              <div className="font-mono text-xs font-semibold text-emerald-400 tabular-nums">
                {row.nRange}
              </div>
              <div className="font-mono text-xs font-bold text-white tabular-nums">
                {row.target}
              </div>
              <div className="text-[11px] text-neutral-500 leading-snug">{row.typical}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Pattern Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredPatterns.map((pat) => {
          const matches = resolveMatchingProblems(pat.problemKeywords);
          return (
            <article
              key={pat.id}
              className="rounded-xl border border-neutral-800 bg-[#0d0d10] p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-white">{pat.name}</h3>
                  <span className="font-mono text-[11px] text-neutral-400 tabular-nums">
                    Time {pat.timeComplexity} · Space {pat.spaceComplexity}
                  </span>
                </div>
                <p className="text-xs text-emerald-400/90 leading-relaxed">
                  Cue: {pat.signal}
                </p>
                <p className="text-xs text-neutral-400 leading-relaxed">{pat.notes}</p>
              </div>

              {matches.length > 0 && (
                <div className="pt-3 border-t border-neutral-800/80 space-y-1.5">
                  <div className="text-[11px] text-neutral-500">Practice now</div>
                  <div className="flex flex-wrap gap-1.5">
                    {matches.map((prob) => {
                      const solved = solvedSet.has(prob.id);
                      return (
                        <button
                          key={prob.id}
                          type="button"
                          onClick={() => onSelectProblem(prob)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-medium transition-colors ${
                            solved
                              ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
                              : 'border-neutral-800 bg-[#121216] text-neutral-300 hover:text-white hover:border-neutral-700'
                          }`}
                        >
                          <span className="truncate max-w-[180px]">{prob.title}</span>
                          <ArrowRight className="w-3 h-3 shrink-0" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
};
