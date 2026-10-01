export interface AniListTitle {
  romaji: string | null;
  english: string | null;
  native: string | null;
}

export interface AniListCoverImage {
  extraLarge?: string | null;
  large: string | null;
  medium?: string | null;
  color?: string | null;
}

export interface AniListMedia {
  id: number;
  idMal?: number | null;
  title: AniListTitle;
  coverImage: AniListCoverImage;
  bannerImage?: string | null;
  description?: string | null;
  episodes?: number | null;
  duration?: number | null;
  status?: string | null;
  season?: string | null;
  seasonYear?: number | null;
  averageScore?: number | null;
  meanScore?: number | null;
  popularity?: number | null;
  trending?: number | null;
  genres?: string[] | null;
  format?: string | null;
  tags?: { name: string; rank: number }[] | null;
  studios?: { nodes: { id: number; name: string }[] } | null;
  characters?: {
    edges: {
      node: { id: number; name: { full: string }; image: { medium: string | null } };
      role: string;
      voiceActors?: { id: number; name: { full: string }; image: { medium: string | null } }[];
    }[];
  } | null;
  streamingEpisodes?: { title: string; thumbnail: string | null; site: string; url: string }[] | null;
  nextAiringEpisode?: { airingAt: number; episode: number } | null;
  relations?: {
    edges: {
      node: { id: number; title: AniListTitle; format: string | null; coverImage?: { large: string | null } };
      relationType: string;
    }[];
  } | null;
  recommendations?: {
    nodes: { mediaRecommendation: { id: number; title: AniListTitle; coverImage: AniListCoverImage } | null }[];
  } | null;
}

export interface PageInfo {
  currentPage: number;
  hasNextPage: boolean;
  perPage: number;
  total: number;
}

export interface AniListPageResponse {
  Page: {
    pageInfo: PageInfo;
    media: AniListMedia[];
  };
}

export interface AniListMediaResponse {
  Media: AniListMedia;
}
