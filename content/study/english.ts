import type { StudyPage } from "./pages"

export const englishPages: StudyPage[] = [
  {
    slug: "semicolon-vs-colon",
    alias: "semicolon",
    status: "live",
    title: "Semicolon vs colon",
    subject: "English",
    context:
      "A semicolon joins two full sentences that are closely related. Example: \"The test was hard; I studied more.\" A colon introduces something. It can start a list or an explanation. The words before a colon should be a full sentence. Example: \"I packed three things: a pen, a book, and water.\" Use a semicolon to join ideas. Use a colon to point to what comes next.",
    flashcards: [
      { q: "What is a main use of a semicolon?", a: "It joins two closely related full sentences." },
      { q: "What should come before a colon?", a: "A full sentence. The colon then introduces a list or an explanation." },
      { q: "What punctuation goes with \"however\" between two full sentences?", a: "A semicolon before it and a comma after it." },
    ],
    followUps: [
      {
        q: "When should you use a semicolon instead of a comma?",
        a: "Use a semicolon when you join two full sentences without a joining word like \"and\" or \"but.\" A comma alone cannot do this job, and the mistake is called a comma splice. A semicolon also works in a list when the items already contain commas. Example: \"I visited Paris, France; Rome, Italy; and Madrid, Spain.\"",
      },
      {
        q: "How is a semicolon different from a dash?",
        a: "A semicolon joins two full sentences that are equal partners. A dash adds a sudden break or strong emphasis, and the words after it do not have to be a full sentence. A dash can also set off extra information in the middle of a sentence. A semicolon never does that.",
      },
      {
        q: "Do you capitalize the word after a semicolon?",
        a: "No. Do not capitalize the word after a semicolon unless it is a proper noun or the word \"I.\" The two parts are still one sentence. Example: \"The test was hard; most students finished.\" After a colon, Chicago and MLA style keep lowercase unless two or more sentences follow, while APA capitalizes a full sentence, so follow your teacher's style guide.",
      },
    ],
    quiz: [
      { q: "Which sentence uses a semicolon correctly?", options: ["I like tea; and coffee.", "The bus was late; I walked to school.", "When the bus was late; I walked.", "I bought: apples, pears, and plums."], answer: 1, why: "A semicolon can join two closely related full sentences." },
      { q: "Which sentence uses a colon correctly?", options: ["I need: a pen, paper, and a ruler.", "I need three things; a pen, paper, and a ruler.", "I need three things: a pen, paper, and a ruler.", "I need three things, a pen: paper, and a ruler."], answer: 2, why: "A full sentence comes before the colon. The list comes after it." },
      { q: "Which sentence is correct?", options: ["The game ended, however, we had fun.", "The game ended, however; we had fun.", "The game ended however, we had fun.", "The game ended; however, we had fun."], answer: 3, why: "Use a semicolon before \"however\" and a comma after it." },
    ],
  },
  {
    slug: "subject-verb-agreement",
    alias: "subverb",
    status: "live",
    title: "Subject-verb agreement",
    subject: "English",
    context:
      "A verb must match its subject in number. Singular subjects take singular verbs. Plural subjects take plural verbs. Example: \"The dog barks. The dogs bark.\" Do not let extra words between the subject and the verb mislead you. Example: \"The box of pencils is on the desk.\" The subject is \"box,\" not \"pencils.\" Two separate subjects joined by \"and\" usually take a plural verb: \"Maria and Jon are ready.\"",
    flashcards: [
      { q: "What does \"agree in number\" mean?", a: "A singular subject takes a singular verb. A plural subject takes a plural verb." },
      { q: "In \"The box of pencils is on the desk,\" what is the subject?", a: "Box. The phrase \"of pencils\" does not change the verb." },
      { q: "What kind of verb usually goes with two subjects joined by \"and\"?", a: "A plural verb. Example: Maria and Jon are ready." },
    ],
    followUps: [
      {
        q: "Do words like each, everyone and nobody take a singular or plural verb?",
        a: "They take singular verbs. Each, everyone, someone, anyone, nobody, and nothing all count as one. Example: \"Everyone is ready.\" Example: \"Each of the students has a pen.\" The phrase after \"each of\" is plural, but the subject is \"each.\"",
      },
      {
        q: "Which verb do you use when subjects are joined by or or nor?",
        a: "Make the verb agree with the subject closest to it. Example: \"Neither the teacher nor the students were late.\" Here \"students\" is closest, so the verb is plural. If you switch the order, the verb changes: \"Neither the students nor the teacher was late.\"",
      },
      {
        q: "Does a collective noun like team take a singular or plural verb?",
        a: "In American English, a collective noun takes a singular verb when the group acts as one unit. Example: \"The team is winning.\" Use a plural verb only when you mean the members acting separately. The plural form is more common in British English. Other collective nouns include class, family, and committee.",
      },
    ],
    quiz: [
      { q: "Which sentence is correct?", options: ["The books on the shelf is old.", "The books on the shelf are old.", "The books on the shelf was old.", "The book on the shelf are old."], answer: 1, why: "The subject is \"books,\" which is plural, so use \"are.\"" },
      { q: "Which sentence is correct?", options: ["Her book and her purse is on the table.", "Her book and her purse was on the table.", "Her book and her purse are on the table.", "Her book and her purse has been on the table."], answer: 2, why: "Two subjects joined by \"and\" usually take a plural verb." },
      { q: "Choose the correct verb: \"Istanbul, a very large city, ___ founded long ago.\"", options: ["was", "were", "are", "have been"], answer: 0, why: "The subject is \"Istanbul,\" which is singular. The phrase between the commas does not change the verb." },
    ],
  },
  {
    slug: "its-vs-its",
    alias: "itsvsits",
    status: "live",
    title: "Its vs it's",
    subject: "English",
    context:
      "Its and it's look alike, but they do different jobs. It's means \"it is\" or \"it has.\" The apostrophe shows that letters are missing. Example: \"It's raining.\" Its means \"belonging to it.\" It has no apostrophe, just like his and her. Example: \"The dog wagged its tail.\" To check, try \"it is\" or \"it has\" in the sentence. If one fits, use it's.",
    flashcards: [
      { q: "What does it's mean?", a: "It is or it has. The apostrophe replaces the missing letters." },
      { q: "What does its (no apostrophe) mean?", a: "Belonging to it. Example: The dog wagged its tail." },
      { q: "How can you test which one to use?", a: "Try \"it is\" or \"it has\" in the sentence. If one fits, use it's. If not, use its." },
    ],
    followUps: [
      {
        q: "Why does its have no apostrophe when other possessives do?",
        a: "Its is a personal possessive pronoun, and personal possessive pronouns never take an apostrophe. Compare his, hers, ours, yours and theirs. Nouns show belonging with an apostrophe, as in \"the dog's tail.\" The pronoun form is \"its tail.\" The form \"it's\" always means \"it is\" or \"it has.\"",
      },
      {
        q: "Is its' a real word?",
        a: "No. The form \"its'\" is always a mistake. The correct choices are \"its\" for belonging to it and \"it's\" for \"it is\" or \"it has.\" If you see its', decide which meaning you want and fix it. Example: \"The bird fed its chicks.\"",
      },
      {
        q: "What is the difference between its and their?",
        a: "Use its for one thing, and use their for more than one. Example: \"The company raised its prices.\" Example: \"The companies raised their prices.\" Both words show belonging, but they must match the number of the noun they refer to.",
      },
    ],
    quiz: [
      { q: "Which sentence is correct?", options: ["The cat licked it's paw.", "The cat licked its paw.", "The cat licked its' paw.", "The cat licked it paw's."], answer: 1, why: "Its with no apostrophe shows that the paw belongs to the cat." },
      { q: "Which sentence is correct?", options: ["Its a sunny day.", "Its' a sunny day.", "It's a sunny day.", "Its is a sunny day."], answer: 2, why: "\"It is a sunny day\" makes sense, so use the contraction it's." },
      { q: "Which sentence uses both words correctly?", options: ["It's clear that the team lost its best player.", "Its clear that the team lost it's best player.", "It's clear that the team lost it's best player.", "Its clear that the team lost its best player."], answer: 0, why: "\"It is clear\" needs it's. \"Belonging to the team\" needs its." },
    ],
  },
  {
    slug: "how-to-write-a-thesis-statement",
    alias: "thesis",
    status: "live",
    title: "How to write a thesis statement",
    subject: "English",
    context:
      "A thesis statement is the main claim of your essay. It is usually one sentence near the end of your first paragraph. A strong thesis answers the question, takes a position that others could argue against, and is specific. Weak: \"Social media has good and bad effects.\" Better: \"Social media makes people more careful readers, because not every post is reliable.\" The rest of the essay gives evidence.",
    flashcards: [
      { q: "What is a thesis statement?", a: "The main claim of an essay, usually in one sentence." },
      { q: "Where does a thesis usually go?", a: "Near the beginning, often at the end of the first paragraph." },
      { q: "Name two traits of a strong thesis.", a: "It takes a position that others could argue against, and it is specific." },
    ],
    followUps: [
      {
        q: "How do you write a thesis statement for an argumentative essay?",
        a: "Name your position and give your main reason. Then check that a reasonable person could disagree. Example: \"Schools should start later, because teenagers need more sleep to learn well.\" The word \"because\" puts the claim and the reason in one sentence. Your body paragraphs then prove each reason.",
      },
      {
        q: "How do you write a thesis statement for a rhetorical analysis essay?",
        a: "Name the writer's goal and the main methods used to reach it. Do not say whether you agree with the writer. Example: \"By combining personal stories with clear statistics, the author persuades parents that schools should start later.\" Your body paragraphs then explain how each method works on the audience.",
      },
      {
        q: "How do you write a thesis statement for an informative essay?",
        a: "Name your topic and the main points you will explain. An informative thesis is a clear, specific statement that the essay then explains, but it does not argue for a side. That makes it different from the argumentative thesis on this page. Example: \"Honeybees keep a hive running through three jobs: gathering food, caring for young, and guarding the entrance.\"",
      },
    ],
    quiz: [
      { q: "Which is the strongest thesis?", options: ["Dogs are animals.", "This essay is about dogs.", "Dogs are great.", "City leaders should build more dog parks, because parks improve dog health and bring neighbors together."], answer: 3, why: "It takes a clear position, it is specific, and it gives reasons." },
      { q: "Where does a thesis usually appear?", options: ["In the title only", "At the end of the first paragraph", "In the middle of the last paragraph", "After the sources list"], answer: 1, why: "A thesis usually sits near the beginning, often at the end of the first paragraph." },
      { q: "Why is \"Pizza is a food that people eat\" a weak thesis?", options: ["It is too long.", "It uses the word pizza.", "It is a plain fact that no one would argue against.", "It has no comma."], answer: 2, why: "A strong thesis takes a position that others could challenge." },
    ],
  },
  {
    slug: "ethos-pathos-and-logos",
    alias: "ethos",
    status: "live",
    title: "Ethos, pathos and logos",
    subject: "English",
    context:
      "Ethos, pathos, and logos are three ways to persuade. Ethos appeals to trust. The writer shows credibility, such as expert knowledge. Pathos appeals to emotion. The writer wants the reader to feel something. Logos appeals to logic. The writer uses facts, statistics, and clear reasoning. Example: a doctor says, \"I have treated this illness for 20 years.\" That sentence uses ethos.",
    flashcards: [
      { q: "What is ethos?", a: "An appeal to the writer's credibility or trustworthiness." },
      { q: "What is pathos?", a: "An appeal to the reader's emotions." },
      { q: "What is logos?", a: "An appeal to logic, using facts and clear reasoning." },
    ],
    followUps: [
      {
        q: "What is kairos?",
        a: "Kairos is an appeal to timing. It argues that now is the right moment to act, or that the message fits the situation. Ethos, pathos, and logos are the three classic appeals, and many teachers add kairos as a fourth. Example: \"Voting ends Tuesday, so register today.\"",
      },
      {
        q: "Can one sentence use more than one appeal?",
        a: "Yes. Writers often mix appeals in a single sentence. Example: \"As a teacher for 20 years, I know that 80 percent of students improve with daily practice.\" The job history is ethos, and the percentage is logos. To pick the main appeal, ask which part the writer leans on most.",
      },
      {
        q: "What are examples of ethos, pathos, and logos in advertising?",
        a: "A toothpaste ad that says \"recommended by dentists\" uses ethos. An ad that shows a family safe in their car uses pathos. An ad that says \"uses 30 percent less water\" uses logos. Many ads mix all three appeals. Ask what the ad uses to win your trust, your feelings, or your logic.",
      },
    ],
    quiz: [
      { q: "A speaker says, \"Studies show this plan cut costs by 15 percent.\" Which appeal is this?", options: ["Ethos", "Pathos", "Logos", "None of these"], answer: 2, why: "Facts and statistics appeal to logic." },
      { q: "An ad shows a lonely puppy and asks you to donate. Which appeal is this?", options: ["Logos", "Pathos", "Ethos", "None of these"], answer: 1, why: "The ad aims at the reader's feelings." },
      { q: "A teacher says, \"With 20 years of experience, I know this method works.\" Which appeal is this?", options: ["Ethos", "Pathos", "Logos", "Humor"], answer: 0, why: "The speaker builds trust through experience and credibility." },
    ],
  },
  {
    slug: "figurative-language",
    alias: "figurative",
    status: "live",
    title: "Figurative language",
    subject: "English",
    context:
      "Figurative language does not use words in their usual, literal meaning. It can help readers picture ideas. A simile usually compares two things with \"like\" or \"as.\" A metaphor compares them directly, without those words. Hyperbole is a big exaggeration. Example: \"I am so hungry I could eat a horse.\" This is hyperbole. The speaker does not plan to eat a horse.",
    flashcards: [
      { q: "What is figurative language?", a: "Language that does not use words in their ordinary, literal meaning." },
      { q: "What is hyperbole?", a: "An extreme exaggeration used for emphasis." },
      { q: "How do a simile and a metaphor differ?", a: "A simile usually uses \"like\" or \"as.\" A metaphor does not." },
    ],
    followUps: [
      {
        q: "What are the main types of figurative language?",
        a: "The most common types are simile, metaphor, hyperbole, personification, idiom, alliteration, and onomatopoeia. Simile and metaphor compare things. Hyperbole exaggerates. Personification gives human traits to nonhuman things. An idiom is a fixed phrase with a non-literal meaning. Alliteration repeats beginning sounds, and onomatopoeia uses words that sound like their meaning.",
      },
      {
        q: "What is personification?",
        a: "Personification gives human actions or feelings to something that is not human. Example: \"The wind whispered through the trees.\" Wind cannot whisper, so the sentence is figurative. A quick test is to ask whether an animal, object, or idea is given a human trait, such as speaking, smiling, or sleeping.",
      },
      {
        q: "What is the difference between an idiom and a metaphor?",
        a: "An idiom is a fixed phrase whose meaning you cannot get from its words, such as \"break a leg.\" A metaphor is a fresh comparison, such as \"Time is a thief.\" You must learn idioms as set phrases. You can understand most metaphors by working out what the two things share.",
      },
    ],
    quiz: [
      { q: "Which sentence is figurative?", options: ["The test has 20 questions.", "My backpack weighs a ton.", "The bus arrives at 8:00.", "She wrote her name."], answer: 1, why: "A backpack cannot weigh a ton. It is an exaggeration." },
      { q: "\"I have told you a million times.\" Which type is this?", options: ["Simile", "Metaphor", "Hyperbole", "Literal language"], answer: 2, why: "A million times is an extreme exaggeration." },
      { q: "Which sentence is a simile?", options: ["Her smile was the sun.", "Her smile lit up the entire planet.", "Her smile was nice.", "Her smile was as bright as the sun."], answer: 3, why: "It compares two things with \"as.\"" },
    ],
  },
  {
    slug: "metaphor-vs-simile",
    alias: "metaphor",
    status: "live",
    title: "Metaphor vs simile",
    subject: "English",
    context:
      "Both similes and metaphors compare two different things. A simile usually uses \"like\" or \"as.\" Example: \"She runs like the wind.\" A metaphor says one thing is another thing, or treats it as if it were. It does not use \"like\" or \"as.\" Example: \"Time is a thief.\" Both are figures of speech. A quick test is to look for \"like\" or \"as\" in the comparison. Most similes have one.",
    flashcards: [
      { q: "What is a simile?", a: "A comparison that usually uses \"like\" or \"as.\"" },
      { q: "What is a metaphor?", a: "A comparison that says one thing is another, without \"like\" or \"as.\"" },
      { q: "Which is a metaphor: \"He runs like a cheetah\" or \"He is a cheetah on the track\"?", a: "\"He is a cheetah on the track.\" It has no \"like\" or \"as.\"" },
    ],
    followUps: [
      {
        q: "What is the difference between a metaphor and an analogy?",
        a: "A metaphor is a figure of speech, and an analogy is an explanation. A metaphor says one thing is another, such as \"The brain is a computer.\" An analogy goes further and explains how the two things match, point by point. The brain takes in information, stores it, and processes it, as a computer does. Writers use analogies to explain hard ideas.",
      },
      {
        q: "What is the difference between a metaphor and personification?",
        a: "A metaphor compares two things. Personification gives human traits to something that is not human. Example: \"The wind whispered\" is personification. Example: \"The wind was a whisper\" is a metaphor. Some sentences do both. \"Time is a thief\" compares time to a thief, and a thief is a person.",
      },
      {
        q: "Is \"You are my sunshine\" a simile or a metaphor?",
        a: "It is a metaphor. The sentence says a person is sunshine, and it has no \"like\" or \"as.\" The meaning is figurative, because the person is not a real sun. It would become a simile if you wrote \"You are like sunshine to me.\"",
      },
    ],
    quiz: [
      { q: "Which sentence is a simile?", options: ["The classroom was a zoo.", "Her voice was as smooth as silk.", "Life is a journey.", "My brother is a night owl."], answer: 1, why: "It compares with \"as ... as.\"" },
      { q: "Which sentence is a metaphor?", options: ["He swims like a fish.", "She is as sharp as a tack.", "The world is a stage.", "They fought like cats and dogs."], answer: 2, why: "It says one thing is another, with no \"like\" or \"as.\"" },
      { q: "What is the key difference between them?", options: ["A simile usually uses \"like\" or \"as.\" A metaphor does not.", "A metaphor uses \"like\" or \"as.\" A simile does not.", "A simile is always longer.", "A metaphor only appears in poems."], answer: 0, why: "Similes signal the comparison with \"like\" or \"as.\"" },
    ],
  },
  {
    slug: "active-vs-passive-voice",
    alias: "passive",
    status: "live",
    title: "Active vs passive voice",
    subject: "English",
    context:
      "In active voice, the subject does the action. Example: \"The goalie blocked the shot.\" In passive voice, the subject receives the action. Example: \"The shot was blocked by the goalie.\" Passive voice often uses a form of \"be\" plus a past participle, like \"was blocked.\" Active voice is usually shorter and clearer. Passive voice helps when the doer is unknown or unimportant.",
    flashcards: [
      { q: "In active voice, what does the subject do?", a: "The subject does the action." },
      { q: "How can you spot passive voice?", a: "Look for a form of \"be\" plus a past participle, such as \"was blocked.\"" },
      { q: "When is passive voice useful?", a: "When the doer is unknown or unimportant, or when the result matters most." },
    ],
    followUps: [
      {
        q: "Should you avoid passive voice?",
        a: "No, passive voice is correct grammar, and it is useful when the doer is unknown or unimportant, as in \"My bike was stolen.\" It also works when the result matters more than who did it. Too much passive voice can make writing wordy or vague, so choose active voice when the doer matters.",
      },
      {
        q: "How do you change a sentence from active to passive?",
        a: "Make the object the new subject, add a form of \"be\" plus the past participle, and move the old subject after \"by.\" Example: \"The dog chased the ball\" becomes \"The ball was chased by the dog.\" You can drop \"by the dog\" if the doer does not matter.",
      },
      {
        q: "Should scientific writing use active or passive voice?",
        a: "Both are used, and many modern style guides prefer active voice when it is clear. Passive voice is common in methods sections, such as \"The samples were heated to 50 degrees Celsius,\" because the procedure matters more than who did it. Active voice, such as \"We heated the samples,\" is often shorter. Check your teacher's or journal's style guide.",
      },
    ],
    quiz: [
      { q: "Which sentence is in the passive voice?", options: ["The chef cooked the meal.", "The meal was cooked by the chef.", "The chef is cooking.", "The chef cooks every day."], answer: 1, why: "The subject, \"meal,\" receives the action." },
      { q: "Which sentence is the active version of \"The window was broken by Sam\"?", options: ["The window broke Sam.", "The window has been broken.", "Sam broke the window.", "Sam was broken the window."], answer: 2, why: "In active voice, Sam is the subject and does the action." },
      { q: "Why might a writer choose passive voice?", options: ["Passive voice is always shorter.", "Active voice is always wrong.", "A passive sentence has no verb.", "The person who did the action is unknown."], answer: 3, why: "Passive voice works when the doer is unknown or does not matter." },
    ],
  },
  {
    slug: "theme-vs-main-idea",
    alias: "theme",
    status: "live",
    title: "Theme vs main idea",
    subject: "English",
    context:
      "A main idea is what a text is mostly about. It is specific to that text. A theme is a message about life or the world that a story reveals. Many people can relate to a theme. In many reading lessons, a theme is stated as a full sentence, not one word. Example: \"kindness\" is a topic. \"Simple acts of kindness can have a big impact\" is a theme statement.",
    flashcards: [
      { q: "What is a main idea?", a: "What a text is mostly about. It is specific to that text." },
      { q: "What is a theme in a story?", a: "A message about life or the world that a story reveals." },
      { q: "Is \"kindness\" a theme statement?", a: "No. \"Kindness\" is a topic. A theme statement is a full sentence, such as \"Simple acts of kindness can have a big impact.\"" },
    ],
    followUps: [
      {
        q: "How do you find the theme of a story?",
        a: "Ask what the main character learns or how the character changes, then state that lesson as a full sentence about life. Look for ideas that repeat in the events, the conflict, and the ending. Example: if a character learns to share and becomes happier, a theme is \"Sharing with others brings happiness.\" Support your answer with details from the text.",
      },
      {
        q: "Is a central idea the same as a theme?",
        a: "Not exactly. A central idea is another name for the main idea, and teachers usually use it for nonfiction. A theme is a message about life, and teachers usually use it for stories and poems. Some classes say \"central message\" for a theme. Use the words your teacher uses.",
      },
      {
        q: "Can a story have more than one theme?",
        a: "Yes. A story can show more than one message about life, so many stories have several themes. A story about a lost dog might show that \"Loyalty is stronger than fear\" and that \"Neighbors help each other.\" Choose the theme you can support with the most evidence from the text.",
      },
    ],
    quiz: [
      { q: "Which is written as a theme statement?", options: ["Kindness", "A boy finds a lost dog", "Simple acts of kindness can have a big impact", "Chapter 3"], answer: 2, why: "A theme statement is a full sentence about life, not one word or one event." },
      { q: "A theme is best described as which of these?", options: ["A summary of every event", "A message about life that many people can relate to", "The name of the main character", "The place where the story happens"], answer: 1, why: "A theme is a message about life or the world." },
      { q: "Which statement is true?", options: ["A theme is a message that can apply to people beyond the story.", "A theme is always one word.", "A main idea is a message about the whole world.", "A main idea does not come from the text."], answer: 0, why: "A theme is universal. A main idea is specific to the text." },
    ],
  },
]
