// Prints a dates map for content/study/dates.ts from git history.
// published = author date of the first commit that added the slug.
// modified  = newest author date among the lines of that slug's entry (git blame).
// Run by hand, then review the diff. Do not run it on every build: a date
// changes only after a real content change (blog-aeo-seo-standard, step 11).
import { execFileSync } from "node:child_process"
import { readdirSync, readFileSync } from "node:fs"

const dir = "content/study"
const git = (...a) => execFileSync("git", a, { encoding: "utf8", maxBuffer: 64 << 20 })
// Calendar day in New York time, the timezone of the commits.
const day = (d) => new Date(d).toLocaleDateString("en-CA", { timeZone: "America/New_York" })
const out = {}

for (const f of readdirSync(dir).filter((n) => n.endsWith(".ts") && n !== "dates.ts")) {
  const path = `${dir}/${f}`
  const lines = readFileSync(path, "utf8").split("\n")
  const starts = []
  lines.forEach((l, i) => { const m = l.match(/^\s*slug:\s*"([^"]+)"/); if (m) starts.push([m[1], i]) })
  if (!starts.length) continue
  const times = []
  for (const l of git("blame", "--line-porcelain", path).split("\n")) {
    const m = l.match(/^author-time (\d+)/); if (m) times.push(Number(m[1]))
  }
  starts.forEach(([slug, s], k) => {
    const e = k + 1 < starts.length ? starts[k + 1][1] : lines.length
    const mod = Math.max(...times.slice(Math.max(0, s - 2), e)) * 1000
    const first = git("log", "--reverse", "--format=%aI", `-S"${slug}"`, "--", dir).split("\n")[0]
    out[slug] = { published: day(first), modified: day(mod) < day(first) ? day(first) : day(mod) }
  })
}
console.log(JSON.stringify(out, null, 2))
