import { NextResponse } from "next/server";
import { callGeminiJson } from "@/lib/gemini";

export type AiTriviaQuestion = {
  question: string;
  hint: string;
  options: [string, string, string, string];
  correctIndex: number;
  funFact: string;
};

type TriviaPayload = {
  deckTitle: string;
  questions: AiTriviaQuestion[];
};

const FALLBACK_DECK: TriviaPayload = {
  deckTitle: "Director's Cut: Essential Cinema Lore",
  questions: [
    {
      question: "In 'Parasite' (2019), which architectural feature symbolizes the divide between the Kim and Park families?",
      hint: "Rainwater flows down them toward the semi-basement.",
      options: ["Staircases & elevation", "Golden chandeliers", "Subway turnstiles", "Glass elevators"],
      correctIndex: 0,
      funFact: "Bong Joon-ho planned vertical framing around staircases so characters literally ascend or descend social strata.",
    },
    {
      question: "How did Hans Zimmer create the iconic ticking clock motif in 'Interstellar' (2014) for Miller's planet?",
      hint: "Each beat represents a massive stretch of Earth time.",
      options: ["1 tick = 1 Earth day", "1 tick = 1 Earth year", "1 tick = 1 Earth week", "1 tick = 1 Earth hour"],
      correctIndex: 0,
      funFact: "Every 1.25-second tick on the soundtrack equals one full day passing back on Earth.",
    },
    {
      question: "Which animated masterpiece became the first non-English film to win the Academy Award for Best Animated Feature?",
      hint: "Directed by Hayao Miyazaki at Studio Ghibli.",
      options: ["Your Name", "Spirited Away", "Princess Mononoke", "Akira"],
      correctIndex: 1,
      funFact: "Spirited Away (2001) won the Oscar in 2003 and remains one of cinema's highest-acclaimed hand-drawn films.",
    },
    {
      question: "In 'Arrival' (2016), what shape are the Heptapod written logograms?",
      hint: "They reflect a non-linear experience of time.",
      options: ["Hexagons", "Circular ink rings", "Spiral triangles", "Vertical runes"],
      correctIndex: 1,
      funFact: "Artist Martine Bertrand designed over 100 distinct circular logograms for the film's visual lexicon.",
    },
    {
      question: "Which film pioneered 'bullet time' using a 120-camera rig to capture frozen mid-air motion?",
      hint: "Released in 1999 by the Wachowskis.",
      options: ["Blade Runner", "The Matrix", "Inception", "Minority Report"],
      correctIndex: 1,
      funFact: "The Matrix blended still cameras spaced along a curve with CGI interpolation to create seamless 360° slow motion.",
    },
  ],
};

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const theme = String(body?.theme ?? "Guess the Movie (Mixed Genres)").trim();
    const difficulty = String(body?.difficulty ?? "cinephile").trim();
    const modeType = String(body?.modeType ?? "trivia").trim(); // "guess-movie" | "trivia"
    const requireUserKey = Boolean(body?.requireUserKey);
    const overrideApiKey = request.headers.get("x-gemini-key")?.trim() || "";

    if (requireUserKey && !overrideApiKey) {
      return NextResponse.json(
        { error: "Please enter your Google Gemini API key before starting the quiz." },
        { status: 400 }
      );
    }

    const systemInstruction =
      modeType === "guess-movie"
        ? `You are FilmoraX Quizmaster. Generate a 5-question "Guess the Movie" multiple-choice quiz on the requested theme and difficulty.
CRITICAL RULES:
1. Write an evocative, spoiler-free plot/vibe clue in "question" WITHOUT mentioning the movie's title or any exact title words inside the clue.
2. Provide 4 plausible real movie titles in "options" (only 1 is the exact match at "correctIndex").
3. Provide a helpful non-giveaway "hint" (e.g. release year, director, or lead actor).
4. Provide a 1-sentence "funFact" about the movie.

Return ONLY valid JSON matching this schema:
{
  "deckTitle": string,
  "questions": [
    {
      "question": string,
      "hint": string,
      "options": [string, string, string, string],
      "correctIndex": number (0, 1, 2, or 3),
      "funFact": string
    }
  ]
}`
        : `You are FilmoraX Quizmaster. Generate a crisp, accurate 5-question multiple-choice cinema trivia round on the requested theme and difficulty.

Return ONLY valid JSON matching this schema:
{
  "deckTitle": string,
  "questions": [
    {
      "question": string,
      "hint": string (helpful non-giveaway clue),
      "options": [string, string, string, string],
      "correctIndex": number (0, 1, 2, or 3),
      "funFact": string (1 memorable behind-the-scenes trivia sentence)
    }
  ]
}`;

    const userPrompt = `Theme: "${theme}"\nDifficulty: ${difficulty}\nGenerate 5 distinct, factual questions.`;

    const aiResponse = await callGeminiJson<TriviaPayload>({
      systemInstruction,
      userPrompt,
      overrideApiKey: requireUserKey ? overrideApiKey : overrideApiKey || undefined,
      temperature: 0.65,
    });

    if (requireUserKey && !aiResponse.data) {
      return NextResponse.json(
        {
          error:
            aiResponse.error ||
            "Could not verify your Gemini API key with Google AI. Check the key and try again.",
        },
        { status: 401 }
      );
    }

    const validDeck =
      aiResponse.data &&
      Array.isArray(aiResponse.data.questions) &&
      aiResponse.data.questions.length >= 3
        ? aiResponse.data
        : FALLBACK_DECK;

    return NextResponse.json({
      mode: aiResponse.data ? aiResponse.mode : "curated-fallback",
      model: aiResponse.model,
      deckTitle: validDeck.deckTitle,
      questions: validDeck.questions.slice(0, 5),
      fallbackReason: aiResponse.error,
    });
  } catch (error) {
    console.error("AI Trivia error:", error);
    return NextResponse.json(
      { error: "Unable to generate AI trivia right now." },
      { status: 500 }
    );
  }
}
