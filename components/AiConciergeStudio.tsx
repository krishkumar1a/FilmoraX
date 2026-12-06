"use client";

import Image from "next/image";
import Link from "next/link";
import { FormEvent, useEffect, useRef, useState } from "react";
import { getPosterUrl } from "@/lib/poster";

type ConciergePick = {
  title: string;
  year: number;
  matchScore: number;
  whyItFits: string;
  vibeTags: string[];
  idealWatchSetting: string;
  tmdbId: number | null;
  posterPath: string | null;
  voteAverage: number | null;
  releaseDate: string | null;
  overview: string | null;
};

type ConciergeResponse = {
  mode: "gemini-live" | "curated-fallback";
  model: string;
  curatorNote: string;
  watchMoodSummary: string;
  recommendations: ConciergePick[];
  fallbackReason?: string;
};

type AiTriviaQuestion = {
  question: string;
  hint: string;
  options: [string, string, string, string];
  correctIndex: number;
  funFact: string;
};

type SceneDetectiveResponse = {
  mode: "gemini-live" | "curated-fallback";
  model: string;
  detection: {
    observedTextOrFaces?: string;
    movieTitle: string;
    year: number;
    confidence: number;
    visualClues: string[];
    spoilerFreeContext: string;
    cinematographyNote: string;
  };
  tmdb: {
    id: number;
    title: string;
    poster_path: string | null;
    release_date: string;
    vote_average: number;
    overview: string;
  } | null;
  alternatives?: Array<{
    title: string;
    year: number;
    confidence: number;
    reason: string;
    tmdbId: number | null;
  }>;
};

function createSampleSceneDataUrl(kind: "sample-inception" | "sample-interstellar"): string {
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = 360;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  if (kind === "sample-inception") {
    const g = ctx.createLinearGradient(0, 0, 640, 360);
    g.addColorStop(0, "#0b1320");
    g.addColorStop(1, "#1e293b");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 640, 360);
    // Folded city silhouette
    ctx.fillStyle = "#090d16";
    ctx.fillRect(0, 0, 640, 82);
    for (let i = 0; i < 12; i++) {
      ctx.fillRect(30 + i * 50, 82, 34, 45 + (i % 3) * 28);
    }
    // Table & brass spinning totem
    ctx.fillStyle = "#11100e";
    ctx.fillRect(0, 270, 640, 90);
    ctx.fillStyle = "#c5a15b";
    ctx.beginPath();
    ctx.moveTo(320, 268);
    ctx.lineTo(290, 212);
    ctx.lineTo(350, 212);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(316, 186, 8, 28);
    ctx.strokeStyle = "rgba(224,189,112,0.5)";
    ctx.beginPath();
    ctx.ellipse(320, 268, 42, 8, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.fillStyle = "#03050a";
    ctx.fillRect(0, 0, 640, 360);
    // Accretion disk glow
    const rg = ctx.createRadialGradient(320, 180, 34, 320, 180, 175);
    rg.addColorStop(0, "#000000");
    rg.addColorStop(0.28, "#000000");
    rg.addColorStop(0.42, "#fbbf24");
    rg.addColorStop(0.7, "rgba(217, 119, 6, 0.25)");
    rg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, 640, 360);
    ctx.strokeStyle = "#fde68a";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.ellipse(320, 180, 165, 24, -0.08, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#000000";
    ctx.beginPath();
    ctx.arc(320, 180, 48, 0, Math.PI * 2);
    ctx.fill();
  }

  return canvas.toDataURL("image/jpeg", 0.88);
}

const MOOD_PRESETS = [
  {
    label: "Rainy Night Sci-Fi Mystery",
    prompt:
      "Rainy Sunday night. I want a smart, atmospheric sci-fi mystery like Arrival or Interstellar with zero gore.",
  },
  {
    label: "Cozy Whodunit With Friends",
    prompt:
      "Cozy weekend group watch—clever twists, witty dialogue, stylish mystery like Knives Out.",
  },
  {
    label: "Family Comedy (All Ages)",
    prompt:
      "Heartwarming, hilarious crowd-pleaser to watch with parents and grandparents without awkward scenes.",
  },
  {
    label: "Creative Spark & Wanderlust",
    prompt:
      "I feel burned out and need an uplifting, visually stunning film that sparks creativity and adventure.",
  },
  {
    label: "Edge-of-Seat Dark Thriller",
    prompt:
      "Gripping social thriller or psychological puzzle with unforgettable twists and sharp pacing.",
  },
  {
    label: "Magical Animated Escape",
    prompt:
      "Hand-crafted animated wonder with rich music, emotion, and timeless storytelling.",
  },
];

const TRIVIA_THEMES = [
  "World Cinema Classics",
  "Christopher Nolan Mind-Benders",
  "Studio Ghibli & Animation",
  "90s & 2000s Sci-Fi",
  "Indian Cinema Gems",
];

const STORAGE_GEMINI_KEY = "filmorax_gemini_key";

export default function AiConciergeStudio() {
  const [activeTab, setActiveTab] = useState<"concierge" | "detective" | "trivia">("concierge");
  const [geminiKey, setGeminiKey] = useState("");
  const [showKeyBox, setShowKeyBox] = useState(false);

  // Scene Detective state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [scenePreview, setScenePreview] = useState("");
  const [sceneBase64, setSceneBase64] = useState("");
  const [sceneMime, setSceneMime] = useState("image/jpeg");
  const [sceneSampleId, setSceneSampleId] = useState("");
  const [sceneClueText, setSceneClueText] = useState("");
  const [sceneLoading, setSceneLoading] = useState(false);
  const [sceneError, setSceneError] = useState("");
  const [sceneResult, setSceneResult] = useState<SceneDetectiveResponse | null>(null);

  // Concierge state
  const [prompt, setPrompt] = useState(MOOD_PRESETS[0].prompt);
  const [activeMood, setActiveMood] = useState(MOOD_PRESETS[0].label);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState("");
  const [result, setResult] = useState<ConciergeResponse | null>(null);

  // AI Trivia state
  const [triviaTheme, setTriviaTheme] = useState(TRIVIA_THEMES[0]);
  const [difficulty, setDifficulty] = useState<"casual" | "cinephile" | "director">("cinephile");
  const [triviaLoading, setTriviaLoading] = useState(false);
  const [triviaDeckTitle, setTriviaDeckTitle] = useState("");
  const [triviaMode, setTriviaMode] = useState<"gemini-live" | "curated-fallback" | null>(null);
  const [questions, setQuestions] = useState<AiTriviaQuestion[]>([]);
  const [seenQuestions, setSeenQuestions] = useState<string[]>([]);
  const [qIndex, setQIndex] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [triviaScore, setTriviaScore] = useState(0);
  const [triviaDone, setTriviaDone] = useState(false);

  useEffect(() => {
    let active = true;
    const saved = window.localStorage.getItem(STORAGE_GEMINI_KEY) || "";
    const loadInitial = async () => {
      if (!active) return;
      if (saved) setGeminiKey(saved);
      setLoading(true);
      try {
        const headers: Record<string, string> = {
          "Content-Type": "application/json",
        };
        if (saved.trim()) headers["x-gemini-key"] = saved.trim();
        const res = await fetch("/api/ai/concierge", {
          method: "POST",
          headers,
          body: JSON.stringify({
            prompt: MOOD_PRESETS[0].prompt,
            mood: MOOD_PRESETS[0].label,
            count: 6,
          }),
        });
        if (!res.ok || !active) return;
        const data = await res.json();
        if (active) setResult(data);
      } finally {
        if (active) setLoading(false);
      }
    };
    void loadInitial();
    return () => {
      active = false;
    };
  }, []);

  function saveKey(next: string) {
    setGeminiKey(next);
    if (next.trim()) {
      window.localStorage.setItem(STORAGE_GEMINI_KEY, next.trim());
    } else {
      window.localStorage.removeItem(STORAGE_GEMINI_KEY);
    }
  }

  async function runConcierge(customPrompt?: string, moodLabel?: string) {
    const text = (customPrompt ?? prompt).trim();
    if (!text) return;

    setLoading(true);
    setError("");
    setActiveMood(moodLabel || "");
    setHasMore(true);

    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (geminiKey.trim()) {
        headers["x-gemini-key"] = geminiKey.trim();
      }

      const res = await fetch("/api/ai/concierge", {
        method: "POST",
        headers,
        body: JSON.stringify({
          prompt: text,
          mood: moodLabel || "",
          count: 6,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to curate recommendations.");
      }
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  async function loadMoreRecommendations() {
    if (!result || loadingMore) return;
    const text = prompt.trim();
    if (!text) return;

    setLoadingMore(true);
    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (geminiKey.trim()) {
        headers["x-gemini-key"] = geminiKey.trim();
      }

      const excludeTitles = result.recommendations.map((r) => r.title);
      const res = await fetch("/api/ai/concierge", {
        method: "POST",
        headers,
        body: JSON.stringify({
          prompt: text,
          mood: activeMood,
          excludeTitles,
          count: 4,
        }),
      });

      const data = (await res.json()) as ConciergeResponse;
      if (!res.ok) return;

      const incoming = Array.isArray(data.recommendations)
        ? data.recommendations
        : [];
      if (incoming.length === 0) {
        setHasMore(false);
        return;
      }

      setResult((prev) => {
        if (!prev) return data;
        const existing = new Set(prev.recommendations.map((r) => r.title.toLowerCase()));
        const unique = incoming.filter((r) => !existing.has(r.title.toLowerCase()));
        if (unique.length === 0) {
          setHasMore(false);
          return prev;
        }
        return {
          ...prev,
          recommendations: [...prev.recommendations, ...unique],
        };
      });
    } finally {
      setLoadingMore(false);
    }
  }

  // Initial recommendations are loaded in the mount effect above

  async function startTrivia(e?: FormEvent) {
    e?.preventDefault();
    setTriviaLoading(true);
    setQuestions([]);
    setQIndex(0);
    setSelectedOpt(null);
    setShowHint(false);
    setTriviaScore(0);
    setTriviaDone(false);

    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (geminiKey.trim()) {
        headers["x-gemini-key"] = geminiKey.trim();
      }

      const res = await fetch("/api/ai/trivia", {
        method: "POST",
        headers,
        body: JSON.stringify({
          theme: triviaTheme,
          difficulty,
          avoidQuestions: seenQuestions,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to generate trivia.");
      const loaded: AiTriviaQuestion[] = data.questions || [];
      setQuestions(loaded);
      setSeenQuestions((prev) => [
        ...prev.slice(-15),
        ...loaded.map((q) => q.question),
      ]);
      setTriviaDeckTitle(data.deckTitle || triviaTheme);
      setTriviaMode(data.mode || "curated-fallback");
    } catch {
      setQuestions([]);
    } finally {
      setTriviaLoading(false);
    }
  }

  async function runSceneDetective(
    overrideBase64?: string,
    overrideMime?: string,
    overrideSampleId?: string
  ) {
    const b64 = overrideBase64 ?? sceneBase64;
    if (!b64) {
      setSceneError("Upload a movie screenshot/poster or pick a sample scene first.");
      return;
    }
    setSceneLoading(true);
    setSceneError("");
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 22000);
    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (geminiKey.trim()) {
        headers["x-gemini-key"] = geminiKey.trim();
      }
      const res = await fetch("/api/ai/scene-detective", {
        method: "POST",
        headers,
        signal: controller.signal,
        body: JSON.stringify({
          imageBase64: b64,
          mimeType: overrideMime ?? sceneMime,
          clueText: sceneClueText,
          sampleId: overrideSampleId ?? sceneSampleId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to analyze this image.");
      }
      setSceneResult(data);
    } catch (err) {
      const msg =
        err instanceof Error && err.name === "AbortError"
          ? "Request timed out due to heavy Gemini demand — please click Identify Film again."
          : err instanceof Error
          ? err.message
          : "Scene analysis failed.";
      setSceneError(msg);
      setSceneResult(null);
    } finally {
      window.clearTimeout(timeoutId);
      setSceneLoading(false);
    }
  }

  function handleSceneFile(file: File | undefined) {
    if (!file || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new window.Image();
      img.onload = () => {
        const maxDim = 960;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressed = canvas.toDataURL("image/jpeg", 0.84);
        const rawB64 = compressed.split(",")[1] || "";
        setScenePreview(compressed);
        setSceneBase64(rawB64);
        setSceneMime("image/jpeg");
        setSceneSampleId("");
        setSceneResult(null);
        setSceneError("");
      };
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
  }

  function loadSampleScene(kind: "sample-inception" | "sample-interstellar") {
    const dataUrl = createSampleSceneDataUrl(kind);
    const rawB64 = dataUrl.split(",")[1] || "";
    setScenePreview(dataUrl);
    setSceneBase64(rawB64);
    setSceneMime("image/jpeg");
    setSceneSampleId(kind);
    setSceneResult(null);
    void runSceneDetective(rawB64, "image/jpeg", kind);
  }

  const currentQuestion = questions[qIndex];

  return (
    <div className="space-y-10">
      {/* Studio Controls & Mode Switcher */}
      <div className="flex flex-col gap-4 rounded-2xl border border-[#3a2b20] bg-[#11100e]/95 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("concierge")}
            className={`border px-5 py-2.5 text-xs font-bold uppercase tracking-[0.2em] transition ${
              activeTab === "concierge"
                ? "border-[#c5a15b] bg-[#b9934f] text-[#100d09]"
                : "border-[#3a2b20] bg-[#0b0908] text-[#cbbda7] hover:border-[#80633a]"
            }`}
          >
            ✦ Gemini Mood Concierge
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("detective")}
            className={`border px-5 py-2.5 text-xs font-bold uppercase tracking-[0.2em] transition ${
              activeTab === "detective"
                ? "border-[#c5a15b] bg-[#b9934f] text-[#100d09]"
                : "border-[#3a2b20] bg-[#0b0908] text-[#cbbda7] hover:border-[#80633a]"
            }`}
          >
            📸 Scene Detective
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab("trivia");
              if (questions.length === 0 && !triviaLoading) {
                void startTrivia();
              }
            }}
            className={`border px-5 py-2.5 text-xs font-bold uppercase tracking-[0.2em] transition ${
              activeTab === "trivia"
                ? "border-[#c5a15b] bg-[#b9934f] text-[#100d09]"
                : "border-[#3a2b20] bg-[#0b0908] text-[#cbbda7] hover:border-[#80633a]"
            }`}
          >
            ◆ Director&apos;s Cut AI Trivia
          </button>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-[11px] font-mono uppercase tracking-wider text-[#9f917d]">
            {geminiKey.trim()
              ? "● Personal Gemini Key Active"
              : "● Built-in Server / Vault Engine"}
          </span>
          <button
            type="button"
            onClick={() => setShowKeyBox((v) => !v)}
            className="border border-[#80633a] bg-[#0b0908] px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.15em] text-[#c5a15b] transition hover:border-[#c5a15b]"
          >
            {showKeyBox ? "Close Key" : geminiKey.trim() ? "Gemini Key ✓" : "Optional API Key"}
          </button>
        </div>
      </div>

      {showKeyBox && (
        <div className="rounded-2xl border border-[#80633a]/60 bg-[#15110e] p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <label
                htmlFor="concierge-gemini-key"
                className="block text-xs font-semibold uppercase tracking-[0.2em] text-[#c5a15b]"
              >
                Optional Google AI Studio Gemini Key (stored in browser only)
              </label>
              <input
                id="concierge-gemini-key"
                type="password"
                value={geminiKey}
                onChange={(e) => saveKey(e.target.value)}
                placeholder="AIzaSy... (optional — works seamlessly without a key too)"
                className="mt-2 w-full rounded-xl border border-[#3a2b20] bg-[#0b0908] px-4 py-2.5 text-sm text-[#f3ead7] outline-none focus:border-[#c5a15b]"
              />
            </div>
            {geminiKey && (
              <button
                type="button"
                onClick={() => saveKey("")}
                className="border border-[#3a2b20] px-4 py-2.5 text-xs uppercase tracking-wider text-[#cbbda7] hover:border-[#c5a15b]"
              >
                Clear
              </button>
            )}
          </div>
        </div>
      )}

      {/* TAB 1: MOOD CONCIERGE */}
      {activeTab === "concierge" && (
        <div className="space-y-10">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void runConcierge();
            }}
            className="rounded-2xl border border-[#80633a]/70 bg-[#11100e]/95 p-6 shadow-[0_0_50px_rgba(184,145,72,0.08)] sm:p-8"
          >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-[0.3em] text-[#c5a15b]">
                Describe Your Mood, Reference Films, or Watch Scenario
              </span>
              <span className="text-xs text-[#887963]">
                Instant TMDB Poster Hydration
              </span>
            </div>

            <textarea
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="e.g., Late-night mind-bending sci-fi like Interstellar meets Knives Out, under 2.5 hours, minimal gore..."
              className="w-full rounded-xl border border-[#3a2b20] bg-[#0b0908] p-4 font-serif text-lg text-[#f5ead3] outline-none placeholder:text-[#625544] focus:border-[#c5a15b]"
            />

            {/* Presets */}
            <div className="mt-4 flex flex-wrap gap-2">
              {MOOD_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    setPrompt(preset.prompt);
                    void runConcierge(preset.prompt, preset.label);
                  }}
                  className="rounded-full border border-[#3a2b20] bg-[#0b0908] px-3.5 py-1.5 text-xs text-[#cbbda7] transition hover:border-[#c5a15b] hover:text-[#e0bd70]"
                >
                  ✦ {preset.label}
                </button>
              ))}
            </div>

            {/* Submit */}
            <div className="mt-6 flex justify-end border-t border-[#3a2b20] pt-5">
              <button
                type="submit"
                disabled={loading}
                className="w-full border border-[#c5a15b] bg-[#b9934f] px-7 py-2.5 text-xs font-bold uppercase tracking-[0.2em] text-[#100d09] transition hover:bg-[#d0ae68] disabled:opacity-50 sm:w-auto"
              >
                {loading ? "Curating..." : "Curate My Screening"}
              </button>
            </div>

            {error && (
              <p className="mt-4 text-sm text-red-400">{error}</p>
            )}
          </form>

          {/* Recommendations Output */}
          {result && (
            <div className="space-y-6">
              <div className="rounded-2xl border border-[#3a2b20] bg-[#14100d] p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-[0.3em] text-[#c5a15b]">
                      {result.watchMoodSummary}
                    </span>
                    <p className="mt-2 font-serif text-xl italic text-[#f3ead7]">
                      “{result.curatorNote}”
                    </p>
                  </div>
                  <span className="border border-[#80633a]/50 bg-[#0b0908] px-3 py-1 font-mono text-[11px] uppercase text-[#c5a15b]">
                    {result.mode === "gemini-live"
                      ? `Live Gemini (${result.model})`
                      : "Curated Vault Fallback"}
                  </span>
                </div>
              </div>

              <div className="grid gap-6 md:grid-cols-2">
                {result.recommendations.map((rec, idx) => {
                  const cardContent = (
                    <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-[#3a2b20] bg-[#11100e] transition duration-300 hover:border-[#c5a15b] sm:flex-row">
                      <div className="relative aspect-[2/3] w-full shrink-0 bg-[#171310] sm:w-40">
                        {getPosterUrl(rec.posterPath, "w500") ? (
                          <Image
                            src={getPosterUrl(rec.posterPath, "w500")!}
                            alt={rec.title}
                            fill
                            unoptimized
                            className="object-cover"
                          />
                        ) : (
                          <div className="flex h-full flex-col items-center justify-center p-4 text-center">
                            <span className="font-serif text-3xl text-[#c5a15b]">
                              0{idx + 1}
                            </span>
                            <span className="mt-2 text-xs uppercase tracking-widest text-[#887963]">
                              {rec.year}
                            </span>
                          </div>
                        )}
                        <div className="absolute left-2.5 top-2.5 border border-[#c5a15b]/60 bg-[#0b0908]/90 px-2.5 py-1 text-[11px] font-bold text-[#e0bd70]">
                          {rec.matchScore}% Match
                        </div>
                      </div>

                      <div className="flex flex-1 flex-col justify-between p-5">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="font-serif text-2xl font-semibold text-[#f5ead3]">
                              {rec.title}
                            </h3>
                            {rec.voteAverage !== null && (
                              <span className="shrink-0 text-xs font-semibold text-[#e0bd70]">
                                ★ {rec.voteAverage.toFixed(1)}
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-xs uppercase tracking-widest text-[#887963]">
                            {rec.releaseDate?.slice(0, 4) || rec.year}
                          </p>

                          <p className="mt-3 text-sm leading-6 text-[#cbbda7]">
                            {rec.whyItFits}
                          </p>

                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {rec.vibeTags.map((tag) => (
                              <span
                                key={tag}
                                className="rounded-full border border-[#3a2b20] bg-[#0b0908] px-2.5 py-0.5 text-[11px] text-[#c5a15b]"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        </div>

                        <div className="mt-4 flex items-center justify-between gap-3 border-t border-[#3a2b20] pt-3">
                          <span className="text-xs text-[#887963]">
                            🍿 {rec.idealWatchSetting}
                          </span>
                          {rec.tmdbId && (
                            <span className="shrink-0 text-xs font-semibold uppercase tracking-wider text-[#c5a15b]">
                              Inspect Film →
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );

                  return rec.tmdbId ? (
                    <Link key={`${rec.title}-${idx}`} href={`/movies/${rec.tmdbId}`}>
                      {cardContent}
                    </Link>
                  ) : (
                    <div key={`${rec.title}-${idx}`}>{cardContent}</div>
                  );
                })}
              </div>

              {hasMore && (
                <div className="flex justify-center pt-2">
                  <button
                    type="button"
                    disabled={loadingMore}
                    onClick={() => void loadMoreRecommendations()}
                    className="border border-[#80633a] bg-[#15110e] px-8 py-3 text-xs font-bold uppercase tracking-[0.22em] text-[#c5a15b] transition hover:border-[#c5a15b] hover:bg-[#b9934f] hover:text-[#100d09] disabled:opacity-50"
                  >
                    {loadingMore
                      ? "Loading More Films..."
                      : "Load More Recommendations"}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: SCENE & POSTER DETECTIVE */}
      {activeTab === "detective" && (
        <div className="space-y-8">
          <div className="rounded-2xl border border-[#80633a]/70 bg-[#11100e] p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="text-xs font-semibold uppercase tracking-[0.3em] text-[#c5a15b]">
                  Gemini Multimodal Vision
                </span>
                <h2 className="mt-1 font-serif text-2xl font-semibold text-[#f5ead3]">
                  Identify Any Movie From a Screenshot, Poster, or Ticket
                </h2>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => loadSampleScene("sample-inception")}
                  className="rounded-full border border-[#3a2b20] bg-[#0b0908] px-3.5 py-1.5 text-xs text-[#cbbda7] hover:border-[#c5a15b] hover:text-[#e0bd70]"
                >
                  ✦ Sample 1: Spinning Totem Still
                </button>
                <button
                  type="button"
                  onClick={() => loadSampleScene("sample-interstellar")}
                  className="rounded-full border border-[#3a2b20] bg-[#0b0908] px-3.5 py-1.5 text-xs text-[#cbbda7] hover:border-[#c5a15b] hover:text-[#e0bd70]"
                >
                  ✦ Sample 2: Black Hole Horizon
                </button>
              </div>
            </div>

            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                handleSceneFile(e.dataTransfer.files?.[0]);
              }}
              onClick={() => fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  fileInputRef.current?.click();
                }
              }}
              className="mt-5 cursor-pointer rounded-2xl border-2 border-dashed border-[#4a3928] bg-[#0b0908] p-6 text-center transition hover:border-[#c5a15b]"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                hidden
                onChange={(e) => handleSceneFile(e.target.files?.[0])}
              />
              {scenePreview ? (
                <div className="mx-auto max-w-md space-y-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={scenePreview}
                    alt="Uploaded scene preview"
                    className="mx-auto max-h-60 rounded-xl border border-[#3a2b20] object-contain"
                  />
                  <p className="text-xs text-[#9f917d]">
                    Click or drop another image to replace
                  </p>
                </div>
              ) : (
                <div className="py-6">
                  <div className="font-serif text-3xl text-[#c5a15b]">📸</div>
                  <p className="mt-2 text-sm text-[#cbbda7]">
                    Drop any movie frame, poster, meme, or ticket photo here — or{" "}
                    <span className="font-semibold text-[#e0bd70]">browse</span>
                  </p>
                </div>
              )}
            </div>

            <div className="mt-5 flex flex-col gap-3 sm:flex-row">
              <input
                type="text"
                value={sceneClueText}
                onChange={(e) => setSceneClueText(e.target.value)}
                placeholder="Optional hint (e.g. '90s thriller I saw on TV' or 'Which actor is this?')..."
                className="flex-1 rounded-xl border border-[#3a2b20] bg-[#0b0908] px-4 py-2.5 text-sm text-[#f3ead7] outline-none focus:border-[#c5a15b]"
              />
              <button
                type="button"
                disabled={sceneLoading || !sceneBase64}
                onClick={() => void runSceneDetective()}
                className="border border-[#c5a15b] bg-[#b9934f] px-6 py-2.5 text-xs font-bold uppercase tracking-[0.2em] text-[#100d09] transition hover:bg-[#d0ae68] disabled:opacity-50"
              >
                {sceneLoading ? "Investigating..." : "Identify Film →"}
              </button>
            </div>

            {sceneError && (
              <p className="mt-4 rounded-xl border border-red-500/40 bg-red-950/30 px-4 py-3 text-sm text-red-200">
                {sceneError}
              </p>
            )}
          </div>

          {sceneResult && (
            <div className="overflow-hidden rounded-2xl border border-[#80633a]/70 bg-[#11100e] p-6 sm:p-8">
              <div className="grid gap-6 md:grid-cols-[180px_1fr]">
                <div className="relative aspect-[2/3] overflow-hidden rounded-xl border border-[#3a2b20] bg-[#171310]">
                  {getPosterUrl(sceneResult.tmdb?.poster_path, "w500") ? (
                    <Image
                      src={getPosterUrl(sceneResult.tmdb?.poster_path, "w500")!}
                      alt={sceneResult.detection.movieTitle}
                      fill
                      unoptimized
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center p-4 text-center font-serif text-lg text-[#c5a15b]">
                      {sceneResult.detection.movieTitle}
                    </div>
                  )}
                </div>

                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-semibold uppercase tracking-[0.3em] text-[#c5a15b]">
                        {sceneResult.detection.confidence}% Visual Match ·{" "}
                        {sceneResult.mode === "gemini-live"
                          ? `Live Gemini (${sceneResult.model})`
                          : "Sample Demo"}
                      </span>
                      <h3 className="mt-1 font-serif text-3xl font-semibold text-[#f5ead3]">
                        {sceneResult.detection.movieTitle}{" "}
                        <span className="text-lg text-[#887963]">
                          ({sceneResult.detection.year})
                        </span>
                      </h3>
                    </div>

                    {sceneResult.tmdb && (
                      <Link
                        href={`/movies/${sceneResult.tmdb.id}`}
                        className="border border-[#c5a15b] bg-[#b9934f] px-4 py-2 text-xs font-bold uppercase tracking-[0.18em] text-[#100d09] transition hover:bg-[#d0ae68]"
                      >
                        Open on FilmoraX →
                      </Link>
                    )}
                  </div>

                  <p className="text-sm leading-6 text-[#cbbda7]">
                    {sceneResult.detection.spoilerFreeContext}
                  </p>

                  <div className="rounded-xl border border-[#3a2b20] bg-[#0b0908] p-4">
                    <div className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[#c5a15b]">
                      Visual Clues Detected
                    </div>
                    <ul className="mt-2 space-y-1 text-xs text-[#f3ead7]">
                      {sceneResult.detection.visualClues.map((clue) => (
                        <li key={clue}>◆ {clue}</li>
                      ))}
                    </ul>
                  </div>

                  <p className="text-xs text-[#9f917d]">
                    🎥 <strong>Cinematography:</strong>{" "}
                    {sceneResult.detection.cinematographyNote}
                  </p>

                  {sceneResult.detection.observedTextOrFaces && (
                    <p className="text-xs text-[#887963]">
                      👁 <strong>Observed Subject / Text:</strong>{" "}
                      {sceneResult.detection.observedTextOrFaces}
                    </p>
                  )}

                  {sceneResult.alternatives && sceneResult.alternatives.length > 0 && (
                    <div className="rounded-xl border border-[#3a2b20] bg-[#0b0908] p-4">
                      <div className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[#c5a15b]">
                        Other Possible Matches
                      </div>
                      <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                        {sceneResult.alternatives.map((alt) => (
                          <div
                            key={`${alt.title}-${alt.year}`}
                            className="flex items-center justify-between gap-2 rounded-lg border border-[#3a2b20] bg-[#11100e] px-3 py-2 text-xs"
                          >
                            <div>
                              <span className="font-semibold text-[#f3ead7]">
                                {alt.title} ({alt.year})
                              </span>
                              <span className="ml-2 text-[#c5a15b]">
                                {alt.confidence}%
                              </span>
                              <div className="text-[11px] text-[#887963]">
                                {alt.reason}
                              </div>
                            </div>
                            {alt.tmdbId && (
                              <Link
                                href={`/movies/${alt.tmdbId}`}
                                className="shrink-0 text-[11px] font-semibold text-[#e0bd70] hover:underline"
                              >
                                View →
                              </Link>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: AI DIRECTOR'S CUT TRIVIA */}
      {activeTab === "trivia" && (
        <div className="space-y-8">
          <form
            onSubmit={startTrivia}
            className="rounded-2xl border border-[#80633a]/70 bg-[#11100e] p-6"
          >
            <div className="grid gap-4 sm:grid-cols-[1fr_200px_auto]">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-[0.2em] text-[#c5a15b]">
                  Any Cinema Theme or Director
                </label>
                <input
                  type="text"
                  value={triviaTheme}
                  onChange={(e) => setTriviaTheme(e.target.value)}
                  placeholder="e.g., Christopher Nolan, 90s Sci-Fi, Bollywood Classics..."
                  className="mt-2 w-full rounded-xl border border-[#3a2b20] bg-[#0b0908] px-4 py-2.5 text-sm text-[#f3ead7] outline-none focus:border-[#c5a15b]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-[0.2em] text-[#c5a15b]">
                  Difficulty
                </label>
                <select
                  value={difficulty}
                  onChange={(e) =>
                    setDifficulty(e.target.value as "casual" | "cinephile" | "director")
                  }
                  className="mt-2 w-full rounded-xl border border-[#3a2b20] bg-[#0b0908] px-3.5 py-2.5 text-sm text-[#f3ead7] outline-none focus:border-[#c5a15b]"
                >
                  <option value="casual">Casual Viewer</option>
                  <option value="cinephile">Cinephile</option>
                  <option value="director">Director&apos;s Cut (Hard)</option>
                </select>
              </div>

              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={triviaLoading}
                  className="w-full border border-[#c5a15b] bg-[#b9934f] px-6 py-2.5 text-xs font-bold uppercase tracking-[0.2em] text-[#100d09] transition hover:bg-[#d0ae68] disabled:opacity-50"
                >
                  {triviaLoading ? "Generating..." : "Generate AI Quiz"}
                </button>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {TRIVIA_THEMES.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTriviaTheme(t)}
                  className="rounded-full border border-[#3a2b20] bg-[#0b0908] px-3 py-1 text-xs text-[#cbbda7] hover:border-[#c5a15b]"
                >
                  {t}
                </button>
              ))}
            </div>
            {triviaMode === "curated-fallback" && (
              <p className="mt-3 text-xs text-[#9f917d]">
                Showing themed Vault Bank questions. Enter your Gemini key under{" "}
                <strong className="text-[#c5a15b]">Optional API Key</strong> above (or set{" "}
                <code>GEMINI_API_KEY</code> on Vercel) for unlimited live AI questions.
              </p>
            )}
          </form>

          {triviaLoading && (
            <div className="rounded-2xl border border-[#3a2b20] bg-[#11100e] p-12 text-center text-[#cbbda7]">
              Composing 5 custom cinema trivia questions...
            </div>
          )}

          {!triviaLoading && triviaDone && (
            <div className="rounded-2xl border border-[#c5a15b]/60 bg-[#14100d] p-8 text-center">
              <p className="text-xs uppercase tracking-[0.3em] text-[#c5a15b]">
                Screening Complete · {triviaDeckTitle}
              </p>
              <h3 className="mt-3 font-serif text-4xl font-semibold text-[#f5ead3]">
                {triviaScore} / {questions.length} Correct
              </h3>
              <p className="mt-3 text-sm text-[#cbbda7]">
                {triviaScore === questions.length
                  ? "Master Archivist — flawless score!"
                  : triviaScore >= 3
                  ? "True Cinephile — sharp cinema instincts."
                  : "Great warm-up — spin up another theme!"}
              </p>
              <button
                type="button"
                onClick={() => void startTrivia()}
                className="mt-6 border border-[#c5a15b] bg-[#b9934f] px-6 py-2.5 text-xs font-bold uppercase tracking-[0.2em] text-[#100d09]"
              >
                Play Another Round
              </button>
            </div>
          )}

          {!triviaLoading && !triviaDone && currentQuestion && (
            <div className="rounded-2xl border border-[#3a2b20] bg-[#11100e] p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#3a2b20] pb-4">
                <span className="text-xs font-semibold uppercase tracking-[0.25em] text-[#c5a15b]">
                  {triviaDeckTitle} · Question {qIndex + 1} of {questions.length}
                </span>
                <span className="font-mono text-xs text-[#887963]">
                  Score: {triviaScore} ·{" "}
                  {triviaMode === "gemini-live" ? "Gemini Live" : "Vault Bank"}
                </span>
              </div>

              <h3 className="mt-6 font-serif text-2xl leading-snug text-[#f5ead3]">
                {currentQuestion.question}
              </h3>

              <div className="mt-3">
                <button
                  type="button"
                  onClick={() => setShowHint((v) => !v)}
                  className="text-xs uppercase tracking-wider text-[#c5a15b] hover:underline"
                >
                  {showHint ? `Hint: ${currentQuestion.hint}` : "Reveal Director's Hint"}
                </button>
              </div>

              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                {currentQuestion.options.map((opt, idx) => {
                  const answered = selectedOpt !== null;
                  const isCorrect = idx === currentQuestion.correctIndex;
                  const isChosen = idx === selectedOpt;

                  let styleClass =
                    "border-[#3a2b20] bg-[#0b0908] text-[#f3ead7] hover:border-[#c5a15b]";
                  if (answered) {
                    if (isCorrect) {
                      styleClass =
                        "border-emerald-500/70 bg-emerald-950/40 text-emerald-200";
                    } else if (isChosen) {
                      styleClass = "border-red-500/70 bg-red-950/40 text-red-200";
                    } else {
                      styleClass = "border-[#3a2b20] bg-[#0b0908]/50 text-[#625544]";
                    }
                  }

                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={answered}
                      onClick={() => {
                        setSelectedOpt(idx);
                        if (idx === currentQuestion.correctIndex) {
                          setTriviaScore((s) => s + 1);
                        }
                      }}
                      className={`rounded-xl border p-4 text-left text-sm transition ${styleClass}`}
                    >
                      <span className="mr-2 font-mono text-xs text-[#c5a15b]">
                        {String.fromCharCode(65 + idx)}.
                      </span>
                      {opt}
                    </button>
                  );
                })}
              </div>

              {selectedOpt !== null && (
                <div className="mt-6 rounded-xl border border-[#80633a]/50 bg-[#15110e] p-4">
                  <p className="text-sm text-[#e0bd70]">
                    🎬 <strong>Behind the Scenes:</strong> {currentQuestion.funFact}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      if (qIndex + 1 >= questions.length) {
                        setTriviaDone(true);
                      } else {
                        setQIndex((i) => i + 1);
                        setSelectedOpt(null);
                        setShowHint(false);
                      }
                    }}
                    className="mt-4 border border-[#c5a15b] bg-[#b9934f] px-5 py-2 text-xs font-bold uppercase tracking-[0.2em] text-[#100d09]"
                  >
                    {qIndex + 1 >= questions.length ? "Finish Round" : "Next Question →"}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
