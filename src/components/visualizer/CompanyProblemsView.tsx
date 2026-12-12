import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Building2,
  Check,
  ChevronDown,
  Code2,
  ExternalLink,
  RefreshCw,
  Search,
  Shuffle,
} from 'lucide-react';
import {
  ALL_REPO_COMPANIES,
  buildAlgorithmProblemFromCompanyRow,
  COMPANY_REPO_URL,
  COMPANY_TIMEFRAMES,
  CompanyProblemRow,
  CompanyTimeframeOption,
  FEATURED_COMPANIES,
  fetchCompanyProblems,
  formatCompanyDisplayName,
} from '../../data/companyProblems';
import { AlgorithmProblem } from '../../data/visualizerProblems';

interface CompanyProblemsViewProps {
  solvedIds: string[];
  companySolvedSlugs: string[];
  initialCompany?: string;
  onToggleCompanySolved: (slug: string, matchedProblemId?: string) => void;
  onSelectProblem: (problem: AlgorithmProblem) => void;
}

type SortKey = 'frequency' | 'acceptance' | 'difficulty' | 'title';

const DIFFICULTY_ORDER: Record<CompanyProblemRow['difficulty'], number> = {
  easy: 1,
  medium: 2,
  hard: 3,
};

const DIFFICULTY_META: Record<
  CompanyProblemRow['difficulty'],
  {
    label: 'Easy' | 'Medium' | 'Hard';
    bars: 1 | 2 | 3;
    textClass: string;
    activeBarClass: string;
    inactiveBarClass: string;
  }
> = {
  easy: {
    label: 'Easy',
    bars: 1,
    textClass: 'text-emerald-400',
    activeBarClass: 'bg-emerald-400',
    inactiveBarClass: 'bg-neutral-800',
  },
  medium: {
    label: 'Medium',
    bars: 2,
    textClass: 'text-amber-400',
    activeBarClass: 'bg-amber-400',
    inactiveBarClass: 'bg-neutral-800',
  },
  hard: {
    label: 'Hard',
    bars: 3,
    textClass: 'text-rose-400',
    activeBarClass: 'bg-rose-400',
    inactiveBarClass: 'bg-neutral-800',
  },
};

export const CompanyProblemsView: React.FC<CompanyProblemsViewProps> = ({
  solvedIds,
  companySolvedSlugs,
  initialCompany,
  onToggleCompanySolved,
  onSelectProblem,
}) => {
  const [selectedCompany, setSelectedCompany] = useState<string>(initialCompany || 'Google');
  const [timeframe, setTimeframe] = useState<CompanyTimeframeOption['file']>('5. All.csv');
  const [companyPickerOpen, setCompanyPickerOpen] = useState<boolean>(false);
  const [companyQuery, setCompanyQuery] = useState<string>('');

  const [problems, setProblems] = useState<CompanyProblemRow[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [problemSearch, setProblemSearch] = useState<string>('');
  const [difficultyFilter, setDifficultyFilter] = useState<'all' | 'easy' | 'medium' | 'hard'>('all');
  const [topicFilter, setTopicFilter] = useState<string>('All');
  const [sortBy, setSortBy] = useState<SortKey>('frequency');
  const [showAllRows, setShowAllRows] = useState<boolean>(false);

  const pickerRef = useRef<HTMLDivElement | null>(null);
  const companySearchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (initialCompany && ALL_REPO_COMPANIES.includes(initialCompany)) {
      setSelectedCompany(initialCompany);
    }
  }, [initialCompany]);

  useEffect(() => {
    if (!companyPickerOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setCompanyPickerOpen(false);
      }
    };
    window.addEventListener('mousedown', onPointerDown);
    window.setTimeout(() => companySearchInputRef.current?.focus(), 20);
    return () => window.removeEventListener('mousedown', onPointerDown);
  }, [companyPickerOpen]);

  const loadProblems = async (forceRefresh = false) => {
    setLoading(true);
    setError(null);
    setShowAllRows(false);
    try {
      const rows = await fetchCompanyProblems(selectedCompany, timeframe, forceRefresh);
      setProblems(rows);
      setTopicFilter('All');
    } catch (err: any) {
      setError(err?.message || `Unable to load problems for ${selectedCompany}.`);
      setProblems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    setShowAllRows(false);

    fetchCompanyProblems(selectedCompany, timeframe)
      .then((rows) => {
        if (!active) return;
        setProblems(rows);
        setTopicFilter('All');
        setLoading(false);
      })
      .catch((err: any) => {
        if (!active) return;
        setError(err?.message || `Unable to load problems for ${selectedCompany}.`);
        setProblems([]);
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedCompany, timeframe]);

  const solvedSet = useMemo(() => new Set(solvedIds), [solvedIds]);
  const companySolvedSet = useMemo(() => new Set(companySolvedSlugs), [companySolvedSlugs]);

  const isRowSolved = (row: CompanyProblemRow): boolean =>
    companySolvedSet.has(row.slug) || (row.matchedProblemId ? solvedSet.has(row.matchedProblemId) : false);

  const matchingCompanies = useMemo(() => {
    const q = companyQuery.trim().toLowerCase();
    if (!q) return ALL_REPO_COMPANIES;
    return ALL_REPO_COMPANIES.filter(
      (c) =>
        c.toLowerCase().includes(q) || formatCompanyDisplayName(c).toLowerCase().includes(q)
    );
  }, [companyQuery]);

  const availableTopics = useMemo(() => {
    const counts = new Map<string, number>();
    for (const row of problems) {
      for (const topic of row.topics) {
        counts.set(topic, (counts.get(topic) || 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 24)
      .map(([name]) => name);
  }, [problems]);

  const summary = useMemo(() => {
    let easy = 0;
    let medium = 0;
    let hard = 0;
    let solved = 0;
    for (const row of problems) {
      if (row.difficulty === 'easy') easy += 1;
      else if (row.difficulty === 'medium') medium += 1;
      else hard += 1;
      if (isRowSolved(row)) solved += 1;
    }
    return { total: problems.length, easy, medium, hard, solved };
  }, [problems, solvedSet, companySolvedSet]);

  const filteredAndSorted = useMemo(() => {
    const q = problemSearch.trim().toLowerCase();
    const list = problems.filter((row) => {
      if (difficultyFilter !== 'all' && row.difficulty !== difficultyFilter) return false;
      if (topicFilter !== 'All' && !row.topics.includes(topicFilter)) return false;
      if (q) {
        const hitTitle = row.title.toLowerCase().includes(q);
        const hitTopic = row.topics.some((t) => t.toLowerCase().includes(q));
        if (!hitTitle && !hitTopic) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      if (sortBy === 'frequency') return b.frequency - a.frequency || b.acceptanceRate - a.acceptanceRate;
      if (sortBy === 'acceptance') return b.acceptanceRate - a.acceptanceRate || b.frequency - a.frequency;
      if (sortBy === 'difficulty') {
        return DIFFICULTY_ORDER[a.difficulty] - DIFFICULTY_ORDER[b.difficulty] || b.frequency - a.frequency;
      }
      return a.title.localeCompare(b.title);
    });

    return list;
  }, [problems, difficultyFilter, topicFilter, problemSearch, sortBy]);

  const visibleRows = showAllRows ? filteredAndSorted : filteredAndSorted.slice(0, 100);
  const displayCompany = formatCompanyDisplayName(selectedCompany);

  const handlePracticeRandom = () => {
    if (filteredAndSorted.length === 0) return;
    const unsolved = filteredAndSorted.filter((r) => !isRowSolved(r));
    const pool = unsolved.length > 0 ? unsolved : filteredAndSorted;
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    onSelectProblem(buildAlgorithmProblemFromCompanyRow(chosen, selectedCompany));
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Header Control Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-neutral-800/80 pb-4">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500">
            <span className="font-semibold text-neutral-300">Company-Wise Sheets</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{ALL_REPO_COMPANIES.length} Companies</span>
            <span aria-hidden="true">·</span>
            <a
              href={COMPANY_REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-emerald-400 hover:text-emerald-300 transition-colors"
            >
              <span>liquidslr/leetcode-company-wise-problems</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
          <p className="text-xs sm:text-sm text-neutral-400">
            Filter real interview problem sheets by company, timeframe window, and frequency, or launch any problem in the IDE.
          </p>
        </div>

        {/* Searchable 469-Company Picker */}
        <div className="relative shrink-0" ref={pickerRef}>
          <button
            type="button"
            onClick={() => setCompanyPickerOpen((o) => !o)}
            aria-expanded={companyPickerOpen}
            className="w-full sm:w-auto min-h-[40px] px-3.5 py-2 rounded-lg border border-neutral-700 bg-[#111113] hover:bg-neutral-800/80 text-xs sm:text-sm font-medium text-white flex items-center justify-between gap-3 transition-colors"
          >
            <span className="inline-flex items-center gap-2 truncate">
              <Building2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="truncate">{displayCompany}</span>
            </span>
            <ChevronDown
              className={`w-4 h-4 text-neutral-400 shrink-0 transition-transform ${
                companyPickerOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {companyPickerOpen && (
            <div className="absolute right-0 mt-1.5 w-full sm:w-80 rounded-lg border border-neutral-700 bg-[#141418] shadow-2xl z-40 overflow-hidden">
              <div className="p-2 border-b border-neutral-800">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-neutral-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    ref={companySearchInputRef}
                    type="text"
                    value={companyQuery}
                    onChange={(e) => setCompanyQuery(e.target.value)}
                    placeholder={`Search ${ALL_REPO_COMPANIES.length} companies...`}
                    aria-label="Search company name"
                    className="w-full bg-[#0c0c0f] border border-neutral-800 rounded-md pl-8 pr-3 py-1.5 text-xs text-neutral-100 placeholder-neutral-500 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>
              <div className="max-h-72 overflow-y-auto divide-y divide-neutral-800/40">
                {matchingCompanies.length === 0 ? (
                  <div className="px-3 py-6 text-center text-xs text-neutral-500">
                    No matching company found.
                  </div>
                ) : (
                  matchingCompanies.map((comp) => {
                    const active = comp === selectedCompany;
                    return (
                      <button
                        key={comp}
                        type="button"
                        onClick={() => {
                          setSelectedCompany(comp);
                          setCompanyPickerOpen(false);
                          setCompanyQuery('');
                        }}
                        className={`w-full px-3 py-2 text-left text-xs flex items-center justify-between transition-colors ${
                          active
                            ? 'bg-emerald-500/15 text-emerald-300 font-semibold'
                            : 'text-neutral-300 hover:bg-neutral-800/70 hover:text-white'
                        }`}
                      >
                        <span className="truncate">{formatCompanyDisplayName(comp)}</span>
                        {active && <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Quick Featured Company Buttons */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-neutral-400">Popular Companies</span>
          <span className="text-xs font-mono text-neutral-500 tabular-nums">
            Showing {displayCompany}
          </span>
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {FEATURED_COMPANIES.map((comp) => {
            const active = selectedCompany === comp;
            return (
              <button
                key={comp}
                type="button"
                onClick={() => setSelectedCompany(comp)}
                className={`min-h-[34px] px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/40'
                    : 'bg-[#121216] text-neutral-300 border border-neutral-800/80 hover:bg-neutral-800 hover:text-white'
                }`}
              >
                {formatCompanyDisplayName(comp)}
              </button>
            );
          })}
        </div>
      </div>

      {/* Timeframe Switcher + Company Completion Strip */}
      <div className="border-y border-neutral-800/80 py-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Interview recency timeframe"
          className="inline-flex items-center rounded-lg border border-neutral-800 bg-[#111113] p-0.5 overflow-x-auto no-scrollbar max-w-full"
        >
          {COMPANY_TIMEFRAMES.map((tf) => {
            const active = timeframe === tf.file;
            return (
              <button
                key={tf.file}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTimeframe(tf.file)}
                className={`px-2.5 sm:px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active ? 'bg-neutral-800 text-white' : 'text-neutral-400 hover:text-neutral-200'
                }`}
              >
                {tf.shortLabel}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between lg:justify-end gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-2 text-neutral-400 font-mono tabular-nums">
            <span className="text-neutral-200 font-semibold">
              {summary.solved} / {summary.total} solved
            </span>
            <span aria-hidden="true">·</span>
            <span className="text-emerald-400">{summary.easy} Easy</span>
            <span aria-hidden="true">·</span>
            <span className="text-amber-400">{summary.medium} Medium</span>
            <span aria-hidden="true">·</span>
            <span className="text-rose-400">{summary.hard} Hard</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePracticeRandom}
              disabled={loading || filteredAndSorted.length === 0}
              className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-400 hover:bg-emerald-300 disabled:opacity-50 text-neutral-950 font-semibold text-xs transition-colors whitespace-nowrap shrink-0"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>Practice Random</span>
            </button>

            <button
              type="button"
              onClick={() => loadProblems(true)}
              disabled={loading}
              aria-label="Refresh company list"
              title="Refresh from GitHub"
              className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg border border-neutral-800 bg-[#111113] text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>
      </div>

      {/* Problem Search + Difficulty + Topic + Sort Controls */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[190px]">
          <Search className="w-3.5 h-3.5 text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={problemSearch}
            onChange={(e) => setProblemSearch(e.target.value)}
            placeholder={`Filter ${displayCompany} problems or topics...`}
            aria-label="Filter company problems"
            className="w-full bg-[#111113] border border-neutral-800 rounded-lg pl-8 pr-3 py-2 text-xs text-neutral-100 placeholder-neutral-500 focus:outline-none focus:border-emerald-500"
          />
        </div>

        <select
          aria-label="Filter by difficulty"
          value={difficultyFilter}
          onChange={(e) => setDifficultyFilter(e.target.value as 'all' | 'easy' | 'medium' | 'hard')}
          className="bg-[#111113] border border-neutral-800 rounded-lg px-2.5 py-2 text-xs text-neutral-200 focus:outline-none focus:border-emerald-500 cursor-pointer"
        >
          <option value="all">All Levels</option>
          <option value="easy">Easy</option>
          <option value="medium">Medium</option>
          <option value="hard">Hard</option>
        </select>

        <select
          aria-label="Filter by topic"
          value={topicFilter}
          onChange={(e) => setTopicFilter(e.target.value)}
          className="bg-[#111113] border border-neutral-800 rounded-lg px-2.5 py-2 text-xs text-neutral-200 focus:outline-none focus:border-emerald-500 cursor-pointer max-w-[170px]"
        >
          <option value="All">All Topics</option>
          {availableTopics.map((topic) => (
            <option key={topic} value={topic}>
              {topic}
            </option>
          ))}
        </select>

        <select
          aria-label="Sort problems"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as SortKey)}
          className="bg-[#111113] border border-neutral-800 rounded-lg px-2.5 py-2 text-xs text-neutral-200 focus:outline-none focus:border-emerald-500 cursor-pointer"
        >
          <option value="frequency">Sort: Frequency</option>
          <option value="acceptance">Sort: Acceptance</option>
          <option value="difficulty">Sort: Difficulty</option>
          <option value="title">Sort: Title (A–Z)</option>
        </select>
      </div>

      {/* Problem Rows */}
      {loading ? (
        <div className="space-y-1.5" aria-busy="true" aria-label="Loading company problems">
          {Array.from({ length: 8 }, (_, idx) => (
            <div
              key={idx}
              className="h-12 rounded-lg border border-neutral-800/50 bg-[#121215] animate-pulse px-4 flex items-center justify-between"
            >
              <div className="h-3 w-48 rounded bg-neutral-800" />
              <div className="h-3 w-20 rounded bg-neutral-800" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="rounded-lg border border-rose-500/30 bg-rose-950/20 p-6 text-center space-y-3">
          <p className="text-sm text-rose-200">{error}</p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => loadProblems(true)}
              className="px-4 py-2 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-xs font-medium text-white transition-colors"
            >
              Retry Fetch
            </button>
            <button
              type="button"
              onClick={() => setTimeframe('5. All.csv')}
              className="px-4 py-2 rounded-lg border border-neutral-700 text-xs font-medium text-neutral-300 hover:text-white transition-colors"
            >
              Switch to All Time
            </button>
          </div>
        </div>
      ) : filteredAndSorted.length === 0 ? (
        <div className="rounded-lg border border-neutral-800 bg-[#141416] p-8 text-center space-y-3">
          <p className="text-sm text-neutral-300">
            {problems.length === 0
              ? `No problems listed for ${displayCompany} in this timeframe window.`
              : 'No problems match your current search or filters.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            {problems.length === 0 && timeframe !== '5. All.csv' && (
              <button
                type="button"
                onClick={() => setTimeframe('5. All.csv')}
                className="px-4 py-2 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-neutral-950 font-semibold text-xs transition-colors"
              >
                Show All Time Problems
              </button>
            )}
            {(problemSearch || difficultyFilter !== 'all' || topicFilter !== 'All') && (
              <button
                type="button"
                onClick={() => {
                  setProblemSearch('');
                  setDifficultyFilter('all');
                  setTopicFilter('All');
                }}
                className="px-4 py-2 rounded-lg border border-neutral-700 text-xs font-medium text-neutral-200 hover:bg-neutral-800 transition-colors"
              >
                Reset Filters
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          <div className="space-y-0.5">
            {visibleRows.map((row, idx) => {
              const solved = isRowSolved(row);
              const meta = DIFFICULTY_META[row.difficulty];
              const ideProblem = buildAlgorithmProblemFromCompanyRow(row, selectedCompany);
              const topicSummary = row.topics.slice(0, 3).join(', ');

              return (
                <div
                  key={row.slug}
                  className={`w-full px-3 sm:px-4 py-2.5 min-h-[52px] rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4 transition-colors hover:bg-neutral-800/70 ${
                    idx % 2 === 1 ? 'bg-[#141416]' : 'bg-transparent'
                  }`}
                >
                  <div className="flex items-start sm:items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => onToggleCompanySolved(row.slug, row.matchedProblemId)}
                      aria-label={solved ? `Mark ${row.title} as unsolved` : `Mark ${row.title} as solved`}
                      aria-pressed={solved}
                      className="w-8 h-8 -ml-1.5 rounded-md shrink-0 flex items-center justify-center hover:bg-neutral-800/60 transition-colors"
                    >
                      <span
                        className={`w-4 h-4 rounded-full border-2 flex items-center justify-center transition-colors ${
                          solved
                            ? 'border-emerald-400 bg-emerald-400 text-neutral-950'
                            : 'border-emerald-400/70 hover:border-emerald-300 bg-transparent'
                        }`}
                      >
                        {solved && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                      </span>
                    </button>

                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <button
                          type="button"
                          onClick={() => onSelectProblem(ideProblem)}
                          className="text-sm font-medium text-neutral-100 hover:text-emerald-300 text-left truncate transition-colors"
                        >
                          {row.title}
                        </button>
                        {row.matchedProblemId && (
                          <span className="hidden md:inline text-[11px] font-mono text-emerald-400/90 whitespace-nowrap shrink-0">
                            · Curated IDE
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-neutral-500">
                        <span className="font-mono tabular-nums">
                          {row.acceptanceRate.toFixed(1)}% accept
                        </span>
                        {topicSummary && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="truncate max-w-[260px] sm:max-w-[380px]">
                              {topicSummary}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right Stats & Actions */}
                  <div className="flex items-center justify-between sm:justify-end gap-3 sm:gap-4 pl-9 sm:pl-0 shrink-0">
                    {/* Frequency Gauge */}
                    <div
                      className="flex items-center gap-2 w-24 shrink-0"
                      title={`Frequency: ${row.frequency.toFixed(1)}%`}
                    >
                      <div className="flex-1 h-1.5 rounded-full bg-neutral-800 overflow-hidden">
                        <div
                          className="h-full bg-emerald-400/80 rounded-full"
                          style={{ width: `${Math.max(4, Math.min(100, row.frequency))}%` }}
                        />
                      </div>
                      <span className="text-[11px] font-mono tabular-nums text-neutral-400 w-10 text-right">
                        {row.frequency.toFixed(0)}%
                      </span>
                    </div>

                    {/* Difficulty */}
                    <span
                      aria-label={`Difficulty: ${meta.label}`}
                      className={`inline-flex items-center gap-1.5 text-xs font-medium tracking-tight whitespace-nowrap shrink-0 w-[68px] ${meta.textClass}`}
                    >
                      <span className="inline-flex items-end gap-0.5 h-3" aria-hidden="true">
                        <span
                          className={`w-[2.5px] h-1 rounded-xs ${
                            meta.bars >= 1 ? meta.activeBarClass : meta.inactiveBarClass
                          }`}
                        />
                        <span
                          className={`w-[2.5px] h-2 rounded-xs ${
                            meta.bars >= 2 ? meta.activeBarClass : meta.inactiveBarClass
                          }`}
                        />
                        <span
                          className={`w-[2.5px] h-3 rounded-xs ${
                            meta.bars >= 3 ? meta.activeBarClass : meta.inactiveBarClass
                          }`}
                        />
                      </span>
                      <span>{meta.label}</span>
                    </span>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onSelectProblem(ideProblem)}
                        className="min-h-[34px] px-2.5 py-1 rounded-md border border-neutral-800 bg-[#111113] hover:bg-neutral-800 hover:border-neutral-700 text-xs font-medium text-neutral-200 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                      >
                        <Code2 className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Solve</span>
                      </button>
                      <a
                        href={row.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={`Open ${row.title} on LeetCode`}
                        aria-label={`Open ${row.title} on LeetCode`}
                        className="min-h-[34px] min-w-[34px] px-2 py-1 rounded-md border border-neutral-800 bg-[#111113] hover:bg-neutral-800 text-neutral-400 hover:text-white inline-flex items-center justify-center transition-colors"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {!showAllRows && filteredAndSorted.length > 100 && (
            <div className="pt-2 text-center">
              <button
                type="button"
                onClick={() => setShowAllRows(true)}
                className="min-h-[40px] px-5 py-2 rounded-lg border border-neutral-800 bg-[#111113] hover:bg-neutral-800 text-xs font-medium text-neutral-200 transition-colors"
              >
                Show all {filteredAndSorted.length} problems ({filteredAndSorted.length - 100} more)
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
