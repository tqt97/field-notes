export type PostSortBy = "date" | "updated" | "title";
export type SortDirection = "asc" | "desc";

/** Public listing settings shared by the server loader and client explorer. */
export const BLOG_CONFIG = {
  listing: {
    pageSize: 6,
    sortBy: "date" as PostSortBy,
    sortDirection: "desc" as SortDirection,
  },
} as const;
