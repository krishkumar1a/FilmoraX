export function getPosterUrl(
  posterPath: string | null | undefined,
  size: "w92" | "w342" | "w500" | "original" = "w500"
): string | null {
  if (!posterPath) return null;
  if (posterPath.startsWith("/posters/")) {
    return posterPath;
  }
  if (posterPath.startsWith("http://") || posterPath.startsWith("https://")) {
    return posterPath;
  }
  return `/api/poster?size=${size}&path=${encodeURIComponent(posterPath)}`;
}
