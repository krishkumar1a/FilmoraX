import { NextResponse } from "next/server";

const ALLOWED_SIZES = new Set(["w92", "w342", "w500", "original"]);
const SAFE_TMDB_PATH = /^\/[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp)$/;

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const size = searchParams.get("size") || "w500";
  const path = searchParams.get("path") || "";

  if (!ALLOWED_SIZES.has(size) || !SAFE_TMDB_PATH.test(path)) {
    return NextResponse.json({ error: "Invalid poster path." }, { status: 400 });
  }

  try {
    const upstream = await fetch(`https://image.tmdb.org/t/p/${size}${path}`, {
      signal: AbortSignal.timeout(5000),
      next: { revalidate: 86400 },
    });

    if (!upstream.ok || !upstream.body) {
      return NextResponse.json({ error: "Poster unavailable." }, { status: 404 });
    }

    const contentType = upstream.headers.get("content-type") || "image/jpeg";
    const buffer = await upstream.arrayBuffer();

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400",
      },
    });
  } catch {
    return NextResponse.json({ error: "Unable to load poster." }, { status: 504 });
  }
}
