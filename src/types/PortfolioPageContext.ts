export interface PortfolioPageContext {
  [key: string]: any;
  projects: any[];
  languageCards: any[];
  playbackWaveBars: number[];
  favoriteCategories: any[];
  favoriteItems: any[];
  socials: any[];
  live: {
    animeGenres?: any[];
    [key: string]: any;
  };
}
