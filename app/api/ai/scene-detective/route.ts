import { NextResponse } from "next/server";
import { callGeminiJson } from "@/lib/gemini";
import { resolveTmdbFallback } from "@/lib/tmdbFallback";

export const maxDuration = 30;

type CandidateMatch = {
  title: string;
  year: number;
  confidence: number;
  reason: string;
};

type SceneDetectiveAi = {
  observedTextOrFaces: string;
  movieTitle: string;
  year: number;
  confidence: number;
  visualClues: string[];
  spoilerFreeContext: string;
  cinematographyNote: string;
  alternativeMatches: CandidateMatch[];
};

type TmdbSearchMatch = {
  id: number;
  title: string;
  poster_path: string | null;
  release_date: string;
  vote_average: number;
  overview: string;
};

async function lookupTmdbFilm(title: string, year: number): Promise<TmdbSearchMatch | null> {
  const token =
    process.env.TMDB_ACCESS_TOKEN || process.env.TMDB_API_READ_ACCESS_TOKEN;

  if (!token) {
    const fb = resolveTmdbFallback<{ results?: TmdbSearchMatch[] }>(
      `/search/movie?query=${encodeURIComponent(title)}`
    );
    return fb?.results?.[0] || null;
  }

  try {
    const url = `https://api.themoviedb.org/3/search/movie?query=${encodeURIComponent(
      title
    )}&year=${year}&language=en-US&page=1&include_adult=false`;
    const res = await fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`,
        accept: "application/json",
      },
      signal: AbortSignal.timeout(2500),
      cache: "no-store",
    });

    if (res.ok) {
      const data = (await res.json()) as { results?: TmdbSearchMatch[] };
      if (data.results?.[0]) return data.results[0];
    }

    const fallbackRes = await fetch(
      `https://api.themoviedb.org/3/search/movie?query=${encodeURIComponent(
        title
      )}&language=en-US&page=1&include_adult=false`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          accept: "application/json",
        },
        signal: AbortSignal.timeout(2500),
        cache: "no-store",
      }
    );
    if (fallbackRes.ok) {
      const fbData = (await fallbackRes.json()) as { results?: TmdbSearchMatch[] };
      return fbData.results?.[0] || null;
    }
  } catch {
    const fb = resolveTmdbFallback<{ results?: TmdbSearchMatch[] }>(
      `/search/movie?query=${encodeURIComponent(title)}`
    );
    return fb?.results?.[0] || null;
  }

  return null;
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const imageBase64 = String(body?.imageBase64 ?? "").trim();
    const mimeType = String(body?.mimeType ?? "image/jpeg").trim();
    const clueText = String(body?.clueText ?? "").trim();
    const sampleId = String(body?.sampleId ?? "").trim();
    const overrideApiKey = request.headers.get("x-gemini-key")?.trim() || "";

    if (!imageBase64) {
      return NextResponse.json(
        { error: "Please upload a movie screenshot, poster, or ticket photo." },
        { status: 400 }
      );
    }

    const systemInstruction = `You are FilmoraX Scene Detective, an elite film archivist and multimodal vision specialist across Hollywood, Bollywood, South Indian, East Asian, European, and animated cinema.

HOW TO IDENTIFY ACCURATELY:
1. First examine ANY visible text (poster title, tagline, credits, studio logo, watermark, subtitles) and record it in "observedTextOrFaces". If a title or actor name is visibly written on a poster, trust that text!
2. Carefully examine actor faces, hairstyles, costumes, weapons/props, color grading, and setting—never guess a generic blockbuster like Inception/Interstellar unless the visual evidence truly matches.
3. Stay 100% SPOILER-FREE in "spoilerFreeContext".
4. Provide 2-3 honest runner-up candidates in "alternativeMatches" in case a frame is ambiguous.

Respond ONLY with valid JSON matching this schema:
{
  "observedTextOrFaces": string (exact visible text, actors, or defining visual subject),
  "movieTitle": string (exact official English film title),
  "year": number (4-digit release year),
  "confidence": number (0-100, honest estimate),
  "visualClues": [string, string, string],
  "spoilerFreeContext": string (2 concise spoiler-free sentences),
  "cinematographyNote": string (1 sentence on lighting, framing, or visual style),
  "alternativeMatches": [
    { "title": string, "year": number, "confidence": number, "reason": string },
    { "title": string, "year": number, "confidence": number, "reason": string }
  ]
}`;

    const userPrompt = clueText
      ? `Identify the exact film from this image. Viewer hint: "${clueText}". Inspect visible text, faces, costumes, and setting carefully before concluding.`
      : "Identify the exact film from this image. Inspect any visible poster text, actor faces, costumes, props, and setting carefully before concluding.";

    const aiResponse = await callGeminiJson<SceneDetectiveAi>({
      systemInstruction,
      userPrompt,
      overrideApiKey: overrideApiKey || undefined,
      temperature: 0.15,
      imageBase64,
      imageMimeType: mimeType,
    });

    if (aiResponse.data) {
      const [tmdb, altHydrated] = await Promise.all([
        lookupTmdbFilm(aiResponse.data.movieTitle, aiResponse.data.year),
        Promise.all(
          (aiResponse.data.alternativeMatches || []).slice(0, 3).map(async (alt) => {
            const match = await lookupTmdbFilm(alt.title, alt.year);
            return {
              ...alt,
              tmdbId: match?.id ?? null,
            };
          })
        ),
      ]);

      return NextResponse.json({
        mode: aiResponse.mode,
        model: aiResponse.model,
        detection: aiResponse.data,
        tmdb,
        alternatives: altHydrated,
      });
    }

    // Built-in demo fallback ONLY for our 2 sample scenes; real custom uploads prompt for a Gemini key
    if (sampleId === "sample-inception" || sampleId === "sample-interstellar") {
      const isInception = sampleId === "sample-inception";
      const demo: SceneDetectiveAi = isInception
        ? {
            observedTextOrFaces: "Brass spinning top totem with folded Paris street horizon",
            movieTitle: "Inception",
            year: 2010,
            confidence: 96,
            visualClues: [
              "Brass spinning top totem balanced on dark slate surface",
              "Folded geometric Paris skyline silhouette in background",
              "Cool steel-blue & warm gold neo-noir contrast",
            ],
            spoilerFreeContext:
              "A high-concept dream-heist thriller centered around subconscious architecture and an iconic spinning totem used to distinguish reality from dreams.",
            cinematographyNote:
              "Wally Pfister pairs crisp architectural symmetry with practical rotating sets and deep shadow contrast.",
            alternativeMatches: [
              { title: "The Prestige", year: 2006, confidence: 45, reason: "Similar Nolan mystery aesthetic." },
            ],
          }
        : {
            observedTextOrFaces: "Luminous accretion disk orbiting a supermassive black hole",
            movieTitle: "Interstellar",
            year: 2014,
            confidence: 97,
            visualClues: [
              "Luminous accretion disk orbiting a supermassive black hole (Gargantua)",
              "Endurance ring-ship silhouette in deep space",
              "Warm amber-gold horizon glow against pitch-black void",
            ],
            spoilerFreeContext:
              "An epic space odyssey following explorers crossing a wormhole near Saturn in search of a habitable home for humanity.",
            cinematographyNote:
              "Hoyte van Hoytema uses IMAX 70mm scale and stark light-dark contrast to make cosmic relativity feel tactile.",
            alternativeMatches: [
              { title: "Arrival", year: 2016, confidence: 42, reason: "Cosmic scale sci-fi drama." },
            ],
          };

      const tmdb = await lookupTmdbFilm(demo.movieTitle, demo.year);
      return NextResponse.json({
        mode: "curated-fallback",
        model: aiResponse.model,
        detection: demo,
        tmdb,
        alternatives: [],
        fallbackReason: aiResponse.error,
      });
    }

    return NextResponse.json(
      {
        error:
          aiResponse.error ||
          "Connect your Gemini API key under 'Optional API Key' above (or set GEMINI_API_KEY on Vercel) to analyze custom uploaded images with Gemini Vision.",
      },
      { status: 400 }
    );
  } catch (error) {
    console.error("Scene Detective error:", error);
    return NextResponse.json(
      { error: "Unable to analyze this image right now." },
      { status: 500 }
    );
  }
}
