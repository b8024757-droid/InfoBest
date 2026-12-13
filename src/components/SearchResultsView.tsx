import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  Compass,
  Copy,
  ExternalLink,
  FileSearch,
  FileText,
  Loader2,
  Moon,
  Pause,
  Play,
  Printer,
  RefreshCw,
  Search,
  Share2,
  ShieldCheck,
  Square,
  Sun,
  ThumbsDown,
  ThumbsUp,
  Volume2,
  WifiOff,
} from 'lucide-react';
import { fetchVerifiedPdfResources } from '../services/pdfResources';
import {
  getArticleFeedback,
  setArticleFeedback,
  ThemeMode,
} from '../services/storage';
import { detectTopicTheme } from '../services/topicThemes';
import {
  fetchOpenSearchSuggestions,
  fetchWikipediaArticle,
  WikipediaFetchError,
} from '../services/wikipedia';
import {
  FeedbackVote,
  FetchErrorKind,
  PdfResource,
  TopicThemeId,
  WikipediaArticle,
} from '../types/article';
import { Footer } from './Footer';
import { InfoBestLogo } from './InfoBestLogo';

interface SearchResultsViewProps {
  query: string;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onNavigateHome: () => void;
  onSearchTopic: (topic: string) => void;
  onTopicThemeDetected: (themeId: TopicThemeId) => void;
}

type SpeechStatus = 'idle' | 'playing' | 'paused';

export function SearchResultsView({
  query,
  theme,
  onToggleTheme,
  onNavigateHome,
  onSearchTopic,
  onTopicThemeDetected,
}: SearchResultsViewProps) {
  const [searchInput, setSearchInput] = useState(query);
  const [searchValidationError, setSearchValidationError] = useState<
    string | null
  >(null);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const searchFormRef = useRef<HTMLDivElement>(null);

  const [article, setArticle] = useState<WikipediaArticle | null>(null);
  const [pdfResources, setPdfResources] = useState<PdfResource[]>([]);
  const [loadingPdfs, setLoadingPdfs] = useState(false);
  const [loading, setLoading] = useState(true);
  const [errorKind, setErrorKind] = useState<FetchErrorKind | null>(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [retryCount, setRetryCount] = useState(0);
  const [imageFailed, setImageFailed] = useState(false);

  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied'>('idle');
  const [shareStatus, setShareStatus] = useState<'idle' | 'copied'>('idle');
  const [speechStatus, setSpeechStatus] = useState<SpeechStatus>('idle');
  const [printStatus, setPrintStatus] = useState<'idle' | 'ready'>('idle');
  const [feedback, setFeedback] = useState<FeedbackVote>(null);

  const activeRequestIdRef = useRef(0);

  useEffect(() => {
    setSearchInput(query);
    setSearchValidationError(null);
    setShowSuggestions(false);
    setActiveIndex(-1);
  }, [query]);

  useEffect(() => {
    const requestId = ++activeRequestIdRef.current;
    const controller = new AbortController();

    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeechStatus('idle');

    async function loadArticleAndPdfs() {
      const normalized = query.trim();
      if (!normalized) {
        onTopicThemeDetected('emerald');
        setErrorKind('not_found');
        setErrorMessage('Please enter a topic or question to search.');
        setLoading(false);
        return;
      }

      setLoading(true);
      setErrorKind(null);
      setErrorMessage('');
      setImageFailed(false);
      setPdfResources([]);

      try {
        const result = await fetchWikipediaArticle(
          normalized,
          controller.signal,
        );
        if (
          controller.signal.aborted ||
          activeRequestIdRef.current !== requestId
        ) {
          return;
        }

        const detectedTheme = detectTopicTheme({
          query: normalized,
          title: result.title,
          description: result.subtitle,
          categories: result.categories,
          introText: result.sections[0]?.paragraphs.join(' ') || '',
        });

        onTopicThemeDetected(detectedTheme);
        setArticle(result);
        setFeedback(getArticleFeedback(result.title));
        document.title = `${result.title} — InfoBest`;
        setLoading(false);

        setLoadingPdfs(true);
        const verifiedPdfs = await fetchVerifiedPdfResources(
          result.title,
          result.externalPdfUrls,
          controller.signal,
        );
        if (
          controller.signal.aborted ||
          activeRequestIdRef.current !== requestId
        ) {
          return;
        }
        setPdfResources(verifiedPdfs);
        setLoadingPdfs(false);
      } catch (err) {
        if (
          controller.signal.aborted ||
          activeRequestIdRef.current !== requestId
        ) {
          return;
        }
        onTopicThemeDetected('emerald');
        setArticle(null);
        setLoadingPdfs(false);
        if (err instanceof WikipediaFetchError) {
          setErrorKind(err.kind);
          setErrorMessage(err.message);
        } else {
          setErrorKind('network_error');
          setErrorMessage(
            'Unable to connect to Wikipedia. Please check your internet connection.',
          );
        }
        document.title = 'Search Error — InfoBest';
        setLoading(false);
      }
    }

    loadArticleAndPdfs();

    return () => {
      controller.abort();
    };
  }, [query, retryCount, onTopicThemeDetected]);

  useEffect(() => {
    return () => {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  useEffect(() => {
    const trimmed = searchInput.trim();
    if (
      trimmed.length < 2 ||
      trimmed.toLowerCase() === query.trim().toLowerCase()
    ) {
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
  }, [searchInput, query]);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (
        searchFormRef.current &&
        !searchFormRef.current.contains(e.target as Node)
      ) {
        setShowSuggestions(false);
      }
    }
    document.addEventListener('click', handleOutsideClick);
    return () => document.removeEventListener('click', handleOutsideClick);
  }, []);

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (activeIndex >= 0 && suggestions[activeIndex]) {
      setSearchValidationError(null);
      setShowSuggestions(false);
      onSearchTopic(suggestions[activeIndex]);
      return;
    }

    const trimmed = searchInput.trim();
    if (!trimmed) {
      setSearchValidationError('Enter a topic to search.');
      return;
    }

    setSearchValidationError(null);
    setShowSuggestions(false);
    onSearchTopic(trimmed);
  }

  function handleSearchKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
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

  function handleCopy() {
    if (!article) return;
    const bodyText = article.sections
      .map((section) => `${section.title}\n${section.paragraphs.join('\n\n')}`)
      .join('\n\n');
    const fullText = `${article.title}\n\n${bodyText}\n\nSource: ${article.url}`;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard
        .writeText(fullText)
        .then(() => {
          setCopyStatus('copied');
          window.setTimeout(() => setCopyStatus('idle'), 1800);
        })
        .catch(() => {});
    }
  }

  function getShareableInfoBestUrl(title: string): string {
    return `${window.location.origin}${window.location.pathname}?q=${encodeURIComponent(
      title,
    )}`;
  }

  function handleShare() {
    if (!article) return;
    const shareUrl = getShareableInfoBestUrl(article.title);
    if (navigator.share) {
      navigator
        .share({
          title: `${article.title} — InfoBest`,
          text: article.subtitle,
          url: shareUrl,
        })
        .catch(() => {});
    } else if (navigator.clipboard?.writeText) {
      navigator.clipboard
        .writeText(shareUrl)
        .then(() => {
          setShareStatus('copied');
          window.setTimeout(() => setShareStatus('idle'), 1800);
        })
        .catch(() => {});
    }
  }

  function handlePlaySpeech() {
    if (!article || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const bodyText = article.sections
      .map((section) => `${section.title}. ${section.paragraphs.join(' ')}`)
      .join(' ');
    const utterance = new SpeechSynthesisUtterance(
      `${article.title}. ${bodyText}`,
    );
    utterance.onend = () => setSpeechStatus('idle');
    utterance.onerror = () => setSpeechStatus('idle');
    setSpeechStatus('playing');
    window.speechSynthesis.speak(utterance);
  }

  function handlePauseSpeech() {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.pause();
    setSpeechStatus('paused');
  }

  function handleResumeSpeech() {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.resume();
    setSpeechStatus('playing');
  }

  function handleStopSpeech() {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    setSpeechStatus('idle');
  }

  function handlePrint() {
    setPrintStatus('ready');
    window.print();
    window.setTimeout(() => setPrintStatus('idle'), 1800);
  }

  function handleVote(vote: 'helpful' | 'not_helpful') {
    if (!article) return;
    setArticleFeedback(article.title, vote);
    setFeedback(vote);
  }

  const isSvgImage = Boolean(
    article?.imageUrl && /\.svg(\?|$)/i.test(article.imageUrl),
  );
  const speechSupported =
    typeof window !== 'undefined' && 'speechSynthesis' in window;

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface">
        <div className="max-w-6xl mx-auto px-gutter-md sm:px-page-margin py-gutter-sm flex flex-wrap items-center justify-between gap-gutter-md">
          <InfoBestLogo
            onClick={(e) => {
              e.preventDefault();
              onNavigateHome();
            }}
          />

          <div
            ref={searchFormRef}
            className="order-3 sm:order-2 w-full sm:w-auto sm:flex-1 sm:max-w-md relative"
          >
            <form
              onSubmit={handleSearchSubmit}
              role="search"
              noValidate
              className={`flex items-center gap-gutter-sm p-gutter-xs pl-gutter-md rounded-md bg-light-surface-container dark:bg-dark-surface-container border transition-colors duration-state-change ease-state-change ${
                searchValidationError
                  ? 'border-error'
                  : 'border-light-outline-variant dark:border-dark-outline-variant focus-within:border-light-primary dark:focus-within:border-dark-primary'
              }`}
            >
              <Search
                className="w-4 h-4 text-light-primary dark:text-dark-primary shrink-0"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => {
                  setSearchInput(e.target.value);
                  if (searchValidationError && e.target.value.trim()) {
                    setSearchValidationError(null);
                  }
                }}
                onKeyDown={handleSearchKeyDown}
                aria-label="Search Wikipedia topics"
                aria-invalid={Boolean(searchValidationError)}
                placeholder="Search another topic or question..."
                autoComplete="off"
                className="w-full bg-transparent border-0 focus:outline-none focus:ring-0 font-body text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant dark:placeholder:text-dark-on-surface-variant"
              />
              <button
                type="submit"
                aria-label="Submit search"
                className="px-gutter-md py-gutter-xs rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md transition-opacity duration-state-change ease-state-change hover:opacity-90 shrink-0 whitespace-nowrap"
              >
                Search
              </button>
            </form>

            {searchValidationError && (
              <p
                role="alert"
                className="mt-gutter-xs font-body text-body-sm text-error"
              >
                {searchValidationError}
              </p>
            )}

            {showSuggestions && suggestions.length > 0 && (
              <ul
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
                    className={`px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-sm cursor-pointer transition-colors duration-state-change ease-state-change ${
                      idx === activeIndex
                        ? 'bg-light-surface-container-high dark:bg-dark-surface-container-high'
                        : 'hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high'
                    }`}
                  >
                    <span className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface truncate">
                      {title}
                    </span>
                    <span className="font-label text-label-sm text-light-primary dark:text-dark-primary shrink-0">
                      Wikipedia
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <nav
            aria-label="Results navigation"
            className="order-2 sm:order-3 flex items-center gap-gutter-sm shrink-0"
          >
            <button
              type="button"
              onClick={onNavigateHome}
              className="hidden md:inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary transition-colors duration-state-change ease-state-change whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Home</span>
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={
                theme === 'dark'
                  ? 'Switch to light mode'
                  : 'Switch to dark mode'
              }
              className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant transition-colors duration-state-change ease-state-change hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high shrink-0"
            >
              <Sun className="w-5 h-5 hidden dark:block" aria-hidden="true" />
              <Moon className="w-5 h-5 block dark:hidden" aria-hidden="true" />
            </button>
          </nav>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-gutter-md sm:px-page-margin py-gutter-xl">
        {loading && (
          <div className="p-gutter-xl rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col items-center justify-center gap-gutter-md text-center py-section">
            <Loader2
              className="w-8 h-8 text-light-primary dark:text-dark-primary animate-spin"
              aria-hidden="true"
            />
            <p className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
              Retrieving article from Wikipedia...
            </p>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Fetching verified content and imagery.
            </p>
          </div>
        )}

        {!loading && errorKind && (
          <div className="p-gutter-xl rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col items-center justify-center gap-gutter-md text-center py-section">
            <span className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container">
              {errorKind === 'network_error' ? (
                <WifiOff className="w-6 h-6" aria-hidden="true" />
              ) : (
                <FileSearch className="w-6 h-6" aria-hidden="true" />
              )}
            </span>
            <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
              {errorKind === 'network_error'
                ? 'Unable to connect to Wikipedia'
                : 'No matching Wikipedia article found'}
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-md">
              {errorKind === 'network_error'
                ? errorMessage
                : 'Check the spelling or try a broader encyclopedia term.'}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-gutter-sm">
              {errorKind === 'network_error' && (
                <button
                  type="button"
                  onClick={() => setRetryCount((c) => c + 1)}
                  className="inline-flex items-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-90"
                >
                  <RefreshCw className="w-4 h-4" aria-hidden="true" />
                  <span>Try Again</span>
                </button>
              )}
              <button
                type="button"
                onClick={onNavigateHome}
                className={`inline-flex items-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded-md font-label text-label-lg transition-colors ${
                  errorKind === 'network_error'
                    ? 'bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary'
                    : 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:opacity-90'
                }`}
              >
                Return to Homepage
              </button>
            </div>
          </div>
        )}

        {!loading && !errorKind && article && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
            <article className="lg:col-span-8 flex flex-col gap-gutter-lg">
              <header className="flex flex-col gap-gutter-sm pb-gutter-md border-b border-light-outline-variant dark:border-dark-outline-variant">
                <div className="flex flex-wrap items-center gap-gutter-sm">
                  <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container font-label text-label-sm">
                    <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>
                      {article.isDisambiguation
                        ? 'Disambiguation Page'
                        : 'Wikipedia Article'}
                    </span>
                  </span>
                  <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {article.subtitle}
                  </span>
                </div>

                <h1 className="font-editorial font-bold text-headline-lg-mobile md:text-headline-lg text-light-on-surface dark:text-dark-on-surface text-balance">
                  {article.title}
                </h1>
              </header>

              <div className="no-print flex flex-wrap items-center justify-between gap-gutter-sm p-gutter-sm rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
                <div className="flex flex-wrap items-center gap-gutter-sm">
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-xs rounded bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md transition-colors duration-state-change ease-state-change hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high hover:border-light-primary dark:hover:border-dark-primary whitespace-nowrap shrink-0"
                  >
                    {copyStatus === 'copied' ? (
                      <Check
                        className="w-4 h-4 text-light-primary dark:text-dark-primary"
                        aria-hidden="true"
                      />
                    ) : (
                      <Copy
                        className="w-4 h-4 text-light-primary dark:text-dark-primary"
                        aria-hidden="true"
                      />
                    )}
                    <span>
                      {copyStatus === 'copied' ? 'Copied!' : 'Copy Content'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={handleShare}
                    className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-xs rounded bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md transition-colors duration-state-change ease-state-change hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high hover:border-light-primary dark:hover:border-dark-primary whitespace-nowrap shrink-0"
                  >
                    <Share2
                      className="w-4 h-4 text-light-primary dark:text-dark-primary"
                      aria-hidden="true"
                    />
                    <span>
                      {shareStatus === 'copied' ? 'Link Copied!' : 'Share'}
                    </span>
                  </button>

                  {speechSupported && speechStatus === 'idle' && (
                    <button
                      type="button"
                      onClick={handlePlaySpeech}
                      className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-xs rounded bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md transition-colors duration-state-change ease-state-change hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high hover:border-light-primary dark:hover:border-dark-primary whitespace-nowrap shrink-0"
                    >
                      <Volume2
                        className="w-4 h-4 text-light-primary dark:text-dark-primary"
                        aria-hidden="true"
                      />
                      <span>Listen</span>
                    </button>
                  )}

                  {speechSupported && speechStatus === 'playing' && (
                    <>
                      <button
                        type="button"
                        onClick={handlePauseSpeech}
                        className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-xs rounded bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container border border-light-primary dark:border-dark-primary font-label text-label-md transition-colors duration-state-change ease-state-change whitespace-nowrap shrink-0"
                      >
                        <Pause className="w-4 h-4" aria-hidden="true" />
                        <span>Pause</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleStopSpeech}
                        aria-label="Stop audio"
                        className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-xs rounded bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md transition-colors duration-state-change ease-state-change hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high whitespace-nowrap shrink-0"
                      >
                        <Square className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Stop</span>
                      </button>
                    </>
                  )}

                  {speechSupported && speechStatus === 'paused' && (
                    <>
                      <button
                        type="button"
                        onClick={handleResumeSpeech}
                        className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-xs rounded bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container border border-light-primary dark:border-dark-primary font-label text-label-md transition-colors duration-state-change ease-state-change whitespace-nowrap shrink-0"
                      >
                        <Play className="w-4 h-4" aria-hidden="true" />
                        <span>Resume</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleStopSpeech}
                        aria-label="Stop audio"
                        className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-xs rounded bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md transition-colors duration-state-change ease-state-change hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high whitespace-nowrap shrink-0"
                      >
                        <Square className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Stop</span>
                      </button>
                    </>
                  )}

                  <button
                    type="button"
                    onClick={handlePrint}
                    className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-xs rounded bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md transition-colors duration-state-change ease-state-change hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high hover:border-light-primary dark:hover:border-dark-primary whitespace-nowrap shrink-0"
                  >
                    <Printer
                      className="w-4 h-4 text-light-primary dark:text-dark-primary"
                      aria-hidden="true"
                    />
                    <span>
                      {printStatus === 'ready' ? 'Print Ready' : 'Print'}
                    </span>
                  </button>
                </div>
              </div>

              {article.alternativeMatches.length > 0 &&
                article.isDisambiguation && (
                  <section className="no-print p-gutter-lg rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-primary dark:border-dark-primary flex flex-col gap-gutter-md">
                    <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                      Did you mean one of these articles?
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
                      {article.alternativeMatches.map((match) => (
                        <button
                          key={match.title}
                          type="button"
                          onClick={() => onSearchTopic(match.title)}
                          className="text-left p-gutter-sm rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary transition-colors duration-state-change ease-state-change flex flex-col gap-gutter-xs"
                        >
                          <span className="font-label text-label-md text-light-primary dark:text-dark-primary">
                            {match.title}
                          </span>
                          {match.snippet && (
                            <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant line-clamp-2">
                              {match.snippet}
                            </span>
                          )}
                        </button>
                      ))}
                    </div>
                  </section>
                )}

              {article.imageUrl && !imageFailed && (
                <figure className="rounded-lg overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container dark:bg-dark-surface-container">
                  <div className={isSvgImage ? 'bg-light-surface p-gutter-md' : ''}>
                    <img
                      src={article.imageUrl}
                      alt={article.imageAlt}
                      referrerPolicy="no-referrer"
                      onError={() => setImageFailed(true)}
                      className={`w-full h-72 sm:h-80 ${
                        isSvgImage ? 'object-contain' : 'object-cover'
                      }`}
                    />
                  </div>
                  <figcaption className="px-gutter-md py-gutter-sm font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap items-center justify-between gap-gutter-xs">
                    <span>
                      Original topic imagery retrieved via Wikipedia
                      {article.imageAttribution?.artist
                        ? ` · ${article.imageAttribution.artist}`
                        : ''}
                      {article.imageAttribution?.license
                        ? ` (${article.imageAttribution.license})`
                        : ''}
                      .
                    </span>
                    {article.imageAttribution?.descriptionUrl && (
                      <a
                        href={article.imageAttribution.descriptionUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="no-print text-light-primary dark:text-dark-primary hover:underline"
                      >
                        Image Details
                      </a>
                    )}
                  </figcaption>
                </figure>
              )}

              <div className="article-editorial flex flex-col gap-gutter-lg max-w-[75ch]">
                {article.sections.map((section) => (
                  <section
                    key={section.title}
                    className="flex flex-col"
                  >
                    <h2 className="font-editorial font-semibold text-headline-md text-light-on-surface dark:text-dark-on-surface mb-3">
                      {section.title}
                    </h2>
                    {section.paragraphs.map((paragraph, index) => (
                      <p
                        key={index}
                        className="text-light-on-surface dark:text-dark-on-surface text-pretty"
                      >
                        {paragraph}
                      </p>
                    ))}
                  </section>
                ))}
              </div>

              <div className="hidden print-only border-t border-light-outline-variant pt-gutter-md text-body-sm">
                <p>
                  Source: Wikipedia ({article.url}) — Licensed under Creative
                  Commons Attribution-ShareAlike 4.0 (CC BY-SA 4.0).
                </p>
              </div>

              <div className="no-print p-gutter-lg rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
                <div className="flex flex-col gap-gutter-xs">
                  <span className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                    Read the complete encyclopedia entry
                  </span>
                  <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Retrieved from Wikipedia under Creative Commons CC BY-SA 4.0.
                  </span>
                </div>
                <a
                  href={article.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg transition-opacity duration-state-change ease-state-change hover:opacity-90 whitespace-nowrap shrink-0"
                >
                  <span>Explore More</span>
                  <ExternalLink className="w-4 h-4" aria-hidden="true" />
                </a>
              </div>

              {!article.isDisambiguation &&
                article.alternativeMatches.length > 0 && (
                  <section className="no-print p-gutter-lg rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-md">
                    <h2 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                      Other Matching Wikipedia Articles
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
                      {article.alternativeMatches.map((match) => (
                        <button
                          key={match.title}
                          type="button"
                          onClick={() => onSearchTopic(match.title)}
                          className="text-left p-gutter-sm rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary transition-colors duration-state-change ease-state-change flex flex-col gap-gutter-xs"
                        >
                          <span className="font-label text-label-md text-light-primary dark:text-dark-primary">
                            {match.title}
                          </span>
                          {match.snippet && (
                            <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant line-clamp-2">
                              {match.snippet}
                            </span>
                          )}
                        </button>
                      ))}
                    </div>
                  </section>
                )}

              {article.relatedTopics.length > 0 && (
                <section className="no-print p-gutter-lg rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-md">
                  <div className="flex items-center justify-between gap-gutter-sm">
                    <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                      Related Topics
                    </h2>
                    <Compass
                      className="w-5 h-5 text-light-primary dark:text-dark-primary"
                      aria-hidden="true"
                    />
                  </div>
                  <div className="flex flex-wrap gap-gutter-sm">
                    {article.relatedTopics.map((topic) => (
                      <button
                        key={topic}
                        type="button"
                        onClick={() => onSearchTopic(topic)}
                        className="inline-flex items-center px-gutter-md py-gutter-xs rounded-full bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md hover:border-light-primary dark:hover:border-dark-primary hover:text-light-primary dark:hover:text-dark-primary transition-colors duration-state-change ease-state-change whitespace-nowrap"
                      >
                        {topic}
                      </button>
                    ))}
                  </div>
                </section>
              )}

              <div className="no-print p-gutter-lg rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
                <div className="flex flex-col gap-gutter-xs">
                  <span className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                    Was this article helpful?
                  </span>
                  <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {feedback === 'helpful'
                      ? 'Marked as helpful. Thank you for your feedback.'
                      : feedback === 'not_helpful'
                      ? 'Marked as not helpful. Try exploring related topics.'
                      : 'Your feedback is saved locally in this browser.'}
                  </span>
                </div>
                <div className="flex items-center gap-gutter-sm">
                  <button
                    type="button"
                    aria-pressed={feedback === 'helpful'}
                    onClick={() => handleVote('helpful')}
                    className={`inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-md font-label text-label-md transition-colors duration-state-change ease-state-change whitespace-nowrap shrink-0 border ${
                      feedback === 'helpful'
                        ? 'bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container border-light-primary dark:border-dark-primary'
                        : 'bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary'
                    }`}
                  >
                    <ThumbsUp
                      className="w-4 h-4 text-light-primary dark:text-dark-primary"
                      aria-hidden="true"
                    />
                    <span>Helpful</span>
                  </button>
                  <button
                    type="button"
                    aria-pressed={feedback === 'not_helpful'}
                    onClick={() => handleVote('not_helpful')}
                    className={`inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-md font-label text-label-md transition-colors duration-state-change ease-state-change whitespace-nowrap shrink-0 border ${
                      feedback === 'not_helpful'
                        ? 'bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface border-light-primary dark:border-dark-primary'
                        : 'bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary'
                    }`}
                  >
                    <ThumbsDown
                      className="w-4 h-4 text-light-on-surface-variant dark:text-dark-on-surface-variant"
                      aria-hidden="true"
                    />
                    <span>Not Helpful</span>
                  </button>
                </div>
              </div>
            </article>

            <aside className="lg:col-span-4 flex flex-col gap-gutter-lg">
              <section className="p-gutter-lg rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-md">
                <header className="flex items-center justify-between gap-gutter-sm">
                  <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                    PDF Study Resources
                  </h2>
                  <FileText
                    className="w-5 h-5 text-light-primary dark:text-dark-primary"
                    aria-hidden="true"
                  />
                </header>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Verified downloadable PDF documents associated with this topic.
                </p>

                {loadingPdfs ? (
                  <div className="flex items-center gap-gutter-xs font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    <Loader2
                      className="w-4 h-4 animate-spin text-light-primary dark:text-dark-primary"
                      aria-hidden="true"
                    />
                    <span>Checking available PDFs...</span>
                  </div>
                ) : pdfResources.length > 0 ? (
                  <ul className="flex flex-col gap-gutter-sm">
                    {pdfResources.map((res) => (
                      <li key={res.url}>
                        <a
                          href={res.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center justify-between gap-gutter-sm p-gutter-sm rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary transition-colors duration-state-change ease-state-change"
                        >
                          <span className="flex flex-col min-w-0">
                            <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface truncate">
                              {res.title}
                            </span>
                            <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                              {res.subtitle} · {res.sourceLabel}
                            </span>
                          </span>
                          <ExternalLink
                            className="w-4 h-4 text-light-primary dark:text-dark-primary shrink-0"
                            aria-hidden="true"
                          />
                        </a>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    No additional external PDF documents are currently available
                    for this topic.
                  </p>
                )}
              </section>

              <section className="p-gutter-lg rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-sm">
                <header className="flex items-center justify-between gap-gutter-sm">
                  <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                    Source Attribution
                  </h2>
                  <ShieldCheck
                    className="w-5 h-5 text-light-primary dark:text-dark-primary"
                    aria-hidden="true"
                  />
                </header>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Text and media are fetched directly from the official
                  Wikipedia REST &amp; Action APIs without AI modification,
                  licensed under{' '}
                  <a
                    href="https://creativecommons.org/licenses/by-sa/4.0/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-light-primary dark:text-dark-primary hover:underline"
                  >
                    CC BY-SA 4.0
                  </a>
                  .
                </p>
              </section>
            </aside>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
