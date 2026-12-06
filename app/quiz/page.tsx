import Navbar from "@/components/Navbar";
import MovieQuiz from "@/components/MovieQuiz";

export const metadata = {
  title: "FilmoraX — Gemini Movie Quiz",
  description:
    "Test your cinema instincts with spoiler-free, Gemini-generated Guess the Movie and Cinema Lore rounds.",
};

export default function QuizPage() {
  return (
    <>
      <Navbar />

      <main className="min-h-screen bg-[#0b0908] px-6 py-16 text-[#f3ead7]">
        <div className="mx-auto max-w-3xl">
          <div className="mb-10 text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.35em] text-[#c5a15b]">
              ✦ Powered by Google Gemini
            </p>

            <h1 className="mt-3 font-serif text-4xl font-semibold text-[#f5ead3] sm:text-5xl">
              Gemini Movie Quiz
            </h1>

            <p className="mx-auto mt-4 max-w-xl leading-7 text-[#9f917d]">
              Enter your Gemini API key, pick a film theme, and test your cinema
              instincts with spoiler-free AI clues.
            </p>
          </div>

          <MovieQuiz />
        </div>
      </main>
    </>
  );
}
