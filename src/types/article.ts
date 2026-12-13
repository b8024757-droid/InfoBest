export interface ArticleSection {
  title: string;
  paragraphs: string[];
}

export interface SearchMatch {
  title: string;
  snippet: string;
}

export interface PdfResource {
  title: string;
  subtitle: string;
  url: string;
  sourceLabel: string;
}

export interface ImageAttribution {
  artist: string | null;
  license: string | null;
  licenseUrl: string | null;
  descriptionUrl: string | null;
}

export interface WikipediaArticle {
  title: string;
  subtitle: string;
  url: string;
  isDisambiguation: boolean;
  imageUrl: string | null;
  imageAlt: string;
  imageAttribution: ImageAttribution | null;
  sections: ArticleSection[];
  categories: string[];
  relatedTopics: string[];
  alternativeMatches: SearchMatch[];
  externalPdfUrls: string[];
}

export type FetchErrorKind = 'not_found' | 'network_error';

export type FeedbackVote = 'helpful' | 'not_helpful' | null;

export type TopicThemeId =
  | 'emerald'
  | 'skyBlue'
  | 'royalBlue'
  | 'purple'
  | 'red'
  | 'orange'
  | 'yellow'
  | 'pink'
  | 'brown'
  | 'turquoise'
  | 'gold'
  | 'silver'
  | 'lavender'
  | 'coral'
  | 'lime'
  | 'iceBlue';
