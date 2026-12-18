// One entry per 30-second video. Source of truth for /study/<slug>.
// status "draft": noindex, not in the sitemap. Set "live" only after the fact table is checked and AR approves.
export type StudyPage = {
  slug: string
  alias?: string // short spoken address (own videos only); the map lives in aliases.js
  video?: { id: string; title: string; channel: string } // companion YouTube video (SEO pages)
  status: "draft" | "live"
  title: string
  subject: string // eyebrow, e.g. "Biology"
  context: string // one short paragraph
  flashcards: { q: string; a: string }[] // exactly 3
  quiz: { q: string; options: string[]; answer: number; why: string }[] // exactly 3
  // 2 or 3 questions students ask next (from Reddit and Google Autocomplete, docs/growth/aeo-seo-research.md).
  // Each answer starts with the direct answer in its first sentence.
  followUps?: { q: string; a: string }[]
}

import { historyPages } from "./history"
import { englishPages } from "./english"
import { sciencePages } from "./science"
import { videoAPages } from "./video-a"
import { videoBPages } from "./video-b"
import { videoCPages } from "./video-c"
import { videoDPages } from "./video-d"
import { videoEPages } from "./video-e"
import { videoFPages } from "./video-f"

const pilotPages: StudyPage[] = [
  {
    slug: "mitosis-vs-meiosis",
    alias: "mitosis",
    status: "live",
    title: "Mitosis vs meiosis",
    subject: "Biology",
    context:
      "Cells divide in two ways. Mitosis makes two genetically identical cells. Your body uses it to grow and to repair itself. Meiosis makes four genetically different cells, and each one has half the usual number of chromosomes. Your body uses it to make sperm and egg cells. A human body cell has 46 chromosomes. A cell made by meiosis has 23.",
    flashcards: [
      { q: "How many cells does mitosis make?", a: "Two. They are genetically identical to the parent cell." },
      { q: "How many cells does meiosis make, and how many chromosomes does each human cell have?", a: "Four cells. Each has 23 chromosomes." },
      { q: "What makes the cells from meiosis different from each other?", a: "Crossing over, when matching chromosomes swap pieces, and the random shuffling of chromosomes." },
    ],
    followUps: [
      {
        q: "What is the difference between meiosis I and meiosis II?",
        a: "Meiosis I separates the matching chromosome pairs, and meiosis II separates the two copies inside each chromosome. After meiosis I, each of the two new cells has 23 chromosomes, but each chromosome is still a doubled copy. Meiosis II then splits those copies, the same way mitosis does, and makes four cells with 23 single chromosomes each. Crossing over happens only in meiosis I.",
      },
      {
        q: "How do you tell mitosis and meiosis apart in a diagram?",
        a: "Look at how the chromosomes line up in the middle of the cell. In meiosis I, matching chromosomes line up side by side in pairs. In mitosis, each chromosome lines up on its own in a single row. Meiosis II also lines up in a single row, but its cells have half as many chromosomes. At the end, mitosis gives two cells and meiosis gives four.",
      },
      {
        q: "How is binary fission different from mitosis?",
        a: "Binary fission is how bacteria divide, and mitosis is how cells with a nucleus divide. A bacterium has no nucleus. It copies its one loop of DNA, grows longer, and pinches into two cells. Mitosis divides the nucleus first, with a spindle that pulls the copied chromosomes apart. Both make two identical cells.",
      },
    ],
    quiz: [
      { q: "Which process makes two genetically identical cells?", options: ["Mitosis", "Meiosis", "Both", "Neither"], answer: 0, why: "Mitosis copies a cell into two genetically identical cells." },
      { q: "How many chromosomes does a human cell made by meiosis have?", options: ["46", "23", "92", "2"], answer: 1, why: "Meiosis halves the number from 46 to 23." },
      { q: "What makes meiosis cells different from each other?", options: ["Crossing over and shuffling of chromosomes", "Copying errors only", "Extra cell growth", "Mitosis"], answer: 0, why: "Crossing over and shuffling mix the genes in every new cell." },
    ],
  },
  {
    slug: "causes-of-world-war-1",
    alias: "ww1",
    status: "live",
    title: "Causes of World War 1",
    subject: "History",
    context:
      "World War 1 began in 1914. Historians often name long-term pressures such as militarism, rival alliances, imperial rivalry and nationalism. The spark came on June 28, 1914. Archduke Franz Ferdinand of Austria-Hungary was shot in Sarajevo. Within weeks, ultimatums, mobilizations and alliance ties drew the great powers into war. Historians still debate which cause mattered most.",
    flashcards: [
      { q: "Name four long-term pressures that historians often link to World War 1.", a: "Militarism, rival alliances, imperial rivalry and nationalism." },
      { q: "What event sparked the war?", a: "The assassination of Archduke Franz Ferdinand in Sarajevo on June 28, 1914." },
      { q: "Do these long-term pressures fully explain the war?", a: "No. Decisions in July 1914 also mattered. Historians still debate which cause mattered most." },
    ],
    followUps: [
      {
        q: "Which country is blamed for starting World War 1?",
        a: "No single country started World War 1, but Austria-Hungary and Germany are often given the most blame. Austria-Hungary declared war on Serbia on July 28, 1914, and Germany had promised it support. The Treaty of Versailles later made Germany accept responsibility in Article 231. Many historians now say several powers shared the blame.",
      },
      {
        q: "How did alliances turn a local conflict into a world war?",
        a: "Alliances linked the great powers, so a conflict between two countries pulled in the others. Austria-Hungary declared war on Serbia on July 28, 1914. Russia, which backed Serbia, began to mobilize. Germany, allied with Austria-Hungary, declared war on Russia on August 1 and on France on August 3. Britain declared war on Germany on August 4, after Germany invaded Belgium.",
      },
      {
        q: "Why did the United States enter World War 1?",
        a: "The United States declared war on Germany on April 6, 1917, mainly because of German submarine attacks and the Zimmermann Telegram. In early 1917, Germany resumed unrestricted submarine warfare, which put American ships and lives at risk. Then newspapers published the Zimmermann Telegram, in which Germany proposed an alliance with Mexico against the United States. President Wilson then asked Congress for war.",
      },
    ],
    quiz: [
      { q: "Which of these is often named as a long-term pressure before World War 1?", options: ["Rival alliances", "The Great Depression", "The Cold War", "The atomic bomb"], answer: 0, why: "Rival alliance blocs were one long-term pressure. The other three came after the war." },
      { q: "In which city was Archduke Franz Ferdinand shot in June 1914?", options: ["Berlin", "Sarajevo", "Paris", "Vienna"], answer: 1, why: "He was shot in Sarajevo on June 28, 1914." },
      { q: "Which statement is true?", options: ["Historians agree on one single cause", "The war had no long-term causes", "Only alliances mattered", "Historians still debate which cause mattered most"], answer: 3, why: "Historians weigh the causes in different ways." },
    ],
  },
  {
    slug: "comma-splice",
    alias: "commasplice",
    status: "live",
    title: "Comma splice",
    subject: "English",
    context:
      "A comma splice joins two full sentences with only a comma. Example: \"I studied all night, I still felt nervous.\" Each part can stand alone, so a comma is too weak. You can fix it in several ways. Use a period. Use a semicolon. Or add a comma and a word like and, but or so. Watch out for \"however\". A comma before it does not fix the error.",
    flashcards: [
      { q: "What is a comma splice?", a: "Two full sentences joined by only a comma." },
      { q: "Name three common ways to fix a comma splice.", a: "Use a period, use a semicolon, or add a comma and a word like and, but or so." },
      { q: "Does a comma before \"however\" fix a comma splice?", a: "No. Use a semicolon before \"however\" and a comma after it. A period also works." },
    ],
    followUps: [
      {
        q: "Is a comma splice the same as a run-on sentence?",
        a: "A comma splice is one kind of run-on sentence. A run-on joins two full sentences with no proper link between them. If there is no punctuation at all, it is a fused sentence. If there is only a comma, it is a comma splice. Both errors have the same fixes, such as a period or a semicolon.",
      },
      {
        q: "Are comma splices ever acceptable?",
        a: "Yes, but only in a few cases, and not in most school writing. Some writers use commas between very short, closely linked sentences in a series, such as \"I came, I saw, I conquered.\" Writers also use them in informal writing and in dialogue. Teachers and editors usually mark them as errors, so fix them in essays and formal writing.",
      },
      {
        q: "How can you check your own writing for a comma splice?",
        a: "Find each comma, then read the words on both sides of it. If each side has its own subject and verb and could stand alone as a sentence, you have a comma splice. Try replacing the comma with a period. If both parts still work as sentences, the comma is too weak. If a word like and, but or so follows the comma, the sentence is fine.",
      },
    ],
    quiz: [
      { q: "Which sentence has a comma splice?", options: ["I studied all night, I still felt nervous.", "I studied all night, and I still felt nervous.", "I studied all night; I still felt nervous.", "I studied all night. I still felt nervous."], answer: 0, why: "Two full sentences are joined by only a comma." },
      { q: "Which fix works for this sentence? The test was hard, it was long.", options: ["The test was hard; it was long.", "The test was hard, it was long too.", "The test was hard, however it was long.", "The test was hard it was long."], answer: 0, why: "A semicolon can join two closely related full sentences." },
      { q: "Which sentence is correct?", options: ["I finished the essay, however, I missed the deadline.", "I finished the essay; however, I missed the deadline.", "I finished the essay however I missed the deadline.", "I finished the essay, however I missed the deadline."], answer: 1, why: "Use a semicolon before \"however\" and a comma after it." },
    ],
  },
]

export const studyPages: StudyPage[] = [...pilotPages, ...historyPages, ...englishPages, ...sciencePages, ...videoAPages, ...videoBPages, ...videoCPages, ...videoDPages, ...videoEPages, ...videoFPages]

export const getStudyPage = (slug: string) => studyPages.find((p) => p.slug === slug)
