export type GeminiMode = "gemini-live" | "curated-fallback";

const DEFAULT_MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
const CANDIDATE_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-3.8-flash",
  "gemini-3.1-flash-lite",
];

export type GeminiCallOptions = {
  systemInstruction: string;
  userPrompt: string;
  overrideApiKey?: string | null;
  temperature?: number;
  imageBase64?: string;
  imageMimeType?: string;
};

async function discoverFlashModel(apiKey: string): Promise<string | null> {
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(
        apiKey
      )}`,
      { signal: AbortSignal.timeout(2500), cache: "no-store" }
    );
    if (!res.ok) return null;
    const json = (await res.json()) as {
      models?: Array<{
        name?: string;
        supportedGenerationMethods?: string[];
      }>;
    };
    const match = (json.models || []).find(
      (m) =>
        m.name?.includes("gemini") &&
        m.name?.includes("flash") &&
        m.supportedGenerationMethods?.includes("generateContent")
    );
    if (!match?.name) return null;
    return match.name.replace(/^models\//, "");
  } catch {
    return null;
  }
}

async function postGenerateContent(
  model: string,
  apiKey: string,
  systemInstruction: string,
  userPrompt: string,
  temperature: number,
  imageBase64?: string,
  imageMimeType?: string
) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
    apiKey
  )}`;

  const parts: Array<
    { text: string } | { inlineData: { mimeType: string; data: string } }
  > = [{ text: userPrompt }];

  if (imageBase64) {
    parts.push({
      inlineData: {
        mimeType: imageMimeType || "image/jpeg",
        data: imageBase64,
      },
    });
  }

  return fetch(endpoint, {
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
          parts,
        },
      ],
      generationConfig: {
        temperature,
        responseMimeType: "application/json",
      },
    }),
    signal: AbortSignal.timeout(6500),
    cache: "no-store",
  });
}

export async function callGeminiJson<T>({
  systemInstruction,
  userPrompt,
  overrideApiKey,
  temperature = 0.4,
  imageBase64,
  imageMimeType,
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

  const baseModels = imageBase64
    ? ["gemini-3.8-flash", "gemini-3.5-flash-lite", "gemini-3.1-flash-lite"]
    : [DEFAULT_MODEL, ...CANDIDATE_MODELS];
  const modelsToTry = Array.from(new Set(baseModels));
  let lastError = "Gemini request failed.";
  let lastModel = DEFAULT_MODEL;

  try {
    for (let i = 0; i <= modelsToTry.length; i++) {
      let model = modelsToTry[i];
      if (!model) {
        const discovered = await discoverFlashModel(apiKey);
        if (!discovered || modelsToTry.includes(discovered)) break;
        model = discovered;
      }

      lastModel = model;
      let response: Response;
      try {
        response = await postGenerateContent(
          model,
          apiKey,
          systemInstruction,
          userPrompt,
          temperature,
          imageBase64,
          imageMimeType
        );
      } catch (err) {
        lastError = `Gemini timeout/network (${model}): ${
          err instanceof Error ? err.message : "request error"
        }`;
        continue;
      }

      if (
        response.status === 404 ||
        response.status === 429 ||
        response.status >= 500
      ) {
        const text = await response.text();
        lastError = `Gemini HTTP ${response.status} (${model}): ${text.slice(0, 140)}`;
        continue;
      }

      if (!response.ok) {
        const text = await response.text();
        return {
          data: null,
          mode: "curated-fallback",
          model,
          error: `Gemini HTTP ${response.status}: ${text.slice(0, 160)}`,
        };
      }

      const payload = await response.json();
      const rawText: string | undefined =
        payload?.candidates?.[0]?.content?.parts?.[0]?.text;

      if (!rawText) {
        return {
          data: null,
          mode: "curated-fallback",
          model,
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
        model,
      };
    }

    return {
      data: null,
      mode: "curated-fallback",
      model: lastModel,
      error: lastError,
    };
  } catch (error) {
    return {
      data: null,
      mode: "curated-fallback",
      model: lastModel,
      error: error instanceof Error ? error.message : "Gemini request failed.",
    };
  }
}
