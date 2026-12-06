export type GeminiMode = "gemini-live" | "curated-fallback";

const DEFAULT_MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";

export type GeminiCallOptions = {
  systemInstruction: string;
  userPrompt: string;
  overrideApiKey?: string | null;
  temperature?: number;
};

export async function callGeminiJson<T>({
  systemInstruction,
  userPrompt,
  overrideApiKey,
  temperature = 0.4,
}: GeminiCallOptions): Promise<{
  data: T | null;
  mode: GeminiMode;
  model: string;
  error?: string;
}> {
  const apiKey = (overrideApiKey || process.env.GEMINI_API_KEY || "").trim();

  if (!apiKey) {
    return {
      data: null,
      mode: "curated-fallback",
      model: "curated-cinema-engine",
    };
  }

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${DEFAULT_MODEL}:generateContent?key=${encodeURIComponent(
      apiKey
    )}`;

    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: systemInstruction }],
        },
        contents: [
          {
            role: "user",
            parts: [{ text: userPrompt }],
          },
        ],
        generationConfig: {
          temperature,
          responseMimeType: "application/json",
        },
      }),
      cache: "no-store",
    });

    if (!response.ok) {
      const text = await response.text();
      return {
        data: null,
        mode: "curated-fallback",
        model: DEFAULT_MODEL,
        error: `Gemini HTTP ${response.status}: ${text.slice(0, 140)}`,
      };
    }

    const payload = await response.json();
    const rawText: string | undefined =
      payload?.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!rawText) {
      return {
        data: null,
        mode: "curated-fallback",
        model: DEFAULT_MODEL,
        error: "Empty Gemini response.",
      };
    }

    const cleaned = rawText
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/```$/i, "")
      .trim();

    const parsed = JSON.parse(cleaned) as T;
    return {
      data: parsed,
      mode: "gemini-live",
      model: DEFAULT_MODEL,
    };
  } catch (error) {
    return {
      data: null,
      mode: "curated-fallback",
      model: DEFAULT_MODEL,
      error: error instanceof Error ? error.message : "Gemini request failed.",
    };
  }
}
