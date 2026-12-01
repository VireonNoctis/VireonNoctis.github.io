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
  stars: number;
  forks: number;
}

export interface PortfolioPageContext {
  [key: string]: any;
  projects: any[];
  languageCards: TechnologyLanguage[];
  frameworkCards: TechnologyFramework[];
  portfolioTotals: PortfolioTotals;
  codeStatsStatus: "loading" | "ready" | "unavailable";
  codeStatsGeneratedAt: string | null;
  playbackWaveBars: number[];
  favoriteCategories: any[];
  favoriteItems: any[];
  socials: any[];
  live: {
    animeGenres?: any[];
    [key: string]: any;
  };
}
