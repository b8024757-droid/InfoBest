import { useEffect, useState } from 'react';
import { HomepageView } from './components/HomepageView';
import { SearchResultsView } from './components/SearchResultsView';
import {
  addSearchHistory,
  applyThemeToDom,
  clearSearchHistory,
  getSearchHistory,
  readStoredTheme,
  removeSearchHistoryItem,
  ThemeMode,
} from './services/storage';
import { applyTopicTheme } from './services/topicThemes';
import { TopicThemeId } from './types/article';

function readQueryFromUrl(): string | null {
  const params = new URLSearchParams(window.location.search);
  const q = params.get('q');
  return q && q.trim() ? q.trim() : null;
}

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(() => readStoredTheme());
  const [topicTheme, setTopicTheme] = useState<TopicThemeId>('emerald');
  const [activeQuery, setActiveQuery] = useState<string | null>(() =>
    readQueryFromUrl(),
  );
  const [history, setHistory] = useState<string[]>(() => getSearchHistory());

  useEffect(() => {
    applyThemeToDom(theme);
    applyTopicTheme(activeQuery ? topicTheme : 'emerald', theme);
  }, [theme, topicTheme, activeQuery]);

  useEffect(() => {
    function handlePopState() {
      const q = readQueryFromUrl();
      setActiveQuery(q);
      if (!q) {
        setTopicTheme('emerald');
        document.title = 'InfoBest — Knowledge at your fingertips.';
      }
    }
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  function handleToggleTheme() {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }

  function handleSearchTopic(topic: string) {
    const trimmed = topic.trim();
    if (!trimmed) return;
    const updatedHistory = addSearchHistory(trimmed);
    setHistory(updatedHistory);
    setActiveQuery(trimmed);

    const nextUrl = `${window.location.pathname}?q=${encodeURIComponent(trimmed)}`;
    window.history.pushState({ q: trimmed }, '', nextUrl);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleNavigateHome() {
    setActiveQuery(null);
    setTopicTheme('emerald');
    document.title = 'InfoBest — Knowledge at your fingertips.';
    window.history.pushState({}, '', window.location.pathname);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleRemoveHistoryItem(term: string) {
    setHistory(removeSearchHistoryItem(term));
  }

  function handleClearHistory() {
    setHistory(clearSearchHistory());
  }

  if (activeQuery) {
    return (
      <SearchResultsView
        query={activeQuery}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        onNavigateHome={handleNavigateHome}
        onSearchTopic={handleSearchTopic}
        onTopicThemeDetected={setTopicTheme}
      />
    );
  }

  return (
    <HomepageView
      theme={theme}
      onToggleTheme={handleToggleTheme}
      history={history}
      onRemoveHistoryItem={handleRemoveHistoryItem}
      onClearHistory={handleClearHistory}
      onSearchTopic={handleSearchTopic}
    />
  );
}
