// Drops or repairs quiz questions a learner could never get right. The app
// matches correct_answer to an option by exact string, so the stored value
// must be one of the options. Letter and index answers are repaired the same
// way the iOS client does it (GeminiApiManger.swift, quizItem).

function answerText(raw: unknown, options: string[], rawOptions: string[]): string | null {
  const pick = (i: number): string | null => {
    const value = rawOptions[i]?.trim();
    return value ? options.find((o) => o.toLowerCase() === value.toLowerCase()) ?? null : null;
  };
  if (typeof raw === "number") return Number.isInteger(raw) ? pick(raw) : null;
  if (typeof raw !== "string") return null;
  const wanted = raw.trim();
  const match = options.find((o) => o.toLowerCase() === wanted.toLowerCase());
  if (match) return match;
  const letter = /^([A-Fa-f])[).]?$/.exec(wanted)?.[1];
  return letter ? pick(letter.toUpperCase().charCodeAt(0) - 65) : null;
}

export function sanitizeQuizzes(quizzes: unknown): any[] {
  if (!Array.isArray(quizzes)) return [];
  const seen = new Set<string>();
  const out: any[] = [];
  for (const item of quizzes) {
    const question = typeof item?.question === "string" ? item.question.trim() : "";
    if (!question || !Array.isArray(item.options) || seen.has(question.toLowerCase())) continue;
    const rawOptions: string[] = item.options.map((o: unknown) =>
      typeof o === "string" || typeof o === "number" ? String(o) : ""
    );
    const options: string[] = [];
    for (const o of rawOptions.map((o) => o.trim())) {
      if (o && !options.some((x) => x.toLowerCase() === o.toLowerCase())) options.push(o);
    }
    if (options.length < 2) continue;
    const correct = answerText(item.correct_answer ?? item.answer, options, rawOptions);
    if (!correct) continue;
    seen.add(question.toLowerCase());
    out.push({ ...item, question, options, correct_answer: correct });
  }
  return out;
}

/** Same data with its quizzes cleaned; anything without quizzes unchanged. */
export function withCleanQuizzes<T>(data: T): T {
  const d = data as any;
  return d && Array.isArray(d.quizzes) ? { ...d, quizzes: sanitizeQuizzes(d.quizzes) } : data;
}
