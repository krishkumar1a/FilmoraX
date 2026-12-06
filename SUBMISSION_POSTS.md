# FilmoraX — PromptWars × Hoollow 1.0 Submission Guide

## 1. Push Upgrades to GitHub

Inside `C:\Users\Acer\.gemini\antigravity\scratch\FilmoraX`:

```powershell
git add .
git commit -m "feat: add Google Gemini AI Cinema Concierge, Film Analyst, and Director's Cut Trivia"
git push origin main
```

Once pushed, Vercel (`https://filmorax-six.vercel.app`) will automatically redeploy!
*(Tip: In your Vercel Project Settings → Environment Variables, optionally add `GEMINI_API_KEY` from https://aistudio.google.com/apikey so every visitor gets Live Gemini 2.5 Flash out of the box—though the app also includes an instant Curated Vault fallback + browser key input so it never errors!)*

---

## 2. Ready-to-Post LinkedIn Submission Copy

🎬 Excited to share **FilmoraX** — my **PromptWars × Hoollow 1.0** (Google for Developers × Hack2skill) submission, newly upgraded with **Google Gemini AI**!

Finding the right movie rarely starts with a clean title search—it starts with a **mood**, a crowd, or a late-night craving. And deciding whether a film fits shouldn't mean getting spoiled by random review threads.

So I upgraded **FilmoraX** (a full-stack Next.js, TypeScript, PostgreSQL, Prisma, Auth.js & TMDB cinema platform) into an intelligent, spoiler-safe AI cinema companion:

✨ **What's New with Google Gemini:**
1️⃣ **AI Cinema Concierge (`/concierge`):** Describe any messy mood, runtime limit, or reference films (e.g., *"Rainy night sci-fi mystery like Arrival meets Knives Out, zero gore"*) and Gemini curates tailored picks—automatically hydrated with live **TMDB posters, ratings, and film links**.
2️⃣ **Spoiler-Safe Film Analyst (`/movies/[id]`):** Generates each movie's Vibe DNA (pacing, tone, visual style, complexity), synthesizes **FilmoraX PostgreSQL community reviews**, and answers viewer questions behind a **Spoiler-Free Shield**.
3️⃣ **Director's Cut AI Trivia:** Generates custom 5-question trivia rounds on any director, genre, or era complete with hints and behind-the-scenes facts.
4️⃣ **Resilient Full-Stack Design:** Combines Google OAuth, Top-5 Favorites, Private Lists, Server-Scored Quizzes, and a zero-key fallback engine so every feature stays fast and crash-proof.

🔗 **Live Deployment:** https://filmorax-six.vercel.app/
💻 **GitHub Repository:** https://github.com/krishkumar1a/FilmoraX

Built with Next.js 16, React 19, TypeScript, Tailwind CSS, PostgreSQL, Prisma, Auth.js, TMDB API & Google Gemini. Would love your feedback!

#PromptWars #Hack2skill #GoogleForDevelopers #BuildWithAI #GeminiAI #NextJS #TypeScript #FullStack #CinemaTech
