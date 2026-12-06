import Navbar from "@/components/Navbar";
import AiConciergeStudio from "@/components/AiConciergeStudio";

export const metadata = {
  title: "FilmoraX AI Concierge — Mood Curation & Director's Cut Trivia",
  description:
    "Describe any mood or watch scenario to receive Gemini-powered film curation hydrated with TMDB ratings, plus custom AI cinema trivia.",
};

export default function ConciergePage() {
  return (
    <main className="min-h-screen bg-[#0b0908] text-[#f3ead7]">
      <Navbar />

      <section className="relative overflow-hidden border-b border-[#3a2b20]">
        <div className="absolute inset-0">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_20%,rgba(184,145,72,0.14),transparent_50%)]" />
          <div className="absolute inset-0 bg-gradient-to-b from-[#0b0908] via-[#0b0908]/95 to-[#0b0908]" />
        </div>

        <div className="relative mx-auto max-w-7xl px-6 py-16">
          <div className="flex items-center gap-4">
            <div className="h-px w-10 bg-[#c5a15b]" />
            <p className="text-xs font-semibold uppercase tracking-[0.45em] text-[#c5a15b]">
              Powered by Google Gemini × TMDB
            </p>
            <div className="h-px w-10 bg-[#c5a15b]" />
          </div>

          <h1 className="mt-6 font-serif text-4xl font-semibold text-[#f5ead3] sm:text-6xl">
            AI Cinema Concierge
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-7 text-[#9f917d] sm:text-lg">
            Tell FilmoraX your exact mood, crowd, or chaotic cravings—and get
            curated screening picks paired with live TMDB posters and custom
            Director&apos;s Cut trivia.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 py-12">
        <AiConciergeStudio />
      </section>
    </main>
  );
}
