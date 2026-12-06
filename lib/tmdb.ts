import { resolveTmdbFallback } from "@/lib/tmdbFallback";

const TMDB_BASE_URL = "https://api.themoviedb.org/3";

export async function tmdbFetch<T>(endpoint: string): Promise<T> {
  const token =
    process.env.TMDB_ACCESS_TOKEN || process.env.TMDB_API_READ_ACCESS_TOKEN;

  if (!token) {
    const fallback = resolveTmdbFallback<T>(endpoint);
    if (fallback) {
      return fallback;
    }
    throw new Error("TMDB_ACCESS_TOKEN is not configured");
  }

  try {
    const response = await fetch(`${TMDB_BASE_URL}${endpoint}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        accept: "application/json",
      },
      signal: AbortSignal.timeout(5000),
      next: {
        revalidate: 3600,
      },
    });

    if (!response.ok) {
      const fallback = resolveTmdbFallback<T>(endpoint);
      if (fallback) {
        return fallback;
      }

      const errorBody = await response.text();
      throw new Error(
        `TMDB API error: ${response.status} ${response.statusText} - ${errorBody}`
      );
    }

    return response.json();
  } catch (error) {
    const fallback = resolveTmdbFallback<T>(endpoint);
    if (fallback) {
      console.warn(
        `TMDB unreachable (${error instanceof Error ? error.message : "network error"}), using local catalog fallback for ${endpoint}`
      );
      return fallback;
    }
    throw error;
  }
}