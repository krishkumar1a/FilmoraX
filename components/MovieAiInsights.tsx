"use client";

import { FormEvent, useEffect, useState } from "react";

type MovieInsights = {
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

type Props = {
  movieId: number;
  title: string;
  overview: string;
  releaseDate: string;
  runtime: number | null;
  genres: string[];
  director: string;
  cast: string[];
};

const STORAGE_GEMINI_KEY = "filmorax_gemini_key";

export default function MovieAiInsights(props: Props) {
  const [insights, setInsights] = useState<MovieInsights | null>(null);
  const [mode, setMode] = useState<"gemini-live" | "curated-fallback">("curated-fallback");
  const [reviewCount, setReviewCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [question, setQuestion] = useState("");
  const [spoilerFree, setSpoilerFree] = useState(true);
  const [geminiKey, setGeminiKey] = useState("");

  async function fetchInsights(customQuestion?: string) {
    setLoading(true);
    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      const savedKey = window.localStorage.getItem(STORAGE_GEMINI_KEY) || geminiKey;
      if (savedKey.trim()) {
        headers["x-gemini-key"] = savedKey.trim();
      }

      const res = await fetch("/api/ai/movie-insights", {
        method: "POST",
        headers,
        body: JSON.stringify({
          ...props,
          question: customQuestion ?? question,
          spoilerFree,
        }),
      });

      if (!res.ok) return;
      const data = await res.json();
      setInsights(data.insights || null);
      setMode(data.mode || "curated-fallback");
      setReviewCount(data.reviewCount || 0);
    } finally {
      setLoading(false);
    }
  }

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

        const res = await fetch("/api/ai/movie-insights", {
          method: "POST",
          headers,
          body: JSON.stringify({
            movieId: props.movieId,
            title: props.title,
            overview: props.overview,
            releaseDate: props.releaseDate,
            runtime: props.runtime,
            genres: props.genres,
            director: props.director,
            cast: props.cast,
            question: "",
            spoilerFree: true,
          }),
        });
        if (!res.ok || !active) return;
        const data = await res.json();
        if (active) {
          setInsights(data.insights || null);
          setMode(data.mode || "curated-fallback");
          setReviewCount(data.reviewCount || 0);
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadInitial();
    return () => {
      active = false;
    };
  }, [
    props.movieId,
    props.title,
    props.overview,
    props.releaseDate,
    props.runtime,
    props.genres,
    props.director,
    props.cast,
  ]);

  function handleAsk(e: FormEvent) {
    e.preventDefault();
    if (!question.trim()) return;
    void fetchInsights(question);
  }

  return (
    <section className="mt-12 rounded-2xl border border-[#80633a]/60 bg-[#11100e] p-6 text-[#f3ead7] sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#3a2b20] pb-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.35em] text-[#c5a15b]">
            ✦ FilmoraX Gemini Film Analyst
          </p>
          <h2 className="mt-1 font-serif text-2xl font-semibold text-[#f5ead3]">
            AI Verdict &amp; Spoiler-Safe Companion
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setSpoilerFree((v) => !v)}
            className={`border px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider transition ${
              spoilerFree
                ? "border-emerald-500/50 bg-emerald-950/30 text-emerald-300"
                : "border-amber-500/50 bg-amber-950/30 text-amber-300"
            }`}
          >
            {spoilerFree ? "🛡 Spoiler-Free Shield: ON" : "⚠ Spoilers Allowed"}
          </button>

          <span className="border border-[#3a2b20] bg-[#0b0908] px-3 py-1.5 font-mono text-[11px] text-[#c5a15b]">
            {mode === "gemini-live" ? "Gemini Live" : "Smart Film Profile"}
          </span>
        </div>
      </div>

      {loading && !insights && (
        <p className="py-8 text-sm text-[#9f917d]">
          Analyzing film profile and FilmoraX community reviews...
        </p>
      )}

      {insights && (
        <div className="mt-6 space-y-6">
          <p className="font-serif text-xl italic text-[#e0bd70]">
            “{insights.taglineVerdict}”
          </p>

          {/* Vibe DNA Grid */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: "Pacing", value: insights.vibeProfile.pacing },
              { label: "Emotional Tone", value: insights.vibeProfile.emotionalTone },
              { label: "Visual Style", value: insights.vibeProfile.visualStyle },
              { label: "Complexity", value: insights.vibeProfile.complexity },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-xl border border-[#3a2b20] bg-[#0b0908] p-3.5"
              >
                <div className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[#887963]">
                  {item.label}
                </div>
                <div className="mt-1.5 text-sm font-medium text-[#f3ead7]">
                  {item.value}
                </div>
              </div>
            ))}
          </div>

          {/* Community Consensus & Best For */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-[#3a2b20] bg-[#0b0908] p-4">
              <div className="text-xs font-semibold uppercase tracking-[0.2em] text-[#c5a15b]">
                Community Review Consensus ({reviewCount} reviews)
              </div>
              <p className="mt-2 text-sm leading-6 text-[#cbbda7]">
                {insights.communityConsensus}
              </p>
            </div>

            <div className="rounded-xl border border-[#3a2b20] bg-[#0b0908] p-4">
              <div className="text-xs font-semibold uppercase tracking-[0.2em] text-[#c5a15b]">
                Best Suited For
              </div>
              <ul className="mt-2 space-y-1.5 text-sm text-[#cbbda7]">
                {insights.bestFor.map((b) => (
                  <li key={b}>◆ {b}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Interactive Q&A */}
          <form onSubmit={handleAsk} className="rounded-xl border border-[#3a2b20] bg-[#0b0908] p-4">
            <label
              htmlFor="film-ai-question"
              className="block text-xs font-semibold uppercase tracking-[0.2em] text-[#c5a15b]"
            >
              Ask About This Film ({spoilerFree ? "Spoiler-Free" : "Unfiltered"})
            </label>
            <div className="mt-2.5 flex flex-col gap-3 sm:flex-row">
              <input
                id="film-ai-question"
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="e.g., Is it suitable for family watching? What makes the cinematography special?"
                className="flex-1 rounded-lg border border-[#3a2b20] bg-[#11100e] px-4 py-2.5 text-sm text-[#f3ead7] outline-none focus:border-[#c5a15b]"
              />
              <button
                type="submit"
                disabled={loading}
                className="border border-[#c5a15b] bg-[#b9934f] px-5 py-2.5 text-xs font-bold uppercase tracking-[0.18em] text-[#100d09] transition hover:bg-[#d0ae68] disabled:opacity-50"
              >
                {loading ? "Thinking..." : "Ask Gemini"}
              </button>
            </div>

            {insights.answer && (
              <div className="mt-4 rounded-lg border border-[#80633a]/40 bg-[#15110e] p-4 text-sm leading-6 text-[#f3ead7]">
                {insights.answer}
              </div>
            )}
          </form>

          {/* Next Watch */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#887963]">
            <span>
              Next Double Feature:{" "}
              {insights.nextWatch
                .map((n) => `${n.title} (${n.reason})`)
                .join(" · ")}
            </span>
            <span>{insights.spoilerSafeNote}</span>
          </div>
        </div>
      )}
    </section>
  );
}
