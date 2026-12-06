import { NextResponse } from "next/server";
import { callGeminiJson } from "@/lib/gemini";
import { prisma } from "@/lib/prisma";

type MovieInsightsAi = {
  taglineVerdict: string;
  vibeProfile: {
    pacing: string;
    emotionalTone: string;
    visualStyle: string;
    complexity: string;
  };
  bestFor: string[];
  communityConsensus: string;
  spoilerSafeNote: string;
  answer: string | null;
  nextWatch: Array<{ title: string; reason: string }>;
};

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const movieId = Number(body?.movieId);
    const title = String(body?.title ?? "").trim();
    const overview = String(body?.overview ?? "").trim();
    const releaseDate = String(body?.releaseDate ?? "");
    const runtime = body?.runtime ? Number(body.runtime) : null;
    const genres: string[] = Array.isArray(body?.genres) ? body.genres : [];
    const director = String(body?.director ?? "");
    const cast: string[] = Array.isArray(body?.cast) ? body.cast : [];
    const question = String(body?.question ?? "").trim();
    const spoilerFree = body?.spoilerFree !== false;
    const overrideApiKey = request.headers.get("x-gemini-key");

    if (!title) {
      return NextResponse.json(
        { error: "Movie title is required." },
        { status: 400 }
      );
    }

    // Safely pull community reviews from FilmoraX PostgreSQL if DB is available
    let dbReviews: Array<{ rating: number; comment: string }> = [];
    if (Number.isInteger(movieId)) {
      try {
        dbReviews = await prisma.review.findMany({
          where: { movieId },
          orderBy: { createdAt: "desc" },
          take: 12,
          select: { rating: true, comment: true },
        });
      } catch {
        dbReviews = [];
      }
    }

    const reviewDigest =
      dbReviews.length > 0
        ? dbReviews
            .map((r, i) => `Review ${i + 1} (${r.rating}/5): ${r.comment}`)
            .join("\n")
        : "No FilmoraX community reviews posted yet.";

    const systemInstruction = `You are FilmoraX AI Film Analyst, a knowledgeable and spoiler-conscious cinema critic.
Analyze the film metadata and FilmoraX community reviews below.
${
  spoilerFree
    ? "STRICT RULE: Stay 100% SPOILER-FREE. Never reveal plot twists, deaths, or endings."
    : "Spoilers are allowed ONLY when directly answering the user's explicit question."
}

Return ONLY valid JSON matching this schema:
{
  "taglineVerdict": string (1 crisp editorial sentence summarizing the film's appeal),
  "vibeProfile": {
    "pacing": string (e.g. "Slow-burn build -> relentless climax"),
    "emotionalTone": string (e.g. "Bittersweet, tense, hopeful"),
    "visualStyle": string (e.g. "High-contrast chiaroscuro & wide framing"),
    "complexity": string (e.g. "Accessible / Layered / Mind-bending")
  },
  "bestFor": [string, string, string],
  "communityConsensus": string (2 sentences synthesizing FilmoraX community reviews, or inviting the first review based on expectations),
  "spoilerSafeNote": string (short note confirming spoiler-free protection or warning),
  "answer": string | null (concise direct answer if user asked a question, otherwise null),
  "nextWatch": [
    { "title": string, "reason": string },
    { "title": string, "reason": string }
  ]
}`;

    const userPrompt = [
      `Film: ${title} (${releaseDate ? releaseDate.slice(0, 4) : "Unknown year"})`,
      runtime ? `Runtime: ${runtime} min` : "",
      genres.length ? `Genres: ${genres.join(", ")}` : "",
      director ? `Director: ${director}` : "",
      cast.length ? `Top Cast: ${cast.slice(0, 6).join(", ")}` : "",
      `Overview: ${overview || "Not provided."}`,
      `FilmoraX Community Reviews (${dbReviews.length}):\n${reviewDigest}`,
      question ? `Viewer Question: "${question}"` : "",
    ]
      .filter(Boolean)
      .join("\n\n");

    const aiResponse = await callGeminiJson<MovieInsightsAi>({
      systemInstruction,
      userPrompt,
      overrideApiKey,
      temperature: 0.45,
    });

    if (aiResponse.data) {
      return NextResponse.json({
        mode: aiResponse.mode,
        model: aiResponse.model,
        reviewCount: dbReviews.length,
        insights: aiResponse.data,
      });
    }

    // Structured fallback when no Gemini key is configured
    const avgRating =
      dbReviews.length > 0
        ? (
            dbReviews.reduce((sum, r) => sum + r.rating, 0) / dbReviews.length
          ).toFixed(1)
        : null;

    const fallback: MovieInsightsAi = {
      taglineVerdict: `${title} blends ${
        genres.slice(0, 2).join(" & ") || "distinctive cinema"
      } storytelling${director ? ` under ${director}'s direction` : ""}.`,
      vibeProfile: {
        pacing: runtime && runtime > 140 ? "Deliberate & epic sweep" : "Focused & propulsive",
        emotionalTone: genres.includes("Comedy")
          ? "Playful, sharp & warm"
          : genres.includes("Horror") || genres.includes("Thriller")
          ? "Suspenseful & atmospheric"
          : "Immersive & character-driven",
        visualStyle: "Cinematic framing tailored to genre atmosphere",
        complexity: genres.includes("Science Fiction") || genres.includes("Mystery")
          ? "Layered & thought-provoking"
          : "Accessible & engaging",
      },
      bestFor: [
        `Fans of ${genres[0] || "character-driven"} storytelling`,
        director ? `Viewers following ${director}'s filmography` : "Weekend feature-film audiences",
        "FilmoraX members curating themed Top 5 lists",
      ],
      communityConsensus:
        dbReviews.length > 0
          ? `Based on ${dbReviews.length} FilmoraX member review(s) averaging ${avgRating}/5, viewers highlight the tone and performances captured in the discussion below.`
          : `No FilmoraX community reviews have been written for ${title} yet — be the first critic to rate and review it below.`,
      spoilerSafeNote: spoilerFree
        ? "Spoiler-Free Shield Active: Plot twists and endings are hidden."
        : "Spoiler Mode Enabled for Q&A.",
      answer: question
        ? `Based on ${title}'s ${
            genres.join("/") || "cinema"
          } profile (${runtime ? `${runtime} min` : "feature length"}): ${
            overview
              ? overview.slice(0, 220) + (overview.length > 220 ? "..." : "")
              : "Explore the cast, crew, and community reviews below."
          } (Connect a GEMINI_API_KEY for deep custom Q&A on every scene.)`
        : null,
      nextWatch: [
        {
          title: genres.includes("Science Fiction") ? "Arrival" : "Knives Out",
          reason: "Shares tonal precision and high rewatch value.",
        },
        {
          title: genres.includes("Drama") ? "Parasite" : "The Prestige",
          reason: "Strong craft and memorable narrative payoff.",
        },
      ],
    };

    return NextResponse.json({
      mode: "curated-fallback",
      model: aiResponse.model,
      reviewCount: dbReviews.length,
      insights: fallback,
      fallbackReason: aiResponse.error,
    });
  } catch (error) {
    console.error("Movie AI insights error:", error);
    return NextResponse.json(
      { error: "Unable to analyze this film right now." },
      { status: 500 }
    );
  }
}
