import { NextResponse } from "next/server";
import { callGeminiJson } from "@/lib/gemini";
import { resolveTmdbFallback } from "@/lib/tmdbFallback";

type AiPick = {
  title: string;
  year: number;
  matchScore: number;
  whyItFits: string;
  vibeTags: string[];
  idealWatchSetting: string;
};

type ConciergeAiResult = {
  curatorNote: string;
  watchMoodSummary: string;
  recommendations: AiPick[];
};

type TmdbSearchItem = {
  id: number;
  title: string;
  poster_path: string | null;
  backdrop_path: string | null;
  release_date: string;
  vote_average: number;
  overview: string;
};

type HydratedPick = AiPick & {
  tmdbId: number | null;
  posterPath: string | null;
  voteAverage: number | null;
  releaseDate: string | null;
  overview: string | null;
};

const CURATED_ARCHIVE: Array<AiPick & { keywords: string[] }> = [
  {
    title: "Arrival",
    year: 2016,
    matchScore: 97,
    whyItFits:
      "Cerebral, emotionally resonant sci-fi mystery that prioritizes intellect, linguistics, and wonder over gratuitous violence.",
    vibeTags: ["Mind-Bending", "Emotional", "Atmospheric"],
    idealWatchSetting: "Rainy night, headphones or surround sound",
    keywords: ["sci-fi", "mind", "mystery", "interstellar", "space", "rainy", "deep", "emotional", "smart"],
  },
  {
    title: "Knives Out",
    year: 2019,
    matchScore: 95,
    whyItFits:
      "Razor-sharp, witty whodunit packed with twists, cozy autumn estate aesthetics, and zero gore.",
    vibeTags: ["Mystery", "Witty", "Twist-Filled"],
    idealWatchSetting: "Cozy weekend watch with snacks or friends",
    keywords: ["mystery", "knives", "twist", "fun", "cozy", "detective", "family", "witty", "clever"],
  },
  {
    title: "The Secret Life of Walter Mitty",
    year: 2013,
    matchScore: 94,
    whyItFits:
      "Uplifting visual escape blending daydream whimsy, breathtaking landscapes, and life-affirming momentum.",
    vibeTags: ["Uplifting", "Adventure", "Feel-Good"],
    idealWatchSetting: "Sunday reset when you need creative inspiration",
    keywords: ["feel good", "inspiring", "happy", "uplifting", "travel", "calm", "sunday", "motivation"],
  },
  {
    title: "3 Idiots",
    year: 2009,
    matchScore: 96,
    whyItFits:
      "Heartwarming, hilarious, and deeply memorable crowd-pleaser celebrating friendship and curiosity across generations.",
    vibeTags: ["Heartwarming", "Comedy", "Nostalgic"],
    idealWatchSetting: "Family movie night or group watch",
    keywords: ["bollywood", "india", "hindi", "family", "grandparents", "comedy", "nostalgic", "friends"],
  },
  {
    title: "Inception",
    year: 2010,
    matchScore: 95,
    whyItFits:
      "High-concept architectural heist inside layered dreams with relentless pacing and iconic Hans Zimmer score.",
    vibeTags: ["Sci-Fi", "Puzzle", "Thriller"],
    idealWatchSetting: "Late-night immersive screening, zero distractions",
    keywords: ["mind", "dream", "nolan", "sci-fi", "heist", "action", "puzzle", "thriller", "interstellar"],
  },
  {
    title: "Spider-Man: Into the Spider-Verse",
    year: 2018,
    matchScore: 96,
    whyItFits:
      "Electric comic-book artistry, kinetic music, and genuine heart—universally thrilling for all ages.",
    vibeTags: ["Animated", "Energetic", "Visually Bold"],
    idealWatchSetting: "Big screen, lights dimmed, volume up",
    keywords: ["animation", "animated", "fun", "art", "colorful", "family", "superhero", "music"],
  },
  {
    title: "Parasite",
    year: 2019,
    matchScore: 95,
    whyItFits:
      "Masterclass in genre-shifting suspense and razor-sharp social satire where every scene escalates unexpectedly.",
    vibeTags: ["Suspense", "Satire", "Masterpiece"],
    idealWatchSetting: "Focused evening watch with fellow cinephiles",
    keywords: ["thriller", "dark", "twist", "oscar", "korean", "smart", "satire", "suspense"],
  },
  {
    title: "Spirited Away",
    year: 2001,
    matchScore: 97,
    whyItFits:
      "Hand-crafted magical realism brimming with wonder, gentle melancholy, and unforgettable world-building.",
    vibeTags: ["Fantasy", "Ghibli", "Timeless"],
    idealWatchSetting: "Quiet evening with warm tea",
    keywords: ["anime", "ghibli", "cozy", "fantasy", "calm", "magic", "comfort", "nostalgic"],
  },
];

function buildFallbackConcierge(
  prompt: string,
  mood?: string,
  excludeTitles: string[] = [],
  count = 6
): ConciergeAiResult {
  const tokens = `${prompt} ${mood || ""}`.toLowerCase();
  const excluded = new Set(excludeTitles.map((t) => t.toLowerCase()));

  const scored = CURATED_ARCHIVE.filter(
    (item) => !excluded.has(item.title.toLowerCase())
  )
    .map((item) => {
      const hits = item.keywords.reduce(
        (acc, kw) => (tokens.includes(kw) ? acc + 1 : acc),
        0
      );
      return { item, hits };
    })
    .sort((a, b) => b.hits - a.hits)
    .slice(0, count)
    .map(({ item, hits }) => ({
      title: item.title,
      year: item.year,
      matchScore: Math.min(98, 86 + hits * 4),
      whyItFits: item.whyItFits,
      vibeTags: item.vibeTags,
      idealWatchSetting: item.idealWatchSetting,
    }));

  return {
    curatorNote:
      "Curated from FilmoraX's editorial vault to match your exact mood, pacing, and atmosphere.",
    watchMoodSummary: mood
      ? `${mood} · Tailored screening queue`
      : "Personalized FilmoraX Screening Queue",
    recommendations: scored,
  };
}

async function hydrateWithTmdb(pick: AiPick): Promise<HydratedPick> {
  const token =
    process.env.TMDB_ACCESS_TOKEN || process.env.TMDB_API_READ_ACCESS_TOKEN;
  if (!token) {
    const fallback = resolveTmdbFallback<{ results?: TmdbSearchItem[] }>(
      `/search/movie?query=${encodeURIComponent(pick.title)}`
    );
    const match = fallback?.results?.[0];
    return {
      ...pick,
      tmdbId: match?.id ?? null,
      posterPath: match?.poster_path ?? null,
      voteAverage: typeof match?.vote_average === "number" ? match.vote_average : null,
      releaseDate: match?.release_date || `${pick.year}`,
      overview: match?.overview || null,
    };
  }

  try {
    const url = `https://api.themoviedb.org/3/search/movie?query=${encodeURIComponent(
      pick.title
    )}&year=${pick.year}&language=en-US&page=1&include_adult=false`;
    const res = await fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`,
        accept: "application/json",
      },
      signal: AbortSignal.timeout(4500),
      cache: "no-store",
    });

    if (!res.ok) throw new Error(`TMDB ${res.status}`);
    const data = (await res.json()) as { results?: TmdbSearchItem[] };
    let match = data.results?.[0];

    if (!match) {
      const fallbackRes = await fetch(
        `https://api.themoviedb.org/3/search/movie?query=${encodeURIComponent(
          pick.title
        )}&language=en-US&page=1&include_adult=false`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            accept: "application/json",
          },
          signal: AbortSignal.timeout(4500),
          cache: "no-store",
        }
      );
      if (fallbackRes.ok) {
        const fallbackData = (await fallbackRes.json()) as { results?: TmdbSearchItem[] };
        match = fallbackData.results?.[0];
      }
    }

    return {
      ...pick,
      tmdbId: match?.id ?? null,
      posterPath: match?.poster_path ?? null,
      voteAverage: typeof match?.vote_average === "number" ? match.vote_average : null,
      releaseDate: match?.release_date || `${pick.year}`,
      overview: match?.overview || null,
    };
  } catch {
    const fallback = resolveTmdbFallback<{ results?: TmdbSearchItem[] }>(
      `/search/movie?query=${encodeURIComponent(pick.title)}`
    );
    const match = fallback?.results?.[0];
    return {
      ...pick,
      tmdbId: match?.id ?? null,
      posterPath: match?.poster_path ?? null,
      voteAverage: typeof match?.vote_average === "number" ? match.vote_average : null,
      releaseDate: match?.release_date || `${pick.year}`,
      overview: match?.overview || null,
    };
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const prompt = String(body?.prompt ?? "").trim();
    const mood = String(body?.mood ?? "").trim();
    const excludeTitles: string[] = Array.isArray(body?.excludeTitles)
      ? body.excludeTitles.map(String)
      : [];
    const requestedCount = Number(body?.count) || 6;
    const count = Math.min(8, Math.max(4, requestedCount));
    const overrideApiKey = request.headers.get("x-gemini-key");

    if (!prompt && !mood) {
      return NextResponse.json(
        { error: "Describe a mood, movie vibe, or watch scenario." },
        { status: 400 }
      );
    }

    const systemInstruction = `You are FilmoraX Concierge, an acclaimed cinema curator powered by Google Gemini.
Given a viewer's unstructured mood, constraints, or reference movies, recommend ${count} real, widely recognized feature films that fit brilliantly.
${excludeTitles.length ? `NEVER recommend any of these already-shown titles: ${excludeTitles.join(", ")}.` : ""}

Return ONLY valid JSON matching this schema:
{
  "curatorNote": string (1-2 warm, insightful editorial sentences addressing the viewer's mood),
  "watchMoodSummary": string (short 3-6 word vibe label),
  "recommendations": [
    {
      "title": string (exact official English film title for TMDB lookup),
      "year": number (4-digit release year),
      "matchScore": number (80-99),
      "whyItFits": string (2 concise sentences explaining specifically why it matches their prompt),
      "vibeTags": [string, string, string],
      "idealWatchSetting": string (short watch-night tip)
    }
  ]
}`;

    const userPrompt = [
      `Viewer request: "${prompt || mood}"`,
      mood ? `Mood preset: ${mood}` : "",
      excludeTitles.length
        ? `Exclude already-listed titles: ${excludeTitles.join(", ")}`
        : "",
    ]
      .filter(Boolean)
      .join("\n");

    const aiResponse = await callGeminiJson<ConciergeAiResult>({
      systemInstruction,
      userPrompt,
      overrideApiKey,
      temperature: 0.55,
    });

    const result =
      aiResponse.data && Array.isArray(aiResponse.data.recommendations)
        ? aiResponse.data
        : buildFallbackConcierge(prompt, mood, excludeTitles, count);

    const excludedSet = new Set(excludeTitles.map((t) => t.toLowerCase()));
    const freshPicks = result.recommendations
      .filter((r) => !excludedSet.has(r.title.toLowerCase()))
      .slice(0, count);

    const hydrated = await Promise.all(freshPicks.map(hydrateWithTmdb));

    return NextResponse.json({
      mode: aiResponse.data ? aiResponse.mode : "curated-fallback",
      model: aiResponse.model,
      curatorNote: result.curatorNote,
      watchMoodSummary: result.watchMoodSummary,
      recommendations: hydrated,
      fallbackReason: aiResponse.error,
    });
  } catch (error) {
    console.error("AI Concierge error:", error);
    return NextResponse.json(
      { error: "Unable to generate cinema recommendations right now." },
      { status: 500 }
    );
  }
}
