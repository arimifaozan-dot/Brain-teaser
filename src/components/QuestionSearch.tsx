import { useMemo, useState } from 'react';
import { Play, Search, X } from 'lucide-react';
import { CATEGORIES, QUESTION_BANK, getCategoryLabel } from '../data/questions';
import type { CategoryId, Difficulty, Question } from '../types/game';

interface QuestionSearchProps {
  onPracticeQuestions: (questions: Question[]) => void;
}

const DIFFICULTIES: { id: 'all' | Difficulty; label: string }[] = [
  { id: 'all', label: 'All Levels' },
  { id: 'easy', label: 'Easy' },
  { id: 'medium', label: 'Medium' },
  { id: 'hard', label: 'Hard' },
];

export function QuestionSearch({ onPracticeQuestions }: QuestionSearchProps) {
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<CategoryId>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<'all' | Difficulty>('all');

  const matchingQuestions = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    return QUESTION_BANK.filter((q) => {
      if (categoryFilter !== 'all' && q.category !== categoryFilter) {
        return false;
      }
      if (difficultyFilter !== 'all' && q.difficulty !== difficultyFilter) {
        return false;
      }
      if (!trimmed) return true;

      const catLabel = getCategoryLabel(q.category).toLowerCase();
      return (
        q.prompt.toLowerCase().includes(trimmed) ||
        catLabel.includes(trimmed) ||
        q.options.some((opt) => opt.toLowerCase().includes(trimmed))
      );
    });
  }, [categoryFilter, difficultyFilter, query]);

  const visibleResults = matchingQuestions.slice(0, 12);

  return (
    <section id="search-questions" className="space-y-6 pt-4 border-t border-white/10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h2 className="font-display text-2xl font-bold text-slate-50">
            Search the question bank
          </h2>
          <p className="text-sm text-slate-400">
            Find questions by topic, keyword, or difficulty, then launch a Q&amp;A round to answer them yourself.
          </p>
        </div>

        {matchingQuestions.length > 0 && (
          <button
            type="button"
            onClick={() => onPracticeQuestions(matchingQuestions)}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>
              Answer {matchingQuestions.length}{' '}
              {matchingQuestions.length === 1 ? 'Question' : 'Questions'}
            </span>
          </button>
        )}
      </div>

      {/* Search & Filter Toolbar */}
      <div className="bg-[#101E33] border border-white/10 rounded-xl p-5 space-y-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-center">
          <div className="lg:col-span-6 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search questions, subjects, or keywords..."
              aria-label="Search questions"
              className="w-full pl-10 pr-9 py-2.5 text-sm bg-[#091322] text-slate-100 placeholder:text-slate-500 border border-white/15 rounded-lg focus:outline-none focus:border-amber-400"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search query"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="lg:col-span-3">
            <select
              aria-label="Filter by subject"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as CategoryId)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#091322] text-slate-100 border border-white/15 rounded-lg focus:outline-none focus:border-amber-400 cursor-pointer"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-3 flex items-center gap-1 p-1 bg-[#091322] border border-white/15 rounded-lg">
            {DIFFICULTIES.map((diff) => {
              const active = difficultyFilter === diff.id;
              return (
                <button
                  key={diff.id}
                  type="button"
                  onClick={() => setDifficultyFilter(diff.id)}
                  className={`flex-1 px-2 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-slate-100 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {diff.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10 text-xs text-slate-400">
          <span className="font-mono tabular-nums">
            Showing {visibleResults.length} of {matchingQuestions.length} matching questions
          </span>
          <span>
            Answers stay hidden until you play and respond
          </span>
        </div>
      </div>

      {/* Results List */}
      {matchingQuestions.length === 0 ? (
        <div className="bg-[#101E33] border border-white/10 rounded-xl p-8 text-center space-y-3">
          <p className="text-sm text-slate-300">
            No questions match &ldquo;{query}&rdquo; with the selected filters.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setCategoryFilter('all');
              setDifficultyFilter('all');
            }}
            className="px-4 py-2 text-xs font-semibold text-slate-100 bg-white/10 hover:bg-white/15 rounded-md transition-colors cursor-pointer"
          >
            Clear Search Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {visibleResults.map((q) => {
            const difficultyLabel =
              q.difficulty.charAt(0).toUpperCase() + q.difficulty.slice(1);
            return (
              <div
                key={q.id}
                className="bg-[#101E33] border border-white/10 rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-3 text-xs text-slate-400">
                    <span>
                      {getCategoryLabel(q.category)} · {difficultyLabel}
                    </span>
                    <button
                      type="button"
                      onClick={() => onPracticeQuestions([q])}
                      className="inline-flex items-center gap-1 text-amber-300 hover:text-amber-200 font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Play className="w-3 h-3 fill-current" />
                      <span>Answer This</span>
                    </button>
                  </div>

                  <p className="text-base font-semibold text-slate-100 leading-snug">
                    {q.prompt}
                  </p>
                </div>

                <div className="pt-3 border-t border-white/10 grid grid-cols-2 gap-1.5 text-xs text-slate-400">
                  {q.options.map((opt, idx) => (
                    <span key={idx} className="truncate">
                      {String.fromCharCode(65 + idx)}. {opt}
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
