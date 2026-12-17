import { test } from "node:test"
import assert from "node:assert/strict"
import { studyPages } from "../content/study/pages"

test("follow-up questions: 2 or 3 per page, real questions, short answers", () => {
  for (const p of studyPages) {
    if (!p.followUps) continue
    assert.ok(p.followUps.length >= 2 && p.followUps.length <= 3, `${p.slug}: ${p.followUps.length} follow-ups`)
    for (const f of p.followUps) {
      assert.ok(f.q.trim().endsWith("?"), `${p.slug}: "${f.q}" is not a question`)
      const words = f.a.trim().split(/\s+/).length
      assert.ok(words >= 20 && words <= 90, `${p.slug}: answer to "${f.q}" has ${words} words`)
      assert.ok(!p.flashcards.some((c) => c.q === f.q), `${p.slug}: "${f.q}" repeats a flashcard`)
    }
  }
})
