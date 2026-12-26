export type Comic = {
  id: string;
  title: string;
  seo_slug: string | null;
  legacy_id: number;
  cover_path: string | null;
  published_at: string;
  total_chapters: number;
  rating_score: number;
  rating_count: number;
  is_bookmarked?: boolean;
  status?: {
    id?: string;
    name?: string;
  } | null;
};

export type HomepageResponse = {
  data: Comic[];
  pagination: {
    page: number;
    limit: number;
    has_next: boolean;
    has_prev: boolean;
    total_data: number;
    total_pages: number;
  };
};

export type Report = {
  id: string;
  category: string;
  description: string;
  page_url: string;
  status: "OPEN" | "IN_PROGRESS" | "RESOLVED";
  created_at: string;
};

export const categoryLabel: Record<string, string> = {
  BUG: "Bug / error",
  CONTENT: "Konten",
  FEATURE: "Fitur",
  OTHER: "Lainnya",
};
