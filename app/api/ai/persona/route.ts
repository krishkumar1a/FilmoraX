import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { tmdbFetch } from "@/lib/tmdb";
import { callGeminiJson } from "@/lib/gemini";

type PersonaResult = {
  archetypeTitle: string;
  archetypeBadge: string;
  tagline: string;
  tasteSummary: string;
  signatureTraits: Array<{ label: string; value: string }>;
  signatureGenres: string[];
  recommendedDirector: { name: string; reason: string };
  blindSpotPick: { title: string; year: number; reason: string };
};

type TmdbBasicMovie = {
  id: number;
  title: string;
  release_date?: string;
  genres?: Array<{ id: number; name: string }>;
};

async function resolveMovieLabel(movieId: number): Promise<{
  title: string;
  genres: string[];
  year: string;
}> {
  try {
    const data = await tmdbFetch<TmdbBasicMovie>(`/movie/${movieId}?language=en-US`);
    return {
      title: data.title,
      genres: (data.genres || []).map((g) => g.name),
      year: data.release_date ? data.release_date.slice(0, 4) : "",
    };
  } catch {
    return { title: `Movie #${movieId}`, genres: [], year: "" };
  }
}

export async function POST(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return NextResponse.json(
        { error: "Please sign in to generate your Cinema Persona." },
        { status: 401 }
      );
    }

    const overrideApiKey = request.headers.get("x-gemini-key")?.trim() || "";

    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: {
        username: true,
        name: true,
        favorites: {
          orderBy: { position: "asc" },
          select: { movieId: true, position: true },
        },
        reviews: {
          orderBy: { createdAt: "desc" },
          take: 8,
          select: { movieId: true, rating: true, comment: true },
        },
        movieLists: {
          orderBy: { updatedAt: "desc" },
          take: 6,
          select: {
            name: true,
            description: true,
            _count: { select: { items: true } },
          },
        },
      },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    const uniqueIds = Array.from(
      new Set([
        ...user.favorites.map((f) => f.movieId),
        ...user.reviews.map((r) => r.movieId),
      ])
    ).slice(0, 10);

    const movieEntries = await Promise.all(
      uniqueIds.map(async (id) => [id, await resolveMovieLabel(id)] as const)
    );
    const movieMap = new Map(movieEntries);

    const favDescriptions = user.favorites.map((f) => {
      const m = movieMap.get(f.movieId);
      return `#${f.position}: ${m?.title || `Movie #${f.movieId}`} (${
        m?.genres.join(", ") || "Cinema"
      })`;
    });

    const reviewDescriptions = user.reviews.map((r) => {
      const m = movieMap.get(r.movieId);
      return `${m?.title || `Movie #${r.movieId}`} (${r.rating}/5): "${r.comment.slice(
        0,
        140
      )}"`;
    });

    const listDescriptions = user.movieLists.map(
      (l) =>
        `"${l.name}" (${l._count.items} films)${
          l.description ? ` — ${l.description}` : ""
        }`
    );

    const genreCounts = new Map<string, number>();
    for (const [, info] of movieEntries) {
      for (const g of info.genres) {
        genreCounts.set(g, (genreCounts.get(g) || 0) + 1);
      }
    }
    const topGenres = Array.from(genreCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([g]) => g);

    const displayName = user.username || user.name || "FilmoraX Member";

    const systemInstruction = `You are FilmoraX's Chief Film Curator. Based on a member's Top Favorites, Written Reviews, and Private Lists, craft a charismatic, personalized "AI Cinema Persona" card.

Return ONLY valid JSON matching this schema:
{
  "archetypeTitle": string (2-4 evocative words, e.g. "The Midnight Architect" or "The Velvet Storyteller"),
  "archetypeBadge": string (short uppercase category label, e.g. "AUTEUR CURATOR"),
  "tagline": string (poetic 1-sentence cinema motto for this viewer),
  "tasteSummary": string (2-3 insightful sentences referencing their actual favorite films, lists, or review sensibilities),
  "signatureTraits": [
    { "label": "Primary Lens", "value": string (3-6 words) },
    { "label": "Emotional Gravity", "value": string (3-6 words) },
    { "label": "Critic Voice", "value": string (3-6 words) }
  ],
  "signatureGenres": [string, string, string],
  "recommendedDirector": { "name": string, "reason": string },
  "blindSpotPick": { "title": string, "year": number, "reason": string }
}`;

    const userPrompt = [
      `Member: ${displayName}`,
      `Top Favorites (${favDescriptions.length}): ${
        favDescriptions.length ? favDescriptions.join(" | ") : "None added yet"
      }`,
      `Recent Reviews (${reviewDescriptions.length}): ${
        reviewDescriptions.length ? reviewDescriptions.join(" | ") : "None written yet"
      }`,
      `Private Collections (${listDescriptions.length}): ${
        listDescriptions.length ? listDescriptions.join(" | ") : "None created yet"
      }`,
      `Top Observed Genres: ${topGenres.length ? topGenres.join(", ") : "Eclectic / Exploring"}`,
    ].join("\n");

    const aiResponse = await callGeminiJson<PersonaResult>({
      systemInstruction,
      userPrompt,
      overrideApiKey: overrideApiKey || undefined,
      temperature: 0.7,
    });

    if (aiResponse.data) {
      return NextResponse.json({
        mode: aiResponse.mode,
        model: aiResponse.model,
        stats: {
          favorites: user.favorites.length,
          reviews: user.reviews.length,
          lists: user.movieLists.length,
        },
        persona: aiResponse.data,
      });
    }

    // Smart profile-aware fallback when no Gemini key is configured
    const hasFavorites = favDescriptions.length > 0;
    const primaryGenre = topGenres[0] || "Story-Driven Cinema";
    const fallbackPersona: PersonaResult = {
      archetypeTitle: hasFavorites
        ? "The Silver-Screen Archivist"
        : "The Rising Cinephile",
      archetypeBadge: hasFavorites ? "CURATED ARCHIVE" : "NEW EXPLORER",
      tagline: hasFavorites
        ? `Drawn to ${primaryGenre.toLowerCase()} stories that linger long after the credits roll.`
        : "Building a personal vault of unforgettable stories, one screening at a time.",
      tasteSummary: hasFavorites
        ? `${displayName} curates a deliberate archive anchored by ${movieEntries
            .slice(0, 3)
            .map(([, m]) => m.title)
            .join(", ")}. With ${user.movieLists.length} private collection(s) and ${
            user.reviews.length
          } review(s), your taste balances craft with emotional resonance.`
        : `${displayName} is just opening the curtain on their FilmoraX archive. Add a few Top 5 favorites or write a review—then connect a Gemini API key to unlock a custom AI Taste Portrait.`,
      signatureTraits: [
        { label: "Primary Lens", value: primaryGenre },
        {
          label: "Archive Style",
          value: user.movieLists.length > 0 ? "Thematic Collector" : "Selective Viewer",
        },
        {
          label: "Critic Voice",
          value: user.reviews.length > 0 ? "Thoughtful Reviewer" : "Quiet Observer",
        },
      ],
      signatureGenres:
        topGenres.length >= 2
          ? topGenres.slice(0, 3)
          : ["Drama", "Mystery", "World Cinema"],
      recommendedDirector: {
        name: "Denis Villeneuve",
        reason: "Pairs atmospheric precision with deeply human stakes.",
      },
      blindSpotPick: {
        title: "Arrival",
        year: 2016,
        reason: "A haunting, intelligent sci-fi drama built around memory and language.",
      },
    };

    return NextResponse.json({
      mode: "curated-fallback",
      model: aiResponse.model,
      stats: {
        favorites: user.favorites.length,
        reviews: user.reviews.length,
        lists: user.movieLists.length,
      },
      persona: fallbackPersona,
      fallbackReason: aiResponse.error,
    });
  } catch (error) {
    console.error("AI Persona error:", error);
    return NextResponse.json(
      { error: "Unable to generate Cinema Persona right now." },
      { status: 500 }
    );
  }
}
