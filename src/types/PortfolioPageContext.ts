export interface TechnologyLanguage {
  name: string;
  logo: string;
  lines: number;
  files: number;
  characters: number;
  words: number;
}

export interface TechnologyFramework {
  name: string;
  logo: string;
  repositories: number;
}

export interface PortfolioTotals {
  lines: number;
  characters: number;
  files: number;
  words: number;
  repositories: number;
  ownedRepositories: number;
  contributorRepositories: number;
  stars: number;
  forks: number;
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
  playbackWaveBars: number[];
  favoriteCategories: any[];
  favoriteItems: any[];
  socials: any[];
  live: {
    animeGenres?: any[];
    [key: string]: any;
  };
}
