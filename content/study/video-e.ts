import type { StudyPage } from "./pages"

export const videoEPages: StudyPage[] = [
  {
    slug: "coulombs-law-and-electric-charge",
    video: { id: "lU8qZ0UyZUk", title: "Electric charge and electric force | AP Physics", channel: "Khan Academy" },
    status: "live",
    title: "Coulomb's law and electric charge",
    subject: "Physics",
    context:
      "Electric charge comes in two kinds. Like charges repel each other. Unlike charges attract each other. Coulomb's law gives the size of this force between two small charged objects. The force is proportional to the product of the two charges. It is inversely proportional to the square of the distance between them. If the distance doubles, the force becomes one fourth as large.",
    flashcards: [
      { q: "What does Coulomb's law describe?", a: "The electric force between two charged point objects. It depends on both charges and on the distance between them." },
      { q: "What happens to the electric force when the distance between two charges doubles?", a: "The force becomes one fourth as large. Coulomb's law is an inverse square law." },
      { q: "How do like charges and unlike charges act on each other?", a: "Like charges repel. Unlike charges attract." },
    ],
    followUps: [
      {
        q: "What is the formula for Coulomb's law?",
        a: "The formula is F = k q1 q2 / r^2. Here F is the force in newtons, q1 and q2 are the charges in coulombs, r is the distance in meters, and k is about 9 x 10^9 N m^2/C^2. For example, two charges of 1 microcoulomb each, 0.1 m apart, push on each other with a force of about 0.9 N.",
      },
      {
        q: "What is a coulomb?",
        a: "A coulomb is the SI unit of electric charge, with the symbol C. One coulomb is the charge of about 6.2 x 10^18 protons. A single electron has a charge of about -1.6 x 10^-19 C. A current of one ampere carries one coulomb of charge past a point each second.",
      },
      {
        q: "How is Coulomb's law like Newton's law of gravity?",
        a: "Both are inverse square laws, so each force becomes four times weaker when the distance doubles. The main difference is that gravity only pulls, while the electric force can pull or push. Between two small particles such as electrons, the electric force is far stronger than the force of gravity.",
      },
    ],
    quiz: [
      { q: "Two positive charges are close together. What does the electric force do?", options: ["It pulls them together", "It pushes them apart", "There is no force", "It makes them neutral"], answer: 1, why: "Like charges repel each other." },
      { q: "The distance between two charges doubles. What happens to the force?", options: ["It doubles", "It becomes half as large", "It stays the same", "It becomes one fourth as large"], answer: 3, why: "The force is inversely proportional to the square of the distance. Two squared is four." },
      { q: "One charge doubles. The other charge and the distance stay the same. What happens to the force?", options: ["It becomes twice as large", "It becomes half as large", "It becomes one fourth as large", "It stays the same"], answer: 0, why: "The force is proportional to the product of the two charges." },
    ],
  },
  {
    slug: "electric-fields-and-field-lines",
    video: { id: "D2Lh7Dlqn1o", title: "Electric fields (part 1) | AP Physics", channel: "Khan Academy" },
    status: "live",
    title: "Electric fields and field lines",
    subject: "Physics",
    context:
      "An electric field is the electric force per unit charge at a point in space. Its direction is the direction of the force on a positive test charge. Near a positive point charge, the field points away from the charge. Near a negative point charge, it points toward the charge. Field lines show this. They start on positive charges. They end on negative charges or at infinity.",
    flashcards: [
      { q: "What is the direction of an electric field at a point?", a: "The direction of the force on a positive test charge placed at that point." },
      { q: "Where do electric field lines start and end?", a: "They start on positive charges. They end on negative charges or at infinity." },
      { q: "What do field lines that are close together show?", a: "A strong field. Lines that are far apart show a weaker field." },
    ],
    followUps: [
      {
        q: "What is the formula for the electric field of a point charge?",
        a: "The formula is E = kq/r^2. Here q is the charge that makes the field, r is the distance from it, and k is about 9 x 10^9 N m^2/C^2. This matches E = F/q, the force per unit charge. For a 2 microcoulomb charge, the field 1 meter away is about 18,000 N/C.",
      },
      {
        q: "What do the field lines look like between two positive charges?",
        a: "The lines curve away from each charge and push apart, so they never cross. Midway between two equal positive charges, the field is zero. Far away, the pattern looks like the field of one large positive charge. Between a positive and a negative charge, the lines run from the positive charge to the negative charge.",
      },
      {
        q: "What is the difference between field lines and field vectors?",
        a: "A field vector shows the strength and direction of the field at one point. Field lines show the whole pattern across space. The length of a vector shows strength, but for lines, strength shows in how close together they are. At any point, the direction of the field is along the line, as the tangent to it.",
      },
    ],
    quiz: [
      { q: "Which way does the electric field point near a negative point charge?", options: ["Away from the charge", "Toward the charge", "In circles around the charge", "It points nowhere"], answer: 1, why: "Fields point toward negative charges and away from positive charges." },
      { q: "In one region, the field lines are very close together. What does this show?", options: ["The field is weak", "The field is zero", "The field is strong", "The charge is negative"], answer: 2, why: "The closeness of the lines shows the strength of the field." },
      { q: "Why can two electric field lines never cross?", options: ["A field has only one direction at each point", "Field lines carry mass", "Charges repel the lines", "Crossing makes the charges neutral"], answer: 0, why: "A crossing would give two field directions at one point. That is not possible." },
    ],
  },
  {
    slug: "simple-pendulum-period",
    video: { id: "Dv5R543h3XM", title: "SHM of simple pendulums | AP Physics", channel: "Khan Academy" },
    status: "live",
    title: "The period of a simple pendulum",
    subject: "Physics",
    context:
      "A simple pendulum is a small mass on a light string that swings back and forth. The period is the time for one full swing. For small angles, the period depends only on the length of the string and on gravity. It does not depend on the mass of the bob. A longer pendulum has a longer period. Small angles means only a few degrees.",
    flashcards: [
      { q: "What two things set the period of a simple pendulum at small angles?", a: "The length of the pendulum and the acceleration due to gravity." },
      { q: "Does the mass of the bob change the period?", a: "No. The period does not depend on the mass of the bob." },
      { q: "What is the period formula for a simple pendulum, and when does it hold?", a: "T = 2π√(L/g). It holds for small angles, only a few degrees." },
    ],
    followUps: [
      {
        q: "How do you find the length of a pendulum from its period?",
        a: "Solve the period formula for L. Square both sides of T = 2 pi sqrt(L/g) to get L = g T^2 / (4 pi^2). For example, a pendulum with a period of 2.0 s on Earth has L = 9.8 x 4 / 39.5, which is about 1.0 m. So a pendulum that is about one meter long takes about two seconds per swing.",
      },
      {
        q: "How much longer must a pendulum be to double its period?",
        a: "The length must become four times as long. The period depends on the square root of the length, so doubling the period needs four times the length. For example, a 1 m pendulum has a period of about 2 s. A 4 m pendulum has a period of about 4 s.",
      },
      {
        q: "What is the difference between the period and the frequency of a pendulum?",
        a: "Period is the time for one full swing, measured in seconds. Frequency is the number of full swings each second, measured in hertz. They are reciprocals, so f = 1/T. A pendulum with a period of 2 s has a frequency of 0.5 Hz.",
      },
    ],
    quiz: [
      { q: "Which change makes the period of a simple pendulum longer?", options: ["A shorter string", "A longer string", "A lighter bob", "A heavier bob"], answer: 1, why: "The period grows with the square root of the length." },
      { q: "A heavier bob replaces a lighter bob. The length and the small swing stay the same. What happens to the period?", options: ["It gets longer", "It gets shorter", "It becomes zero", "It stays the same"], answer: 3, why: "The period does not depend on mass." },
      { q: "The formula T = 2π√(L/g) assumes which condition?", options: ["Small swing angles, only a few degrees", "Swing angles near 90 degrees", "A bob heavier than 1 kg", "A string longer than 1 m"], answer: 0, why: "The formula uses the small angle approximation." },
    ],
  },
  {
    slug: "elements-of-a-story",
    video: { id: "JOs-q7rXqdk", title: "4 ways to tell a great story", channel: "TED-Ed" },
    status: "live",
    title: "The elements of a story",
    subject: "English",
    context:
      "Stories share common elements, such as these five. Characters are the people or other beings in the story. Setting is the time and place. Conflict is the problem the characters face. Plot is the sequence of events, from exposition to climax to resolution. Theme is the central idea or message of the story. Writers use these elements together. Readers use them to analyze a story.",
    flashcards: [
      { q: "What is the setting of a story?", a: "The time and place where the story happens." },
      { q: "What is conflict? Name two types.", a: "Conflict is the problem or struggle a character faces. Two types are character vs. self and character vs. nature." },
      { q: "What are the five parts of a common plot structure, in order?", a: "Exposition, rising action, climax, falling action and resolution." },
    ],
    followUps: [
      {
        q: "What are the seven elements of a short story?",
        a: "A common list of seven is character, setting, plot, conflict, theme, point of view and tone. The first five are the basic elements. Point of view is who tells the story. Tone is the writer's attitude toward the subject. Some lists use mood or style in place of tone.",
      },
      {
        q: "What is the difference between plot and theme?",
        a: "Plot is what happens in a story. Theme is the central idea or message behind what happens. Plot answers the question of what happened. Theme answers the question of what the story means. For example, in Cinderella the plot is a girl who goes to a ball and meets a prince. One possible theme is that kindness is rewarded.",
      },
      {
        q: "What are the types of point of view in a story?",
        a: "Point of view is who tells the story. In first person, a character tells it, using words such as I and we. In third person limited, the narrator follows one character's thoughts. In third person omniscient, the narrator knows what every character thinks. Second person, which uses you, is rare.",
      },
    ],
    quiz: [
      { q: "Which element is the time and place of a story?", options: ["Theme", "Plot", "Setting", "Conflict"], answer: 2, why: "Setting is the time and location of the story." },
      { q: "A character fights to survive a storm. Which type of conflict is this?", options: ["Character vs. nature", "Character vs. self", "Character vs. society", "Character vs. character"], answer: 0, why: "The character struggles against weather, a force of nature." },
      { q: "What happens at the climax of a plot?", options: ["The characters are introduced", "The final outcome is shown", "The events after the turning point play out", "The turning point comes, and tension is highest"], answer: 3, why: "The climax is the turning point, where the tension of the conflict is highest." },
    ],
  },
  {
    slug: "major-animal-phyla",
    video: { id: "JrkWv5Xsz8k", title: "A Brief Summary of Every Single Animal Phylum", channel: "Professor Dave Explains" },
    status: "live",
    title: "Major animal phyla",
    subject: "Biology",
    context:
      "Biologists group animals into phyla. Sponges (Porifera) have pores and filter food from water. Cnidarians have stinging cells. Arthropods have jointed legs and an exoskeleton made mainly of chitin. Chordates have a notochord, a dorsal nerve cord, pharyngeal slits and a post-anal tail at some stage of life. Vertebrates are chordates, but not all chordates are vertebrates.",
    flashcards: [
      { q: "What special cells do cnidarians have?", a: "Stinging cells called cnidocytes. They fire nematocysts." },
      { q: "Name two traits of arthropods.", a: "Jointed appendages and an exoskeleton made mainly of chitin." },
      { q: "Name four key features of chordates.", a: "A notochord, a dorsal nerve cord, pharyngeal slits and a post-anal tail. Each one appears at some stage of life." },
    ],
    followUps: [
      {
        q: "What is the biggest animal phylum?",
        a: "Arthropoda is the biggest animal phylum. It includes insects, spiders, crustaceans and centipedes. Scientists have described more than a million arthropod species, and most of them are insects. Arthropods make up most of the animal species that scientists have named.",
      },
      {
        q: "What are the main animal phyla?",
        a: "Common lists include Porifera (sponges), Cnidaria, Platyhelminthes (flatworms), Nematoda (roundworms), Annelida (segmented worms), Mollusca, Arthropoda, Echinodermata and Chordata. Lists vary by textbook. Scientists recognize more than 30 animal phyla in all.",
      },
      {
        q: "What is the difference between vertebrates and invertebrates?",
        a: "Vertebrates have a backbone, and invertebrates do not. Vertebrates are a group inside the phylum Chordata. Fish, amphibians, reptiles, birds and mammals are vertebrates. Sponges, cnidarians, worms, mollusks and arthropods are invertebrates. Most animal species are invertebrates.",
      },
    ],
    quiz: [
      { q: "Which phylum has stinging cells?", options: ["Porifera", "Arthropoda", "Cnidaria", "Chordata"], answer: 2, why: "Cnidarians have stinging cells." },
      { q: "How does a sponge get its food?", options: ["It filters food from water drawn through pores", "It stings prey with poison", "It chews food with jointed mouthparts", "It absorbs sunlight"], answer: 0, why: "Sponges pull water through pores and filter out food." },
      { q: "Which statement is correct?", options: ["Sponges are chordates", "Arthropods are vertebrates", "All chordates are vertebrates", "All vertebrates are chordates"], answer: 3, why: "Vertebrates belong to the phylum Chordata. Some chordates are not vertebrates." },
    ],
  },
]
