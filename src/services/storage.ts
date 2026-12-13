import { FeedbackVote } from '../types/article';

const THEME_KEY = 'infobest_theme';
const HISTORY_KEY = 'infobest_search_history';
const FEEDBACK_KEY = 'infobest_article_feedback';

export type ThemeMode = 'dark' | 'light';

export function readStoredTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    return saved === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

export function applyThemeToDom(theme: ThemeMode): void {
  if (theme === 'dark') {
    document.documentElement.classList.add('dark');
  } else {
    document.documentElement.classList.remove('dark');
  }
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
  }
}

export function getSearchHistory(): string[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string')
      : [];
  } catch {
    return [];
  }
}

export function addSearchHistory(query: string): string[] {
  const trimmed = query.trim();
  if (!trimmed) return getSearchHistory();
  const next = [
    trimmed,
    ...getSearchHistory().filter(
      (item) => item.toLowerCase() !== trimmed.toLowerCase(),
    ),
  ].slice(0, 8);
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
  } catch {
  }
  return next;
}

export function removeSearchHistoryItem(term: string): string[] {
  const next = getSearchHistory().filter((item) => item !== term);
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
  } catch {
  }
  return next;
}

export function clearSearchHistory(): string[] {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify([]));
  } catch {
  }
  return [];
}

export function getArticleFeedback(title: string): FeedbackVote {
  try {
    const raw = localStorage.getItem(FEEDBACK_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, FeedbackVote>) : {};
    return map[title] ?? null;
  } catch {
    return null;
  }
}

export function setArticleFeedback(
  title: string,
  vote: Exclude<FeedbackVote, null>,
): void {
  try {
    const raw = localStorage.getItem(FEEDBACK_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, FeedbackVote>) : {};
    map[title] = vote;
    localStorage.setItem(FEEDBACK_KEY, JSON.stringify(map));
  } catch {
  }
}
