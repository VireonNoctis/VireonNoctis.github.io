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
  characters: number;
  files: number;
  words: number;
}

export interface PortfolioPageContext {
  [key: string]: any;
  languageCards: TechnologyLanguage[];
  frameworkCards: TechnologyFramework[];
  portfolioTotals: PortfolioTotals;
  codeStatsStatus: "loading" | "ready" | "unavailable";
  favoriteCategories: any[];
  favoriteItems: any[];
  live: {
    animeGenres?: any[];
    [key: string]: any;
  };
}
