"use client";

import { useEffect, useState } from "react";

type PersonaData = {
  archetypeTitle: string;
  archetypeBadge: string;
  tagline: string;
  tasteSummary: string;
  signatureTraits: Array<{ label: string; value: string }>;
  signatureGenres: string[];
  recommendedDirector: { name: string; reason: string };
  blindSpotPick: { title: string; year: number; reason: string };
};

type PersonaResponse = {
  mode: "gemini-live" | "curated-fallback";
  model: string;
  stats: { favorites: number; reviews: number; lists: number };
  persona: PersonaData;
  fallbackReason?: string;
};

const STORAGE_GEMINI_KEY = "filmorax_gemini_key";

export default function CinemaPersonaCard({
  displayName,
}: {
  displayName: string;
}) {
  const [data, setData] = useState<PersonaResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [geminiKey, setGeminiKey] = useState("");
  const [showKeyInput, setShowKeyInput] = useState(false);
  const [copied, setCopied] = useState(false);

  async function generatePersona(overrideKey?: string) {
    setLoading(true);
    setError("");
    try {
      const keyToUse = (overrideKey ?? geminiKey).trim();
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (keyToUse) {
        headers["x-gemini-key"] = keyToUse;
      }

      const res = await fetch("/api/ai/persona", {
        method: "POST",
        headers,
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Unable to generate Cinema Persona.");
      }
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load persona.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    const saved = window.localStorage.getItem(STORAGE_GEMINI_KEY) || "";
    const run = async () => {
      if (!active) return;
      if (saved) setGeminiKey(saved);
      setLoading(true);
      try {
        const headers: Record<string, string> = {
          "Content-Type": "application/json",
        };
        if (saved.trim()) headers["x-gemini-key"] = saved.trim();
        const res = await fetch("/api/ai/persona", {
          method: "POST",
          headers,
        });
        if (!res.ok || !active) return;
        const json = await res.json();
        if (active) setData(json);
      } finally {
        if (active) setLoading(false);
      }
    };
    void run();
    return () => {
      active = false;
    };
  }, []);

  async function handleCopyCard() {
    if (!data) return;
    const p = data.persona;
    const text = `🎬 ${displayName}'s FilmoraX AI Cinema Persona: "${p.archetypeTitle}"
${p.tagline}

✨ Traits: ${p.signatureTraits.map((t) => `${t.label}: ${t.value}`).join(" | ")}
🎭 Signature Genres: ${p.signatureGenres.join(", ")}
🎥 Director Match: ${p.recommendedDirector.name}
🍿 Next Blind-Spot Watch: ${p.blindSpotPick.title} (${p.blindSpotPick.year})`;

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard restrictions
    }
  }

  const persona = data?.persona;

  return (
    <section className="mt-12">
      <div className="relative overflow-hidden border border-[#80633a] bg-[#11100e] p-6 shadow-[0_0_50px_rgba(184,145,72,0.10)] sm:p-8">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_15%,rgba(197,161,91,0.14),transparent_48%)]" />

        {/* Header Row */}
        <div className="relative flex flex-wrap items-center justify-between gap-4 border-b border-[#3a2b20] pb-5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.35em] text-[#c5a15b]">
              ✦ AI Cinema Persona Card
            </p>
            <h2 className="mt-2 font-serif text-3xl font-semibold text-[#f5ead3] sm:text-4xl">
              {persona ? persona.archetypeTitle : "Crafting Your Cinema Identity..."}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {persona && (
              <span className="border border-[#c5a15b]/50 bg-[#0b0908] px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider text-[#e0bd70]">
                {data?.mode === "gemini-live"
                  ? `Live Gemini (${data.model})`
                  : persona.archetypeBadge}
              </span>
            )}

            <button
              type="button"
              onClick={() => setShowKeyInput((v) => !v)}
              className="border border-[#3a2b20] bg-[#0b0908] px-3.5 py-2 text-[11px] font-semibold uppercase tracking-wider text-[#cbbda7] transition hover:border-[#c5a15b]"
            >
              {geminiKey.trim() ? "Gemini Key ✓" : "Optional Gemini Key"}
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={() => void generatePersona()}
              className="border border-[#c5a15b] bg-[#b9934f] px-4 py-2 text-[11px] font-bold uppercase tracking-[0.18em] text-[#100d09] transition hover:bg-[#d0ae68] disabled:opacity-50"
            >
              {loading ? "Analyzing..." : "✦ Refresh Persona"}
            </button>
          </div>
        </div>

        {/* Optional Gemini Key Box */}
        {showKeyInput && (
          <div className="relative mt-4 flex flex-col gap-3 rounded-xl border border-[#3a2b20] bg-[#0b0908] p-4 sm:flex-row sm:items-center">
            <input
              type="password"
              value={geminiKey}
              onChange={(e) => {
                const next = e.target.value;
                setGeminiKey(next);
                if (next.trim()) {
                  window.localStorage.setItem(STORAGE_GEMINI_KEY, next.trim());
                } else {
                  window.localStorage.removeItem(STORAGE_GEMINI_KEY);
                }
              }}
              placeholder="Paste your AIzaSy... Gemini key for live AI persona synthesis"
              className="flex-1 rounded-lg border border-[#3a2b20] bg-[#11100e] px-3.5 py-2 text-sm text-[#f3ead7] outline-none focus:border-[#c5a15b]"
            />
            <button
              type="button"
              onClick={() => {
                setShowKeyInput(false);
                void generatePersona(geminiKey);
              }}
              className="border border-[#c5a15b] bg-[#b9934f] px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#100d09]"
            >
              Apply &amp; Analyze
            </button>
          </div>
        )}

        {error && (
          <p className="relative mt-4 text-sm text-red-400">{error}</p>
        )}

        {persona && (
          <div className="relative mt-6 space-y-6">
            <div>
              <p className="font-serif text-xl italic text-[#e0bd70]">
                “{persona.tagline}”
              </p>
              <p className="mt-3 max-w-4xl text-sm leading-7 text-[#cbbda7]">
                {persona.tasteSummary}
              </p>
            </div>

            {/* 3 Trait Cards */}
            <div className="grid gap-3 sm:grid-cols-3">
              {persona.signatureTraits.map((trait) => (
                <div
                  key={trait.label}
                  className="border border-[#3a2b20] bg-[#0b0908] p-4"
                >
                  <div className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[#887963]">
                    {trait.label}
                  </div>
                  <div className="mt-1.5 font-serif text-lg text-[#f5ead3]">
                    {trait.value}
                  </div>
                </div>
              ))}
            </div>

            {/* Director Match & Blind Spot Pick */}
            <div className="grid gap-4 md:grid-cols-2">
              <div className="border border-[#3a2b20] bg-[#0b0908] p-4">
                <div className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[#c5a15b]">
                  🎥 Auteur / Director Match
                </div>
                <div className="mt-1.5 font-serif text-xl text-[#f5ead3]">
                  {persona.recommendedDirector.name}
                </div>
                <p className="mt-1 text-xs leading-6 text-[#9f917d]">
                  {persona.recommendedDirector.reason}
                </p>
              </div>

              <div className="border border-[#3a2b20] bg-[#0b0908] p-4">
                <div className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[#c5a15b]">
                  🍿 Recommended Blind-Spot Watch
                </div>
                <div className="mt-1.5 font-serif text-xl text-[#f5ead3]">
                  {persona.blindSpotPick.title}{" "}
                  <span className="text-sm text-[#887963]">
                    ({persona.blindSpotPick.year})
                  </span>
                </div>
                <p className="mt-1 text-xs leading-6 text-[#9f917d]">
                  {persona.blindSpotPick.reason}
                </p>
              </div>
            </div>

            {/* Footer: Genres + Stats + Share */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#3a2b20] pt-4">
              <div className="flex flex-wrap items-center gap-2">
                {persona.signatureGenres.map((g) => (
                  <span
                    key={g}
                    className="rounded-full border border-[#80633a]/60 bg-[#15110e] px-3 py-1 text-xs text-[#e0bd70]"
                  >
                    {g}
                  </span>
                ))}
                {data?.stats && (
                  <span className="ml-2 font-mono text-xs text-[#756754]">
                    {data.stats.favorites} Favs · {data.stats.lists} Lists ·{" "}
                    {data.stats.reviews} Reviews
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={handleCopyCard}
                className="border border-[#80633a] bg-[#0b0908] px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#c5a15b] transition hover:border-[#c5a15b] hover:bg-[#b9934f] hover:text-[#100d09]"
              >
                {copied ? "✓ Copied Share Card" : "Copy Shareable Card"}
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
