import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Atom,
  ChevronDown,
  Cpu,
  Globe2,
  GraduationCap,
  HeartPulse,
  History,
  Landmark,
  Moon,
  Search,
  Sparkles,
  Sun,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import {
  POPULAR_TOPICS,
  SUBJECT_CATEGORIES,
  TRY_TOPICS,
} from '../data/topics';
import { ThemeMode } from '../services/storage';
import { fetchOpenSearchSuggestions } from '../services/wikipedia';
import { Footer } from './Footer';
import { InfoBestLogo } from './InfoBestLogo';

interface HomepageViewProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  history: string[];
  onRemoveHistoryItem: (term: string) => void;
  onClearHistory: () => void;
  onSearchTopic: (topic: string) => void;
}

const CATEGORY_ICONS = {
  science: Atom,
  technology: Cpu,
  history: Landmark,
  geography: Globe2,
  education: GraduationCap,
  health: HeartPulse,
} as const;

export function HomepageView({
  theme,
  onToggleTheme,
  history,
  onRemoveHistoryItem,
  onClearHistory,
  onSearchTopic,
}: HomepageViewProps) {
  const [query, setQuery] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(
    null,
  );
  const searchContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      setShowSuggestions(false);
      setActiveIndex(-1);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const results = await fetchOpenSearchSuggestions(
          trimmed,
          controller.signal,
        );
        setSuggestions(results.slice(0, 6));
        setShowSuggestions(results.length > 0);
        setActiveIndex(-1);
      } catch {
      }
    }, 250);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target as Node)
      ) {
        setShowSuggestions(false);
      }
    }
    document.addEventListener('click', handleOutsideClick);
    return () => document.removeEventListener('click', handleOutsideClick);
  }, []);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (activeIndex >= 0 && suggestions[activeIndex]) {
      setValidationError(null);
      setShowSuggestions(false);
      onSearchTopic(suggestions[activeIndex]);
      return;
    }

    const trimmed = query.trim();
    if (!trimmed) {
      setValidationError('Please enter a topic or question to search.');
      return;
    }

    setValidationError(null);
    setShowSuggestions(false);
    onSearchTopic(trimmed);
  }

  function handleQueryChange(value: string) {
    setQuery(value);
    if (validationError && value.trim()) {
      setValidationError(null);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!showSuggestions || suggestions.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) =>
        prev <= 0 ? suggestions.length - 1 : prev - 1,
      );
    } else if (e.key === 'Escape') {
      setShowSuggestions(false);
      setActiveIndex(-1);
    }
  }

  const activeCategory = SUBJECT_CATEGORIES.find(
    (category) => category.id === selectedCategoryId,
  );

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface">
        <div className="max-w-6xl mx-auto px-gutter-md sm:px-page-margin h-16 flex items-center justify-between gap-gutter-md">
          <InfoBestLogo
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />

          <nav
            aria-label="Primary navigation"
            className="flex items-center gap-gutter-md"
          >
            <a
              href="#categories"
              className="hidden sm:inline-block font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors duration-state-change ease-state-change whitespace-nowrap shrink-0"
            >
              Categories
            </a>
            <button
              type="button"
              onClick={() => onSearchTopic('Photosynthesis')}
              className="hidden sm:inline-block font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors duration-state-change ease-state-change whitespace-nowrap shrink-0"
            >
              Sample Article
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={
                theme === 'dark'
                  ? 'Switch to light mode'
                  : 'Switch to dark mode'
              }
              className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant transition-colors duration-state-change ease-state-change hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary shrink-0"
            >
              <Sun className="w-5 h-5 hidden dark:block" aria-hidden="true" />
              <Moon className="w-5 h-5 block dark:hidden" aria-hidden="true" />
            </button>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <section className="max-w-4xl mx-auto px-gutter-md sm:px-page-margin pt-section pb-gutter-xl text-center">
          <div className="flex flex-col items-center gap-gutter-md mb-gutter-xl">
            <h1 className="font-headline text-display-lg-mobile md:text-display-lg text-light-on-surface dark:text-dark-on-surface text-balance">
              Knowledge at your fingertips.
            </h1>
            <p className="font-body text-body-md md:text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-2xl text-pretty">
              Search any topic to read verified encyclopedia articles and images
              retrieved directly from Wikipedia.
            </p>
          </div>

          <div
            ref={searchContainerRef}
            className="max-w-2xl mx-auto relative text-left"
          >
            <form
              onSubmit={handleSubmit}
              role="search"
              noValidate
              className={`flex items-center gap-gutter-sm p-gutter-sm pl-gutter-md sm:pl-gutter-lg rounded-lg bg-light-surface-container dark:bg-dark-surface-container border transition-colors duration-state-change ease-state-change ${
                validationError
                  ? 'border-error'
                  : 'border-light-outline-variant dark:border-dark-outline-variant focus-within:border-light-primary dark:focus-within:border-dark-primary'
              }`}
            >
              <Search
                className="w-5 h-5 text-light-primary dark:text-dark-primary shrink-0"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => handleQueryChange(e.target.value)}
                onFocus={() => {
                  if (suggestions.length > 0) setShowSuggestions(true);
                }}
                onKeyDown={handleKeyDown}
                autoComplete="off"
                aria-label="Search Wikipedia"
                aria-invalid={Boolean(validationError)}
                placeholder="Search any topic, person, or question..."
                role="combobox"
                aria-expanded={showSuggestions}
                aria-autocomplete="list"
                aria-controls="hero-search-suggestions"
                className="w-full bg-transparent border-0 focus:outline-none focus:ring-0 font-body text-body-md sm:text-body-lg text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant dark:placeholder:text-dark-on-surface-variant"
              />
              <button
                type="submit"
                aria-label="Submit search"
                className="px-gutter-md sm:px-gutter-lg py-gutter-sm rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg transition-opacity duration-state-change ease-state-change hover:opacity-90 shrink-0 whitespace-nowrap"
              >
                Explore
              </button>
            </form>

            {validationError && (
              <p
                role="alert"
                className="mt-gutter-xs font-body text-body-sm text-error px-gutter-xs"
              >
                {validationError}
              </p>
            )}

            {showSuggestions && suggestions.length > 0 && (
              <ul
                id="hero-search-suggestions"
                role="listbox"
                aria-label="Search suggestions"
                className="absolute left-0 right-0 z-20 mt-gutter-xs rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant divide-y divide-light-outline-variant dark:divide-dark-outline-variant overflow-hidden shadow-lg"
              >
                {suggestions.map((title, idx) => (
                  <li
                    key={title}
                    role="option"
                    aria-selected={idx === activeIndex}
                    onClick={() => {
                      setShowSuggestions(false);
                      onSearchTopic(title);
                    }}
                    className={`px-gutter-lg py-gutter-sm flex items-center justify-between gap-gutter-sm cursor-pointer transition-colors duration-state-change ease-state-change ${
                      idx === activeIndex
                        ? 'bg-light-surface-container-high dark:bg-dark-surface-container-high'
                        : 'hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high'
                    }`}
                  >
                    <span className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                      {title}
                    </span>
                    <span className="font-label text-label-sm text-light-primary dark:text-dark-primary">
                      Wikipedia
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="max-w-2xl mx-auto mt-gutter-md flex flex-wrap items-center justify-center gap-gutter-sm">
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Try:
            </span>
            {TRY_TOPICS.map((topic) => (
              <button
                key={topic}
                type="button"
                onClick={() => onSearchTopic(topic)}
                className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm transition-colors duration-state-change ease-state-change hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high hover:border-light-primary dark:hover:border-dark-primary whitespace-nowrap shrink-0"
              >
                {topic}
              </button>
            ))}
          </div>
        </section>

        <section className="max-w-6xl mx-auto px-gutter-md sm:px-page-margin pb-gutter-xl">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg">
            <div className="p-gutter-lg rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between gap-gutter-sm">
                <div className="flex items-center gap-gutter-sm">
                  <History
                    className="w-4 h-4 text-light-primary dark:text-dark-primary"
                    aria-hidden="true"
                  />
                  <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                    Recent Searches
                  </h2>
                </div>
                {history.length > 0 && (
                  <button
                    type="button"
                    onClick={onClearHistory}
                    className="inline-flex items-center gap-gutter-xs font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary transition-colors duration-state-change ease-state-change whitespace-nowrap shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Clear History</span>
                  </button>
                )}
              </div>

              {history.length > 0 ? (
                <div className="flex flex-wrap items-center gap-gutter-sm">
                  {history.map((term) => (
                    <span
                      key={term}
                      className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md"
                    >
                      <button
                        type="button"
                        onClick={() => onSearchTopic(term)}
                        className="hover:text-light-primary dark:hover:text-dark-primary transition-colors duration-state-change ease-state-change whitespace-nowrap"
                      >
                        {term}
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveHistoryItem(term)}
                        aria-label={`Remove ${term}`}
                        className="text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface ml-0.5 leading-none"
                      >
                        &times;
                      </button>
                    </span>
                  ))}
                </div>
              ) : (
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Your recent Wikipedia searches will appear here.
                </p>
              )}
            </div>

            <div className="p-gutter-lg rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-md">
              <div className="flex items-center gap-gutter-sm">
                <TrendingUp
                  className="w-4 h-4 text-light-primary dark:text-dark-primary"
                  aria-hidden="true"
                />
                <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  Popular Topics
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-gutter-sm">
                <button
                  type="button"
                  onClick={() => onSearchTopic('Solar System')}
                  className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container font-label text-label-md transition-opacity duration-state-change ease-state-change hover:opacity-90 whitespace-nowrap shrink-0"
                >
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Solar System</span>
                </button>
                {POPULAR_TOPICS.map((topic) => (
                  <button
                    key={topic}
                    type="button"
                    onClick={() => onSearchTopic(topic)}
                    className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md transition-colors duration-state-change ease-state-change hover:border-light-primary dark:hover:border-dark-primary whitespace-nowrap shrink-0"
                  >
                    {topic}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section
          id="categories"
          className="max-w-6xl mx-auto px-gutter-md sm:px-page-margin pb-section"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-sm mb-gutter-lg">
            <div>
              <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                Browse by Subject
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Select a discipline to explore curated Wikipedia topics.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-md items-stretch">
            {SUBJECT_CATEGORIES.map((category) => {
              const Icon =
                CATEGORY_ICONS[category.id as keyof typeof CATEGORY_ICONS];
              const isSelected = selectedCategoryId === category.id;
              return (
                <button
                  key={category.id}
                  type="button"
                  aria-expanded={isSelected}
                  onClick={() =>
                    setSelectedCategoryId((prev) =>
                      prev === category.id ? null : category.id,
                    )
                  }
                  className={`group h-full text-left p-gutter-lg rounded-lg border flex flex-col gap-gutter-md transition-colors duration-state-change ease-state-change ${
                    isSelected
                      ? 'bg-light-surface-container-high dark:bg-dark-surface-container-high border-light-primary dark:border-dark-primary'
                      : 'bg-light-surface-container dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high hover:border-light-primary dark:hover:border-dark-primary'
                  }`}
                >
                  <div className="w-full flex items-center justify-between">
                    <span className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container">
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </span>
                    {isSelected ? (
                      <ChevronDown
                        className="w-4 h-4 text-light-primary dark:text-dark-primary"
                        aria-hidden="true"
                      />
                    ) : (
                      <ArrowUpRight
                        className="w-4 h-4 text-light-on-surface-variant dark:text-dark-on-surface-variant transition-transform duration-state-change ease-state-change group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                        aria-hidden="true"
                      />
                    )}
                  </div>
                  <div className="flex flex-col gap-gutter-xs">
                    <h3 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                      {category.title}
                    </h3>
                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {category.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {activeCategory && (
            <div className="mt-gutter-lg p-gutter-lg rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-primary dark:border-dark-primary flex flex-col gap-gutter-md">
              <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                <div>
                  <h3 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                    {activeCategory.title} Topics
                  </h3>
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Select any topic below to retrieve its live Wikipedia article.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedCategoryId(null)}
                  className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
                >
                  Close
                </button>
              </div>
              <div className="flex flex-wrap gap-gutter-sm">
                {activeCategory.topics.map((topic) => (
                  <button
                    key={topic}
                    type="button"
                    onClick={() => onSearchTopic(topic)}
                    className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md hover:border-light-primary dark:hover:border-dark-primary hover:text-light-primary dark:hover:text-dark-primary transition-colors duration-state-change ease-state-change whitespace-nowrap"
                  >
                    {topic}
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>
      </main>

      <Footer />
    </div>
  );
}
