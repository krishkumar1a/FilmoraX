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

const THEME_FALLBACK_DECKS: Array<{ keywords: string[]; deck: TriviaPayload }> = [
  {
    keywords: ["sci-fi", "90s", "2000s", "matrix", "space", "future"],
    deck: {
      deckTitle: "90s & 2000s Sci-Fi Vault",
      questions: [
        {
          question: "Which 1999 sci-fi film pioneered 'bullet time' using a 120-camera rig to capture frozen mid-air motion?",
          hint: "Directed by the Wachowskis.",
          options: ["Blade Runner", "The Matrix", "Minority Report", "Dark City"],
          correctIndex: 1,
          funFact: "The Matrix blended still cameras spaced along a curve with CGI interpolation for seamless 360° slow motion.",
        },
        {
          question: "In 'The Truman Show' (1998), what is the name of the fictional town inside the giant dome?",
          hint: "Sounds like a peaceful coastal retreat.",
          options: ["Seahaven", "Pleasantville", "Stepford", "Beacon Hills"],
          correctIndex: 0,
          funFact: "Seahaven was filmed primarily in Seaside, Florida, chosen for its symmetrical New Urbanist architecture.",
        },
        {
          question: "In 'Jurassic Park' (1993), how did sound designer Gary Rydstrom create the T-Rex's iconic roar?",
          hint: "It blended a baby elephant, an alligator, and a tiger.",
          options: ["Synthesized brass horns", "Mixed animal recordings", "Jet engine echoes", "Thunderstorm thunder"],
          correctIndex: 1,
          funFact: "A baby elephant's trumpet formed the core of the roar, layered with tiger snarls and alligator rumbles.",
        },
        {
          question: "In Pixar's 'WALL-E' (2008), how many minutes pass before the first spoken human dialogue?",
          hint: "Nearly the entire opening act is told visually.",
          options: ["5 minutes", "12 minutes", "Nearly 39 minutes", "60 minutes"],
          correctIndex: 2,
          funFact: "Sound designer Ben Burtt crafted expressive bleeps and mechanical hums so WALL-E communicates without words.",
        },
        {
          question: "In 'District 9' (2009), which real-world city serves as the setting for the alien refugee camp?",
          hint: "It is in South Africa.",
          options: ["Cape Town", "Johannesburg", "Nairobi", "Durban"],
          correctIndex: 1,
          funFact: "Director Neill Blomkamp shot on location in Chiawelo, Soweto to give the sci-fi allegory documentary grit.",
        },
      ],
    },
  },
  {
    keywords: ["nolan", "christopher", "inception", "interstellar", "memento", "prestige"],
    deck: {
      deckTitle: "Christopher Nolan Mind-Benders",
      questions: [
        {
          question: "How did Hans Zimmer create the ticking motif in 'Interstellar' (2014) for Miller's planet?",
          hint: "Each beat equals a massive stretch of Earth time.",
          options: ["1 tick = 1 Earth day", "1 tick = 1 Earth year", "1 tick = 1 Earth week", "1 tick = 1 Earth hour"],
          correctIndex: 0,
          funFact: "Every 1.25-second tick on the soundtrack equals one full day passing back on Earth.",
        },
        {
          question: "In 'Inception' (2010), what object serves as Arthur's personal totem to test if he is dreaming?",
          hint: "It comes from a tabletop game.",
          options: ["A spinning top", "A loaded die", "A chess bishop", "A brass coin"],
          correctIndex: 1,
          funFact: "Only Arthur knows the exact weight distribution of his red loaded die.",
        },
        {
          question: "How is the timeline structured in Christopher Nolan's 'Memento' (2000)?",
          hint: "Color and black-and-white sequences move in opposite directions.",
          options: ["Strictly backwards", "Backwards in color, forwards in B&W", "Random chapters", "Three parallel decades"],
          correctIndex: 1,
          funFact: "The alternating timelines meet at the climax so the audience experiences Leonard's disorientation.",
        },
        {
          question: "Which real-world structure did the 'Inception' crew build and rotate 360 degrees for the zero-gravity hallway fight?",
          hint: "Zero CGI was used for the spinning corridor itself.",
          options: ["A hydraulic centrifuge", "A 100-foot rotating corridor rig", "An underwater tank", "A parabolic zero-G plane"],
          correctIndex: 1,
          funFact: "Joseph Gordon-Levitt trained for weeks to perform stunts while the massive hallway spun around him.",
        },
        {
          question: "In 'The Prestige' (2006), what is the three-part structure of every magic trick explained at the opening?",
          hint: "The third part is the hardest to achieve.",
          options: ["Setup, Twist, Finale", "Pledge, Turn, Prestige", "Spark, Illusion, Encore", "Hook, Switch, Reveal"],
          correctIndex: 1,
          funFact: "The film's entire screenplay mirrors the Pledge, Turn, and Prestige structure.",
        },
      ],
    },
  },
  {
    keywords: ["ghibli", "miyazaki", "animation", "anime", "spirited"],
    deck: {
      deckTitle: "Studio Ghibli & Animation Magic",
      questions: [
        {
          question: "Which Studio Ghibli film became the first non-English movie to win the Oscar for Best Animated Feature?",
          hint: "Follows Chihiro into a spirit bathhouse.",
          options: ["My Neighbor Totoro", "Spirited Away", "Princess Mononoke", "Howl's Moving Castle"],
          correctIndex: 1,
          funFact: "Spirited Away (2001) won the Academy Award in 2003 and held Japan's all-time box office record for 19 years.",
        },
        {
          question: "In 'My Neighbor Totoro' (1988), what creature doubles as an enchanted public transport vehicle?",
          hint: "It has glowing headlights for eyes and twelve legs.",
          options: ["Sky Whale", "Catbus", "Forest Stag", "Cloud Dragon"],
          correctIndex: 1,
          funFact: "The Catbus has destination signs that magically spin to display where its passenger wants to go.",
        },
        {
          question: "Which 'Kiki's Delivery Service' animal companion loses the ability to speak to Kiki later in the film?",
          hint: "He is a sarcastic black cat.",
          options: ["Jiji", "Muta", "Baron", "Calcifer"],
          correctIndex: 0,
          funFact: "Miyazaki noted Jiji's silence reflects Kiki maturing into independence rather than losing magic.",
        },
        {
          question: "Who composed the unforgettable scores for almost all of Hayao Miyazaki's Studio Ghibli films?",
          hint: "He has collaborated with Miyazaki since 'Nausicaä' (1984).",
          options: ["Ryuichi Sakamoto", "Joe Hisaishi", "Yoko Kanno", "Hiroyuki Sawano"],
          correctIndex: 1,
          funFact: "Joe Hisaishi's minimalist piano and orchestral themes became synonymous with Ghibli's emotional warmth.",
        },
        {
          question: "In 'Howl's Moving Castle' (2004), what kind of being powers the castle's movement and hearth?",
          hint: "He loves eating eggshells.",
          options: ["A wind spirit", "A fire demon named Calcifer", "An ancient clockwork owl", "A star sprite"],
          correctIndex: 1,
          funFact: "Calcifer's fiery personality changes color based on his mood and Howl's magical contract.",
        },
      ],
    },
  },
  {
    keywords: ["india", "bollywood", "hindi", "idiots", "rrr", "ray"],
    deck: {
      deckTitle: "Indian Cinema Gems",
      questions: [
        {
          question: "In '3 Idiots' (2009), what simple motto does Rancho repeat whenever panic strikes?",
          hint: "Two words meaning stay calm and face the problem.",
          options: ["Jaane Do", "Aal Izz Well", "Dil Chahta Hai", "Zindagi Rocks"],
          correctIndex: 1,
          funFact: "The phrase became a cultural catchphrase across universities worldwide.",
        },
        {
          question: "Which 2022 Indian epic became the first Indian feature production to win an Oscar for Best Original Song ('Naatu Naatu')?",
          hint: "Directed by S. S. Rajamouli.",
          options: ["Baahubali 2", "RRR", "Kantara", "Lagaan"],
          correctIndex: 1,
          funFact: "The 'Naatu Naatu' sequence was filmed in front of the Mariinskyi Palace in Kyiv in 2021.",
        },
        {
          question: "Which legendary filmmaker directed the Apu Trilogy starting with 'Pather Panchali' (1955)?",
          hint: "He received an Honorary Academy Award in 1992.",
          options: ["Guru Dutt", "Satyajit Ray", "Bimal Roy", "Ritwik Ghatak"],
          correctIndex: 1,
          funFact: "Martin Scorsese and Akira Kurosawa both cited Satyajit Ray as a profound visual influence.",
        },
        {
          question: "In 'Lagaan' (2001), what sport must the villagers master to cancel three years of unfair taxes?",
          hint: "Played with a bat, ball, and wickets.",
          options: ["Hockey", "Cricket", "Football", "Polo"],
          correctIndex: 1,
          funFact: "'Lagaan' was nominated for the Academy Award for Best International Feature Film.",
        },
        {
          question: "In 'Zindagi Na Milegi Dobara' (2011), which country hosts the three friends' transformative road trip?",
          hint: "Includes skydiving in Seville and tomato-throwing in Buñol.",
          options: ["Italy", "Spain", "Portugal", "Greece"],
          correctIndex: 1,
          funFact: "The film sparked a major surge in Indian tourism to Spain, including La Tomatina.",
        },
      ],
    },
  },
];

const DEFAULT_FALLBACK_DECK: TriviaPayload = {
  deckTitle: "World Cinema Classics Vault",
  questions: [
    {
      question: "In 'Parasite' (2019), which architectural feature symbolizes the divide between the Kim and Park families?",
      hint: "Rainwater flows down them toward the semi-basement.",
      options: ["Staircases & elevation", "Golden chandeliers", "Subway turnstiles", "Glass elevators"],
      correctIndex: 0,
      funFact: "Bong Joon-ho planned vertical framing around staircases so characters literally ascend or descend social strata.",
    },
    {
      question: "In 'Arrival' (2016), what shape are the Heptapod written logograms?",
      hint: "They reflect a non-linear experience of time.",
      options: ["Hexagons", "Circular ink rings", "Spiral triangles", "Vertical runes"],
      correctIndex: 1,
      funFact: "Artist Martine Bertrand designed over 100 distinct circular logograms for the film's visual lexicon.",
    },
    {
      question: "In 'Knives Out' (2019), what physical tell exposes Marta Cabrera whenever she tries to lie?",
      hint: "Detective Benoit Blanc spots it right away.",
      options: ["Her eye twitches", "She throws up", "She drops her teacup", "Her voice cracks"],
      correctIndex: 1,
      funFact: "Her involuntary regurgitative reaction drives the central cat-and-mouse tension.",
    },
    {
      question: "In 'Whiplash' (2014), what classic jazz standard does Andrew Neiman obsessively practice until his hands bleed?",
      hint: "Written by Juan Tizol & Duke Ellington.",
      options: ["Take Five", "Caravan", "So What", "Blue Train"],
      correctIndex: 1,
      funFact: "Miles Teller performed much of the drumming live on set, leaving real blisters on the drumsticks.",
    },
    {
      question: "Which 1994 prison drama topped IMDb's Top 250 despite flopping in its initial theatrical run?",
      hint: "Based on a Stephen King novella.",
      options: ["The Green Mile", "The Shawshank Redemption", "Cool Hand Luke", "Se7en"],
      correctIndex: 1,
      funFact: "Word-of-mouth on home video and cable television turned it into one of the most beloved films ever made.",
    },
  ],
};

function selectFallbackDeck(theme: string, avoidQuestions: string[]): TriviaPayload {
  const lower = theme.toLowerCase();
  const matched =
    THEME_FALLBACK_DECKS.find((entry) =>
      entry.keywords.some((kw) => lower.includes(kw))
    )?.deck || DEFAULT_FALLBACK_DECK;

  const avoidSet = new Set(avoidQuestions);
  const rotated = [...matched.questions].sort((a, b) => {
    const aSeen = avoidSet.has(a.question) ? 1 : 0;
    const bSeen = avoidSet.has(b.question) ? 1 : 0;
    if (aSeen !== bSeen) return aSeen - bSeen;
    return Math.random() - 0.5;
  });

  return {
    deckTitle: matched.deckTitle,
    questions: rotated,
  };
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const theme = String(body?.theme ?? "Guess the Movie (Mixed Genres)").trim();
    const difficulty = String(body?.difficulty ?? "cinephile").trim();
    const modeType = String(body?.modeType ?? "trivia").trim(); // "guess-movie" | "trivia"
    const requireUserKey = Boolean(body?.requireUserKey);
    const avoidQuestions: string[] = Array.isArray(body?.avoidQuestions)
      ? body.avoidQuestions.slice(-15).map(String)
      : [];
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
5. Make every question fresh and never repeat questions listed under "Avoid repeating".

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
        : `You are FilmoraX Quizmaster. Generate a crisp, accurate 5-question multiple-choice cinema trivia round on the requested theme and difficulty. Never repeat any question listed under "Avoid repeating".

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

    const userPrompt = [
      `Theme: "${theme}"`,
      `Difficulty: ${difficulty}`,
      `Random Seed: ${Date.now()}-${Math.floor(Math.random() * 10000)}`,
      avoidQuestions.length
        ? `Avoid repeating these questions:\n- ${avoidQuestions.join("\n- ")}`
        : "",
      "Generate 5 distinct, factual questions.",
    ]
      .filter(Boolean)
      .join("\n");

    const aiResponse = await callGeminiJson<TriviaPayload>({
      systemInstruction,
      userPrompt,
      overrideApiKey: requireUserKey ? overrideApiKey : overrideApiKey || undefined,
      temperature: 0.75,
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
        : selectFallbackDeck(theme, avoidQuestions);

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
