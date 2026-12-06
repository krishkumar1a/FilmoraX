"use client";

import { FormEvent, useEffect, useState } from "react";

type QuizQuestion = {
  question: string;
  hint: string;
  options: [string, string, string, string];
  correctIndex: number;
  funFact: string;
};

type QuizReviewEntry = {
  question: string;
  selectedOption: string;
  correctOption: string;
  isCorrect: boolean;
  funFact: string;
};

const STORAGE_GEMINI_KEY = "filmorax_gemini_key";

const THEME_PRESETS = [
  "Popular Hollywood & World Cinema",
  "Mind-Bending Sci-Fi & Thrillers",
  "Bollywood & Indian Cinema Classics",
  "Oscar Winners & Modern Masterpieces",
  "90s & 2000s Nostalgia",
];

export default function MovieQuiz() {
  const [apiKey, setApiKey] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [modeType, setModeType] = useState<"guess-movie" | "trivia">("guess-movie");
  const [theme, setTheme] = useState(THEME_PRESETS[0]);
  const [difficulty, setDifficulty] = useState<"casual" | "cinephile" | "director">("cinephile");

  const [started, setStarted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [deckTitle, setDeckTitle] = useState("");
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [seenQuestions, setSeenQuestions] = useState<string[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [score, setScore] = useState(0);
  const [review, setReview] = useState<QuizReviewEntry[]>([]);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (!active) return;
      const saved = window.localStorage.getItem(STORAGE_GEMINI_KEY) || "";
      if (saved) setApiKey(saved);
    });
    return () => {
      active = false;
    };
  }, []);

  async function handleStartQuiz(e: FormEvent) {
    e.preventDefault();
    const trimmedKey = apiKey.trim();

    if (!trimmedKey) {
      setError("Please enter your Google Gemini API key before starting the quiz.");
      return;
    }

    setError("");
    setLoading(true);
    window.localStorage.setItem(STORAGE_GEMINI_KEY, trimmedKey);

    try {
      const response = await fetch("/api/ai/trivia", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-gemini-key": trimmedKey,
        },
        body: JSON.stringify({
          theme: theme.trim() || THEME_PRESETS[0],
          difficulty,
          modeType,
          requireUserKey: true,
          avoidQuestions: seenQuestions,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Unable to generate Gemini quiz.");
      }

      if (!Array.isArray(data.questions) || data.questions.length === 0) {
        throw new Error("Gemini returned no quiz questions. Please try again.");
      }

      setDeckTitle(data.deckTitle || theme);
      setQuestions(data.questions);
      setSeenQuestions((prev) => [
        ...prev.slice(-15),
        ...data.questions.map((q: QuizQuestion) => q.question),
      ]);
      setCurrentIndex(0);
      setSelectedIndex(null);
      setShowHint(false);
      setScore(0);
      setReview([]);
      setFinished(false);
      setStarted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to start Gemini quiz.");
    } finally {
      setLoading(false);
    }
  }

  function handleSelectOption(optionIdx: number) {
    if (selectedIndex !== null || !questions[currentIndex]) return;

    const currentQ = questions[currentIndex];
    const isCorrect = optionIdx === currentQ.correctIndex;

    setSelectedIndex(optionIdx);
    if (isCorrect) {
      setScore((prev) => prev + 1);
    }

    setReview((prev) => [
      ...prev,
      {
        question: currentQ.question,
        selectedOption: currentQ.options[optionIdx],
        correctOption: currentQ.options[currentQ.correctIndex],
        isCorrect,
        funFact: currentQ.funFact,
      },
    ]);
  }

  function handleNext() {
    if (selectedIndex === null) return;
    if (currentIndex + 1 >= questions.length) {
      setFinished(true);
      return;
    }
    setCurrentIndex((prev) => prev + 1);
    setSelectedIndex(null);
    setShowHint(false);
  }

  function handleResetToSetup() {
    setStarted(false);
    setFinished(false);
    setQuestions([]);
    setCurrentIndex(0);
    setSelectedIndex(null);
    setShowHint(false);
    setScore(0);
    setReview([]);
    setError("");
  }

  // 1. PRE-QUIZ API KEY GATE & SETUP
  if (!started) {
    return (
      <form
        onSubmit={handleStartQuiz}
        className="rounded-2xl border border-[#80633a]/70 bg-[#11100e] p-6 shadow-[0_0_50px_rgba(184,145,72,0.08)] sm:p-8"
      >
        <div className="border-b border-[#3a2b20] pb-5">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[#c5a15b]">
            Step 1 · Connect Your Gemini Key
          </p>
          <h2 className="mt-2 font-serif text-2xl font-semibold text-[#f5ead3]">
            Enter Your Gemini API Key to Unlock the Quiz
          </h2>
          <p className="mt-2 text-sm text-[#9f917d]">
            Every round is generated live by Google Gemini with spoiler-free clues so answers are never leaked in the prompt. Your key stays in your browser only.
          </p>
        </div>

        {/* Required API Key Input */}
        <div className="mt-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="quiz-gemini-key"
              className="text-xs font-semibold uppercase tracking-[0.2em] text-[#c5a15b]"
            >
              Google Gemini API Key <span className="text-red-400">*Required</span>
            </label>
            <a
              href="https://aistudio.google.com/apikey"
              target="_blank"
              rel="noreferrer"
              className="text-xs font-semibold text-[#e0bd70] underline hover:text-[#f5ead3]"
            >
              Get a free Gemini key →
            </a>
          </div>

          <div className="mt-2 flex gap-2">
            <input
              id="quiz-gemini-key"
              type={showKey ? "text" : "password"}
              required
              value={apiKey}
              onChange={(e) => {
                setApiKey(e.target.value);
                if (error) setError("");
              }}
              placeholder="Paste your AIzaSy... Gemini API key"
              className="min-w-0 flex-1 rounded-xl border border-[#3a2b20] bg-[#0b0908] px-4 py-3 text-sm text-[#f3ead7] outline-none placeholder:text-[#625544] focus:border-[#c5a15b]"
            />
            <button
              type="button"
              onClick={() => setShowKey((v) => !v)}
              className="border border-[#3a2b20] bg-[#0b0908] px-4 text-xs uppercase tracking-wider text-[#cbbda7] hover:border-[#80633a]"
            >
              {showKey ? "Hide" : "Show"}
            </button>
          </div>
        </div>

        {/* Quiz Mode */}
        <div className="mt-6">
          <span className="block text-xs font-semibold uppercase tracking-[0.2em] text-[#c5a15b]">
            Quiz Style
          </span>
          <div className="mt-2 grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setModeType("guess-movie")}
              className={`rounded-xl border p-4 text-left transition ${
                modeType === "guess-movie"
                  ? "border-[#c5a15b] bg-[#b9934f]/15 text-[#f5ead3]"
                  : "border-[#3a2b20] bg-[#0b0908] text-[#9f917d] hover:border-[#80633a]"
              }`}
            >
              <div className="font-serif text-lg font-semibold text-[#e0bd70]">
                🎬 Guess the Movie
              </div>
              <div className="mt-1 text-xs leading-5">
                Read a spoiler-free plot &amp; vibe clue and choose which film matches it.
              </div>
            </button>

            <button
              type="button"
              onClick={() => setModeType("trivia")}
              className={`rounded-xl border p-4 text-left transition ${
                modeType === "trivia"
                  ? "border-[#c5a15b] bg-[#b9934f]/15 text-[#f5ead3]"
                  : "border-[#3a2b20] bg-[#0b0908] text-[#9f917d] hover:border-[#80633a]"
              }`}
            >
              <div className="font-serif text-lg font-semibold text-[#e0bd70]">
                ✦ Cinema Lore Trivia
              </div>
              <div className="mt-1 text-xs leading-5">
                Test your knowledge of directors, scores, cinematography, and twists.
              </div>
            </button>
          </div>
        </div>

        {/* Theme & Difficulty */}
        <div className="mt-6 grid gap-4 sm:grid-cols-[1fr_190px]">
          <div>
            <label
              htmlFor="quiz-theme"
              className="block text-xs font-semibold uppercase tracking-[0.2em] text-[#c5a15b]"
            >
              Movie Theme / Genre / Director
            </label>
            <input
              id="quiz-theme"
              type="text"
              value={theme}
              onChange={(e) => setTheme(e.target.value)}
              placeholder="e.g. Christopher Nolan, 90s Thrillers, Studio Ghibli..."
              className="mt-2 w-full rounded-xl border border-[#3a2b20] bg-[#0b0908] px-4 py-2.5 text-sm text-[#f3ead7] outline-none focus:border-[#c5a15b]"
            />
          </div>

          <div>
            <label
              htmlFor="quiz-difficulty"
              className="block text-xs font-semibold uppercase tracking-[0.2em] text-[#c5a15b]"
            >
              Difficulty
            </label>
            <select
              id="quiz-difficulty"
              value={difficulty}
              onChange={(e) =>
                setDifficulty(e.target.value as "casual" | "cinephile" | "director")
              }
              className="mt-2 w-full rounded-xl border border-[#3a2b20] bg-[#0b0908] px-3.5 py-2.5 text-sm text-[#f3ead7] outline-none focus:border-[#c5a15b]"
            >
              <option value="casual">Casual</option>
              <option value="cinephile">Cinephile</option>
              <option value="director">Director&apos;s Cut</option>
            </select>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          {THEME_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setTheme(preset)}
              className="rounded-full border border-[#3a2b20] bg-[#0b0908] px-3 py-1 text-xs text-[#cbbda7] transition hover:border-[#c5a15b] hover:text-[#e0bd70]"
            >
              {preset}
            </button>
          ))}
        </div>

        {error && (
          <div className="mt-5 rounded-xl border border-red-500/50 bg-red-950/40 px-4 py-3 text-sm text-red-200">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading || !apiKey.trim()}
          className="mt-7 w-full border border-[#c5a15b] bg-[#b9934f] px-6 py-3.5 text-xs font-bold uppercase tracking-[0.22em] text-[#100d09] transition hover:bg-[#d0ae68] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading
            ? "Generating 5 Gemini Questions..."
            : !apiKey.trim()
            ? "Enter Gemini API Key to Start"
            : "Start 5-Question Gemini Quiz →"}
        </button>
      </form>
    );
  }

  // 2. FINAL SCORE & REVIEW SCREEN
  if (finished) {
    return (
      <div className="space-y-8">
        <div className="rounded-2xl border border-[#c5a15b]/60 bg-[#14100d] p-8 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.35em] text-[#c5a15b]">
            Screening Complete · {deckTitle}
          </p>
          <h2 className="mt-3 font-serif text-5xl font-semibold text-[#f5ead3]">
            {score} / {questions.length}
          </h2>
          <p className="mt-3 text-sm text-[#cbbda7]">
            {score === questions.length
              ? "Grand Archivist — flawless score!"
              : score >= 3
              ? "True Cinephile — sharp movie instincts!"
              : "Warm-up complete — try another Gemini round!"}
          </p>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={handleResetToSetup}
              className="border border-[#c5a15b] bg-[#b9934f] px-6 py-2.5 text-xs font-bold uppercase tracking-[0.2em] text-[#100d09] transition hover:bg-[#d0ae68]"
            >
              Play New Gemini Quiz
            </button>
          </div>
        </div>

        <div className="space-y-4">
          <h3 className="font-serif text-2xl font-semibold text-[#f5ead3]">
            Answer Review
          </h3>
          {review.map((item, idx) => (
            <div
              key={idx}
              className={`rounded-2xl border p-5 ${
                item.isCorrect
                  ? "border-emerald-500/40 bg-emerald-950/15"
                  : "border-red-500/40 bg-red-950/15"
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs font-semibold uppercase tracking-wider">
                <span className="text-[#c5a15b]">Question {idx + 1}</span>
                <span className={item.isCorrect ? "text-emerald-300" : "text-red-300"}>
                  {item.isCorrect ? "✓ Correct" : "✗ Incorrect"}
                </span>
              </div>
              <p className="mt-2 font-serif text-lg text-[#f5ead3]">{item.question}</p>
              <p className="mt-2 text-sm text-[#cbbda7]">
                Your answer: <strong className="text-[#f5ead3]">{item.selectedOption}</strong>
                {!item.isCorrect && (
                  <>
                    {" "}
                    · Correct answer:{" "}
                    <strong className="text-emerald-300">{item.correctOption}</strong>
                  </>
                )}
              </p>
              <p className="mt-2 text-xs text-[#9f917d]">🎬 {item.funFact}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 3. ACTIVE QUESTION SCREEN
  const currentQ = questions[currentIndex];
  if (!currentQ) return null;

  return (
    <div className="rounded-2xl border border-[#3a2b20] bg-[#11100e] p-6 sm:p-8">
      {/* Top Progress */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#3a2b20] pb-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-[0.25em] text-[#c5a15b]">
            {deckTitle}
          </span>
          <div className="mt-1 text-xs text-[#887963]">
            Question {currentIndex + 1} of {questions.length} ·{" "}
            {modeType === "guess-movie" ? "Guess the Movie" : "Cinema Trivia"}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="border border-[#80633a]/50 bg-[#0b0908] px-3 py-1 font-mono text-xs text-[#e0bd70]">
            Score: {score}
          </span>
          <button
            type="button"
            onClick={handleResetToSetup}
            className="text-xs uppercase tracking-wider text-[#887963] hover:text-[#c5a15b]"
          >
            Change Key / Topic
          </button>
        </div>
      </div>

      {/* Prompt */}
      <div className="mt-6">
        <p className="font-serif text-2xl leading-relaxed text-[#f5ead3]">
          {currentQ.question}
        </p>
        {modeType === "guess-movie" && (
          <p className="mt-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#c5a15b]">
            Which movie matches this description?
          </p>
        )}
      </div>

      {/* Hint */}
      <div className="mt-4">
        <button
          type="button"
          onClick={() => setShowHint((v) => !v)}
          className="text-xs font-semibold uppercase tracking-wider text-[#c5a15b] hover:underline"
        >
          {showHint ? `Director's Hint: ${currentQ.hint}` : "✦ Reveal Director's Hint"}
        </button>
      </div>

      {/* 4 Options */}
      <div className="mt-6 grid gap-3">
        {currentQ.options.map((option, idx) => {
          const answered = selectedIndex !== null;
          const isCorrect = idx === currentQ.correctIndex;
          const isChosen = idx === selectedIndex;

          let optionClass =
            "border-[#3a2b20] bg-[#0b0908] text-[#f3ead7] hover:border-[#c5a15b]";
          if (answered) {
            if (isCorrect) {
              optionClass =
                "border-emerald-500/80 bg-emerald-950/35 text-emerald-200";
            } else if (isChosen) {
              optionClass = "border-red-500/80 bg-red-950/35 text-red-200";
            } else {
              optionClass = "border-[#3a2b20] bg-[#0b0908]/50 text-[#625544]";
            }
          }

          return (
            <button
              key={idx}
              type="button"
              disabled={answered}
              onClick={() => handleSelectOption(idx)}
              className={`flex items-center justify-between rounded-xl border px-5 py-4 text-left text-sm transition ${optionClass}`}
            >
              <span>
                <span className="mr-3 font-mono text-xs text-[#c5a15b]">
                  {String.fromCharCode(65 + idx)}.
                </span>
                {option}
              </span>
              {answered && isCorrect && (
                <span className="text-xs font-semibold text-emerald-300">✓ Correct</span>
              )}
              {answered && isChosen && !isCorrect && (
                <span className="text-xs font-semibold text-red-300">Your Choice</span>
              )}
            </button>
          );
        })}
      </div>

      {/* Feedback & Next */}
      {selectedIndex !== null && (
        <div className="mt-6 rounded-xl border border-[#80633a]/60 bg-[#15110e] p-5">
          <div className="text-sm font-semibold">
            {selectedIndex === currentQ.correctIndex ? (
              <span className="text-emerald-300">✓ Correct! Spot on.</span>
            ) : (
              <span className="text-red-300">
                ✗ Incorrect. The correct answer is{" "}
                <strong className="text-emerald-300">
                  {currentQ.options[currentQ.correctIndex]}
                </strong>
                .
              </span>
            )}
          </div>
          <p className="mt-2 text-sm text-[#e0bd70]">
            🎬 <strong>Fun Fact:</strong> {currentQ.funFact}
          </p>

          <div className="mt-4 flex justify-end">
            <button
              type="button"
              onClick={handleNext}
              className="border border-[#c5a15b] bg-[#b9934f] px-6 py-2.5 text-xs font-bold uppercase tracking-[0.2em] text-[#100d09] transition hover:bg-[#d0ae68]"
            >
              {currentIndex + 1 >= questions.length
                ? "Finish & View Results →"
                : "Next Question →"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
