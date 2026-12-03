export interface TechnologyLanguage {
  name: string;
  logo: string;
  color: string;
  lines: number;
  files: number;
  characters: number;
  words: number;
  nonblankLines?: number;
  scanned: boolean;
  estimated: boolean;
}

export interface TechnologyFramework {
  name: string;
  logo: string;
  color: string;
  repositories: number;
  lines: number;
  estimated: boolean;
}

export interface PortfolioTotals {
  lines: number;
  nonblankLines: number;
  blankLines: number;
  failedRepositories: number;
  characters: number;
  files: number;
  words: number;
  repositories: number;
  ownedRepositories: number;
  contributorRepositories: number;
  stars: number;
  forks: number;
  lunarXEstimatedCharacters: number;
  lunarXEstimatedWords: number;
}

export interface GitHubRepositoryCard {
  name: string;
  fullName: string;
  url: string;
  description: string | null;
  language: string | null;
  updatedAt: string | null;
  stars: number | null;
  forks: number | null;
  source: string;
}

export interface PortfolioPageContext {
  [key: string]: any;
  projects: any[];
  languageCards: TechnologyLanguage[];
  frameworkCards: TechnologyFramework[];
  portfolioTotals: PortfolioTotals;
  codeStatsStatus: "loading" | "ready" | "unavailable";
  codeStatsGeneratedAt: string | null;
  githubStatus: "loading" | "ready" | "unavailable";
  githubActivity: {
    available: boolean;
    totalCommits: number;
    currentStreakDays: number;
    longestStreakDays: number;
    streakBasis: string;
  } | null;
  githubRepositories: GitHubRepositoryCard[];
  favoriteCategories: any[];
  favoriteItems: any[];
  live: {
    animeGenres?: any[];
    [key: string]: any;
  };
}
