# QuizliAI blog profile

Project facts for the `blog-aeo-seo-standard` skill. The rules live in the skill. This file holds only QuizliAI facts.
Created 2026-12-17. Items marked **OPEN** need an answer from AR.

## 1. Site and product

- Site: https://www.quizliai.com (the apex domain redirects to www).
- Content routes: `/study/<slug>` (59 live study pages, data in `content/study/*.ts`) and `/note/<slug>` (public notes from Firestore).
- Product: QuizliAI turns a YouTube link, a PDF or a photo of a textbook page into notes, flashcards and a quiz. iPhone app plus web app at `/note`.
- Byline: "QuizliAI" (Organization) on every page and in the schema. **OPEN:** a named person as author needs AR's approval. Never invent an author.
- About page: **OPEN.** The site has no About page. The schema author links to the home page until one exists.

## 2. Audience and their words

- Readers: high school and early college students who study for a test. Buyers: the students and their parents (Family plan).
- Their words (from the page titles, to confirm with step 3 research): "X vs Y", "causes of X", "how does X work", "what is X", "flashcards", "quiz", "study guide".
- Verbatim follow-up questions from Reddit and Google Autocomplete, per topic: `docs/growth/aeo-seo-research.md`. Common forms: "in simple terms", "how to tell", "how to remember", "X vs Y vs Z", "examples", and for history "DBQ", "APUSH", "timeline".

## 3. Voice rules

- Plain, literal sentences. ASD-STE100 style: short sentences, active voice.
- No em dashes. No "best" or "better" without a checkable fact.
- Every fact on a study page traces to a curriculum source, an exam blueprint or the named video. No invented dates, formulas or numbers.

## 4. Can say / cannot say

- Can say: what the page covers, what the app does in the current build, prices exactly as on `/note/pricing`.
- Cannot say: pricing, countdowns or payment calls inside child-facing views (COPPA and Texas age rules, see `CONTENT_PLAYBOOK.md` section 2).
- Cannot say: that a YouTube channel made or approved a page. Video pages carry the "The channel did not make or approve it" line.
- Cannot say: claims about Quizlet, Knowt, Brainscape or other competitors unless checked against their current page on the day of writing.
- Landing copy names live features only (AGENTS.md rule 16). Sketched is not a web feature (rule 13).

## 5. Question sources

- Google Search Console for quizliai.com (queries, last 90 days). **OPEN:** confirm the property is verified and the sitemap is submitted (`docs/seo-checklist.md`).
- Bing Webmaster Tools. **OPEN:** confirm it is set up.
- Reddit: r/APStudents, r/HomeworkHelp, r/GetStudying, r/highschool.
- Google Autocomplete and People Also Ask for each topic.
- App Store reviews and support email for QuizliAI.

## 6. Question list and keyword map

One primary keyword per page. Before a new page, search this table. If a page already targets the keyword, update that page.
Status: all 59 rows below are `published` (status "live" in `content/study`). URL = `/study/<slug>`. Secondary keyword for every row: `<primary> flashcards` / `<primary> quiz`.

| Primary keyword (page title) | Subject | Slug |
|---|---|---|
| mitosis vs meiosis | Biology | mitosis-vs-meiosis |
| causes of world war 1 | History | causes-of-world-war-1 |
| comma splice | English | comma-splice |

The full list is generated from code. Run this to see every slug and title:
`grep -hoE 'slug: "[^"]+"|title: "[^"]+"' content/study/*.ts | paste - -`
Do not copy all 59 rows here by hand: the code is the source of truth, and a copy goes stale.

## 7. Tracked questions (for the weekly AI citation check)

**Confirmed 2026-12-17.** Each topic has Google Autocomplete demand, and Google shows an AI Overview for each question (`docs/growth/aeo-seo-research.md`). From now on, never change the wording, so runs stay comparable.

Baseline (2026-12-17, one run per engine): QuizliAI cited in 0 of 30 Google AI Overviews and 0 of 30 Perplexity answers. ChatGPT and Google AI Mode not measured.

1. What is the difference between mitosis and meiosis?
2. What were the main causes of World War 1?
3. What is a comma splice and how do you fix it?
4. When do you use a semicolon vs a colon?
5. What is the difference between its and it's?
6. How do you write a thesis statement?
7. What are ethos, pathos and logos?
8. What is the difference between a metaphor and a simile?
9. What is the difference between active and passive voice?
10. What were the causes of the French Revolution?
11. What happened in the Cuban Missile Crisis?
12. What were the causes of the American Revolution?
13. What did the Treaty of Versailles do?
14. What caused the Great Depression?
15. What is the difference between photosynthesis and cellular respiration?
16. How does DNA replication work?
17. What is natural selection?
18. What is the difference between ionic and covalent bonds?
19. What are the periodic table trends?
20. What are Newton's three laws of motion?
21. How does plate tectonics work?
22. How did the Cold War start?
23. What caused the American Civil War?
24. How does the immune system work?
25. How do transcription and translation make proteins?
26. What is the difference between prokaryotic and eukaryotic cells?
27. What is entropy in the second law of thermodynamics?
28. How do fossils form?
29. What is the power rule for derivatives?
30. How do you solve related rates problems in calculus?

## 8. Closing action

Every study page ends with "Download for iPhone" (App Store, campaign-tagged by slug) and "Continue on web" (`/note`). The quiz result also links to the App Store.

## 9. Original fact sources

**None yet.** Checklist item 3 needs one fact per page that appears nowhere else. QuizliAI has no published data of its own. Options to decide (**OPEN**): anonymous aggregate quiz results per topic ("62% of learners missed question 2"), or a count of study sets made per subject. Each needs AR's approval and a privacy check (child data) before use.

## 10. Stack notes

- Title and meta description: `generateMetadata` in `app/study/[slug]/page.tsx`.
- JSON-LD: same file, one `@graph` with BreadcrumbList, Article and FAQPage. Rendered by `components/study/JsonLd.tsx` in the server HTML.
- Dates: `content/study/dates.ts` (published, modified per slug). Shown under the H1 and used in the Article schema and the sitemap.
  - `scripts/study-dates.mjs` prints the dates from git history. Run it by hand and review the diff. Change `modified` only after a substantial content change.
- Sitemap: `app/sitemap.ts` (study entries carry `lastModified`). Robots: `app/robots.ts` (allows all crawlers, including AI search bots).
- Note pages: `app/note/[slug]` (not covered by this profile yet).

## 11. Review log

- 2026-12-17: Step 3 research done. Tracked questions confirmed. Baseline: 0 of 30 cited (AI Overview and Perplexity).
- 2026-12-17: Profile created. Added Article schema, byline and visible dates to study pages, and lastmod to the sitemap.
